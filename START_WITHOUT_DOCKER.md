# Запуск без Docker

## Вариант 1: Установить Docker Desktop (рекомендуется)

1. Скачайте Docker Desktop: https://www.docker.com/products/docker-desktop/
2. Установите и перезапустите компьютер
3. Запустите Docker Desktop
4. Выполните:
```bash
cd repair-service-app
docker compose up --build
```

## Вариант 2: Запуск без Docker (нужна MySQL)

### Шаг 1: Установите MySQL
- Скачайте MySQL: https://dev.mysql.com/downloads/mysql/
- Или используйте XAMPP: https://www.apachefriends.org/

### Шаг 2: Создайте базу данных
```sql
CREATE DATABASE repair_service;
CREATE USER 'repair_user'@'localhost' IDENTIFIED BY 'repair_password';
GRANT ALL PRIVILEGES ON repair_service.* TO 'repair_user'@'localhost';
FLUSH PRIVILEGES;
```

### Шаг 3: Настройте backend
Создайте файл `backend/.env`:
```
DB_HOST=localhost
DB_USER=repair_user
DB_PASSWORD=repair_password
DB_NAME=repair_service
JWT_SECRET=your-secret-key-change-in-production
PORT=3000
```

### Шаг 4: Установите зависимости и запустите миграции
```bash
cd backend
npm install
npm run migrate
npm run seed
npm start
```

### Шаг 5: Запустите frontend
Откройте `frontend/index.html` в браузере или используйте любой статический сервер:
```bash
cd frontend
# Вариант 1: Python
python -m http.server 8080

# Вариант 2: Node.js
npx serve -p 8080

# Вариант 3: Просто откройте index.html в браузере
# Но нужно будет изменить API_URL в index.html на http://localhost:3000/api
```

### Шаг 6: Откройте в браузере
http://localhost:8080 (или http://localhost:3000 если используете serve)

## Вариант 3: Быстрый запуск с SQLite (упрощенный)

Можно модифицировать код для использования SQLite вместо MySQL для быстрого тестирования.
