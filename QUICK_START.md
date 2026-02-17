# Быстрый старт

## ✅ Что уже сделано

1. ✅ Backend API (Node.js + Express)
2. ✅ Frontend (HTML/CSS/JS)
3. ✅ База данных MySQL с миграциями
4. ✅ Docker Compose конфигурация
5. ✅ Блокировка конкурентных запросов (FOR UPDATE)
6. ✅ README.md с инструкциями
7. ✅ PROMPT.txt
8. ✅ DECISIONS.md (описание решений)
9. ✅ Тестовые данные (2 мастера, 5 заявок)
10. ✅ Скрипт для тестирования конкурентных запросов

## 🚀 Запуск проекта

```bash
cd repair-service-app
docker-compose up --build
```

Откройте: http://localhost:8080

## 📸 Скриншоты

После запуска сделайте 3 скриншота:
1. Форма создания заявки (как клиент)
2. Панель диспетчера со списком заявок
3. Панель мастера с кнопками действий

Подробная инструкция в файле `SCREENSHOTS_GUIDE.md`

## 🔗 Публикация в Git

1. Настройте Git (если еще не настроен):
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

2. Создайте репозиторий на GitHub/GitLab

3. Выполните команды:
```bash
cd repair-service-app
git add .
git commit -m "Initial commit: Repair service application"
git remote add origin https://github.com/YOUR_USERNAME/repair-service-app.git
git push -u origin main
```

Подробная инструкция в файле `GIT_SETUP.md`

## 🧪 Тестирование конкурентных запросов

После запуска приложения:
```bash
cd backend
node test-concurrent.js
```

Или через браузер (см. README.md, раздел "Проверка Hooks")

## 📋 Тестовые пользователи

- Master 1: master1@example.com / master1
- Master 2: master2@example.com / master2

Клиентов создавайте через регистрацию.

## 📝 Что нужно для отправки задания

1. ✅ Репозиторий на Git (GitHub/GitLab)
2. ✅ Ссылка на репозиторий
3. ✅ 3 скриншота интерфейса
4. ✅ Опционально: ссылка на работающее приложение (если деплоите)

Все файлы готовы! Просто запустите и сделайте скриншоты.
