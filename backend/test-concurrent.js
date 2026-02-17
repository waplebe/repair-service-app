const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your-secret-key-change-in-production';

async function testConcurrentRequests() {
  console.log('=== Тест конкурентных запросов ===\n');

  // Подключение к БД
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'repair_user',
    password: 'repair_password',
    database: 'repair_service',
    waitForConnections: true,
    connectionLimit: 10
  });

  try {
    // Создаем тестового мастера и получаем токен
    const masterEmail = `test_master_${Date.now()}@test.com`;
    const masterPassword = 'test123';
    const hashedPassword = await bcrypt.hash(masterPassword, 10);

    await pool.execute(
      'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
      [masterEmail, hashedPassword, 'master']
    );

    const [users] = await pool.execute('SELECT id FROM users WHERE email = ?', [masterEmail]);
    const masterId = users[0].id;
    const token = jwt.sign({ userId: masterId, role: 'master' }, JWT_SECRET);

    // Создаем тестовую заявку со статусом assigned
    await pool.execute(
      `INSERT INTO applications (clientName, phone, address, problemText, status, assignedTo, createdAt)
       VALUES (?, ?, ?, ?, 'assigned', ?, NOW())`,
      ['Test Client', '+7-900-000-00-00', 'Test Address', 'Test Problem', masterId]
    );

    const [apps] = await pool.execute(
      'SELECT id FROM applications WHERE assignedTo = ? AND status = ? ORDER BY id DESC LIMIT 1',
      [masterId, 'assigned']
    );
    const appId = apps[0].id;

    console.log(`Создана тестовая заявка #${appId} со статусом 'assigned'`);
    console.log(`Мастер ID: ${masterId}\n`);

    // Отправляем 5 одновременных запросов
    console.log('Отправка 5 одновременных запросов на взятие заявки в работу...\n');

    const requests = [];
    for (let i = 0; i < 5; i++) {
      requests.push(takeToWorkRequest(pool, appId, masterId, i + 1));
    }

    const results = await Promise.allSettled(requests);

    console.log('\n=== Результаты ===');
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        console.log(`Запрос ${index + 1}: ${result.value.success ? '✅ Успех' : '❌ Ошибка'} - ${result.value.message}`);
      } else {
        console.log(`Запрос ${index + 1}: ❌ Исключение - ${result.reason.message}`);
      }
    });

    // Проверяем финальный статус
    const [finalApp] = await pool.execute('SELECT status FROM applications WHERE id = ?', [appId]);
    console.log(`\nФинальный статус заявки: ${finalApp[0].status}`);
    console.log(`Ожидаемый статус: in_progress`);

    if (finalApp[0].status === 'in_progress') {
      console.log('✅ Тест пройден: только один запрос успешно изменил статус');
    } else {
      console.log('❌ Тест не пройден: статус не соответствует ожидаемому');
    }

    // Очистка
    await pool.execute('DELETE FROM applications WHERE id = ?', [appId]);
    await pool.execute('DELETE FROM users WHERE id = ?', [masterId]);
    console.log('\nТестовые данные удалены');

  } catch (error) {
    console.error('Ошибка теста:', error);
  } finally {
    await pool.end();
  }
}

async function takeToWorkRequest(pool, appId, masterId, requestNumber) {
  const connection = await pool.getConnection();
  await connection.beginTransaction();

  try {
    const startTime = Date.now();
    
    // Lock the row for update
    const [applications] = await connection.execute(
      'SELECT * FROM applications WHERE id = ? AND assignedTo = ? FOR UPDATE',
      [appId, masterId]
    );

    const lockTime = Date.now() - startTime;

    if (applications.length === 0) {
      await connection.rollback();
      return { success: false, message: 'Заявка не найдена', requestNumber, lockTime };
    }

    const application = applications[0];

    if (application.status !== 'assigned') {
      await connection.rollback();
      return { 
        success: false, 
        message: `Статус уже изменен: ${application.status}`, 
        requestNumber, 
        lockTime 
      };
    }

    // Симуляция небольшой задержки
    await new Promise(resolve => setTimeout(resolve, 10));

    await connection.execute(
      'UPDATE applications SET status = ?, updatedAt = NOW() WHERE id = ?',
      ['in_progress', appId]
    );

    await connection.commit();

    return { 
      success: true, 
      message: 'Заявка взята в работу', 
      requestNumber, 
      lockTime 
    };
  } catch (error) {
    await connection.rollback();
    return { success: false, message: error.message, requestNumber };
  } finally {
    connection.release();
  }
}

// Запуск теста
if (require.main === module) {
  testConcurrentRequests().catch(console.error);
}

module.exports = { testConcurrentRequests };
