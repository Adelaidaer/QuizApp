# 🚀 QuizApp — Инструкция по запуску

## Требования

- Windows 10 Home, сборка 19041+ (22H2 подходит)
- 4 ГБ RAM минимум
- Интернет для первоначальной установки

---

## Шаг 1 — Установка зависимостей (один раз)

Запустите **PowerShell от имени Администратора**:
> ПКМ на кнопке «Пуск» → «Windows PowerShell (Администратор)»

Выполните скрипт установки:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\setup.ps1
```

> ⚠️ Если Windows спросит подтверждение на изменение политики — введите `Y` и нажмите Enter.

Скрипт автоматически установит:
- WSL 2 (подсистема Linux)
- Node.js 20 LTS
- PostgreSQL 17
- Настроит базу данных `quizapp`

**Если в процессе установки компьютер перезагрузится** — запустите `setup.ps1` снова после перезагрузки.

---

## Шаг 2 — Настройка проекта (один раз)

Откройте **новый** PowerShell (обычный, не от администратора) и выполните команды по очереди:

```powershell
cd C:\путь\до\папки\quizapp\server
```

```powershell
$env:PATH += ";C:\Program Files\PostgreSQL\17\bin"
```

```powershell
$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5432/quizapp"
```

```powershell
npm install
```

```powershell
npx prisma db push
```

```powershell
npm run db:seed
```

После `db:seed` появятся тестовые аккаунты:
```
Admin:     login=admin      password=admin123
Organizer: login=organizer  password=organizer123
```

---

## Шаг 3 — Запуск (каждый раз)

### Терминал 1 — Backend

```powershell
cd C:\путь\до\папки\quizapp\server
$env:PATH += ";C:\Program Files\PostgreSQL\17\bin"
$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5432/quizapp"
npm run dev
```

Должно появиться:
```
✅ Server running on http://localhost:4000
```

### Терминал 2 — Frontend

Откройте **второй** PowerShell:

```powershell
cd C:\путь\до\папки\quizapp
npm install
npm run dev
```

Должно появиться:
```
Local: http://localhost:5173/
```

### Открыть приложение

Перейдите в браузере по адресу:
```
http://localhost:5173
```

---

## Остановка

В каждом терминале нажмите **Ctrl+C**.

---

## Структура проекта

```
quizapp/
├── setup.ps1          ← скрипт установки (запускать 1 раз)
├── START.md           ← эта инструкция
├── src/               ← Frontend (React)
└── server/            ← Backend (Node.js + Express)
    ├── .env           ← настройки сервера
    └── prisma/        ← схема базы данных
```

---

## Роли пользователей

| Роль | Возможности |
|------|-------------|
| **Игрок** | Проходить квизы, смотреть историю |
| **Организатор** | Создавать квизы, смотреть результаты |
| **Администратор** | Всё + управление пользователями |

---

## Частые проблемы

### «vite не является командой»
```powershell
cd quizapp
npm install
npm run dev
```

### «P1000: Authentication failed»
Выполните по очереди (не через `;`):
```powershell
$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5432/quizapp"
npx prisma db push
```

### PostgreSQL не запускается после перезагрузки
```powershell
# От имени Администратора:
Start-Service "postgresql-x64-17"
```

Или через PowerShell от администратора:
```powershell
Restart-Service "postgresql-x64-17"
```

### Забыли пароль к базе данных
1. Откройте `C:\Program Files\PostgreSQL\17\data\pg_hba.conf`
2. Замените `scram-sha-256` на `trust` в строках с `127.0.0.1` и `::1`
3. Перезапустите службу PostgreSQL (от администратора):
   ```powershell
   Restart-Service "postgresql-x64-17"
   ```
4. Зайдите в psql и смените пароль:
   ```powershell
   psql -U postgres -h localhost
   ```
   ```sql
   ALTER USER postgres WITH PASSWORD 'postgres';
   \q
   ```
5. Верните `scram-sha-256` в `pg_hba.conf` и снова перезапустите службу

### Порт 4000 или 5173 занят
```powershell
# Найти что занимает порт:
netstat -ano | findstr :4000
# Завершить процесс по PID:
taskkill /PID <номер> /F
```

---

## Проверка что всё работает

| Адрес | Что должно быть |
|-------|----------------|
| `http://localhost:4000/health` | `{"status":"ok"}` |
| `http://localhost:5173` | Страница входа QuizApp |
