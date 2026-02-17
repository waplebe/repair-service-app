# Веб-сервис "Заявки в ремонтную службу"

## Описание

Веб-приложение для приема и обработки заявок на ремонтные услуги. Система поддерживает роли Клиента и Мастера, позволяет создавать заявки, назначать мастеров и отслеживать статусы выполнения.

## Технологии

- **Backend:** Node.js + Express
- **Frontend:** HTML, CSS, JavaScript (Vanilla)
- **База данных:** MySQL 8.0
- **Контейнеризация:** Docker Compose

## Быстрый старт

### Вариант A: Docker Compose (предпочтительно)

1. Убедитесь, что установлены Docker и Docker Compose
2. Клонируйте репозиторий или распакуйте архив
3. Перейдите в директорию проекта:
   ```bash
   cd repair-service-app
   ```
4. Запустите приложение:
   ```bash
   docker-compose up --build
   ```
5. Дождитесь запуска всех сервисов (около 30-60 секунд)
6. Откройте в браузере: `http://localhost:8080`

### Вариант B: Без Docker

1. Установите MySQL и Node.js
2. Создайте базу данных:
   ```sql
   CREATE DATABASE repair_service;
   CREATE USER 'repair_user'@'localhost' IDENTIFIED BY 'repair_password';
   GRANT ALL PRIVILEGES ON repair_service.* TO 'repair_user'@'localhost';
   ```
3. Настройте переменные окружения в `backend/.env`:
   ```
   DB_HOST=localhost
   DB_USER=repair_user
   DB_PASSWORD=repair_password
   DB_NAME=repair_service
   JWT_SECRET=your-secret-key
   ```
4. Установите зависимости и запустите миграции:
   ```bash
   cd backend
   npm install
   npm run migrate
   npm run seed
   npm start
   ```
5. Запустите фронтенд (любой статический сервер):
   ```bash
   cd frontend
   # Используйте любой статический сервер, например:
   python -m http.server 8080
   # или
   npx serve
   ```

## Тестовые пользователи

После запуска миграций доступны следующие тестовые аккаунты мастеров:

- **Master 1:** 
  - Email: `master1@example.com`
  - Пароль: `master1`

- **Master 2:**
  - Email: `master2@example.com`
  - Пароль: `master2`

Клиентские аккаунты можно создать через форму регистрации на главной странице.

## Проверка "Hooks" (блокировка конкурентных запросов)

### Способ 1: Через браузер (DevTools)

1. Откройте приложение в браузере
2. Войдите как мастер (master1@example.com)
3. Откройте DevTools (F12) → вкладка Network
4. Найдите заявку со статусом "assigned"
5. Откройте консоль и выполните несколько одновременных запросов:
   ```javascript
   const token = localStorage.getItem('token');
   const appId = 2; // ID заявки со статусом assigned
   
   // Отправляем 5 одновременных запросов
   Promise.all([
     fetch(`http://localhost:3000/api/applications/${appId}/take`, {
       method: 'PUT',
       headers: { 'Authorization': `Bearer ${token}` }
     }),
     fetch(`http://localhost:3000/api/applications/${appId}/take`, {
       method: 'PUT',
       headers: { 'Authorization': `Bearer ${token}` }
     }),
     fetch(`http://localhost:3000/api/applications/${appId}/take`, {
       method: 'PUT',
       headers: { 'Authorization': `Bearer ${token}` }
     })
   ]).then(responses => {
     responses.forEach((r, i) => {
       r.json().then(data => console.log(`Request ${i+1}:`, data));
     });
   });
   ```
6. Только один запрос должен успешно выполниться, остальные вернут ошибку о том, что статус уже изменен.

### Способ 2: Через скрипт тестирования

Запустите скрипт `backend/test-concurrent.js`:
```bash
cd backend
node test-concurrent.js
```

Скрипт отправит несколько одновременных запросов и покажет результаты.

## Структура проекта

```
repair-service-app/
├── backend/
│   ├── migrations/
│   │   ├── migrate.js      # Миграции БД
│   │   └── seed.js         # Тестовые данные
│   ├── server.js            # Основной сервер
│   ├── package.json
│   └── Dockerfile
├── frontend/
│   ├── index.html          # Главная страница
│   └── Dockerfile
├── docker-compose.yml      # Конфигурация Docker
├── README.md               # Этот файл
├── PROMPT.txt             # Описание для AI
└── DECISIONS.md           # Описание принятых решений
```

## API Endpoints

### Авторизация
- `POST /api/register` - Регистрация
- `POST /api/login` - Вход

### Заявки
- `POST /api/applications` - Создать заявку (только клиент)
- `GET /api/applications` - Список заявок (диспетчер)
- `GET /api/applications?status=new` - Фильтр по статусу
- `PUT /api/applications/:id/assign` - Назначить мастера
- `PUT /api/applications/:id/cancel` - Отменить заявку
- `PUT /api/applications/:id/take` - Взять в работу (мастер)
- `PUT /api/applications/:id/complete` - Завершить заявку

### Мастера
- `GET /api/master/applications` - Заявки мастера
- `GET /api/masters` - Список всех мастеров

## Статусы заявок

- `new` - Новая заявка
- `assigned` - Назначена мастеру
- `in_progress` - В работе
- `done` - Выполнена
- `canceled` - Отменена

## Особенности реализации

1. **Блокировка конкурентных запросов:** Используется `SELECT ... FOR UPDATE` в транзакциях для предотвращения race conditions
2. **JWT аутентификация:** Токены хранятся в localStorage браузера
3. **Валидация ролей:** Каждый endpoint проверяет права доступа пользователя
4. **Простой фронтенд:** Минималистичный интерфейс без фреймворков

## Требования

- Docker и Docker Compose (для варианта A)
- Node.js 18+ (для варианта B)
- MySQL 8.0+ (для варианта B)

## Лицензия

MIT
