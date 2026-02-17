const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function seed() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'db',
    user: process.env.DB_USER || 'repair_user',
    password: process.env.DB_PASSWORD || 'repair_password',
    database: process.env.DB_NAME || 'repair_service'
  });

  try {
    // Create 2 masters
    const master1Password = await bcrypt.hash('master1', 10);
    const master2Password = await bcrypt.hash('master2', 10);

    await connection.execute(
      'INSERT IGNORE INTO users (email, password, role) VALUES (?, ?, ?)',
      ['master1@example.com', master1Password, 'master']
    );

    await connection.execute(
      'INSERT IGNORE INTO users (email, password, role) VALUES (?, ?, ?)',
      ['master2@example.com', master2Password, 'master']
    );

    // Get master IDs
    const [masters] = await connection.execute('SELECT id FROM users WHERE role = ?', ['master']);

    if (masters.length >= 2) {
      const master1Id = masters[0].id;
      const master2Id = masters[1].id;

      // Create test applications
      await connection.execute(`
        INSERT IGNORE INTO applications 
        (clientName, phone, address, problemText, status, assignedTo, createdAt) 
        VALUES 
        ('Иван Иванов', '+7-900-123-45-67', 'ул. Ленина, д. 10, кв. 5', 'Не работает отопление', 'new', NULL, NOW()),
        ('Петр Петров', '+7-900-234-56-78', 'ул. Пушкина, д. 20, кв. 12', 'Протекает кран на кухне', 'assigned', ?, NOW()),
        ('Мария Сидорова', '+7-900-345-67-89', 'ул. Гагарина, д. 15, кв. 8', 'Сломался замок в двери', 'in_progress', ?, NOW()),
        ('Алексей Смирнов', '+7-900-456-78-90', 'ул. Мира, д. 5, кв. 3', 'Не работает электричество', 'done', ?, NOW()),
        ('Елена Козлова', '+7-900-567-89-01', 'ул. Садовая, д. 25, кв. 15', 'Требуется покраска стен', 'canceled', NULL, NOW())
      `, [master1Id, master1Id, master2Id]);
    }

    console.log('Seed data inserted successfully!');
    console.log('\nTest users:');
    console.log('Master 1: master1@example.com / master1');
    console.log('Master 2: master2@example.com / master2');
    console.log('\nYou can create client accounts through registration.');
  } catch (error) {
    console.error('Seed error:', error);
    throw error;
  } finally {
    await connection.end();
  }
}

seed();
