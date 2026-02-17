# Инструкция по настройке Git репозитория

## Локальная настройка Git

1. Настройте ваше имя и email (если еще не настроено):
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

2. Или только для этого репозитория:
```bash
cd repair-service-app
git config user.name "Your Name"
git config user.email "your.email@example.com"
```

## Создание коммитов

```bash
cd repair-service-app
git add .
git commit -m "Initial commit: Repair service application"
git commit -m "Add concurrent request handling with FOR UPDATE locks"
git commit -m "Add test script for concurrent requests"
```

## Публикация на GitHub

1. Создайте новый репозиторий на GitHub (https://github.com/new)
2. Название: `repair-service-app` (или любое другое)
3. Не добавляйте README, .gitignore или лицензию (они уже есть)
4. Выполните команды:

```bash
git remote add origin https://github.com/YOUR_USERNAME/repair-service-app.git
git branch -M main
git push -u origin main
```

## Публикация на GitLab

1. Создайте новый проект на GitLab (https://gitlab.com/projects/new)
2. Название: `repair-service-app`
3. Выполните команды:

```bash
git remote add origin https://gitlab.com/YOUR_USERNAME/repair-service-app.git
git branch -M main
git push -u origin main
```

## После публикации

Ссылка на репозиторий будет:
- GitHub: `https://github.com/YOUR_USERNAME/repair-service-app`
- GitLab: `https://gitlab.com/YOUR_USERNAME/repair-service-app`
