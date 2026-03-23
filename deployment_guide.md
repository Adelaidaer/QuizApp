# 🚀 Руководство по запуску QuizApp (Node.js Backend)

## Стек

| Слой | Технология |
|------|-----------|
| Frontend | React + Vite + Tailwind + Shadcn UI |
| Backend | Node.js + Express |
| ORM | Prisma |
| БД | PostgreSQL |
| Auth | JWT + bcryptjs |
| Файлы | Локальный диск (uploads/) |

---

## Структура проекта

```
quizapp/
├── src/                        ← Frontend (React)
│   ├── lib/api.js              ← Единый API-клиент
│   ├── context/AuthContext.jsx ← JWT-авторизация
│   └── pages/                 ← Страницы
└── server/                    ← Backend (Node.js)
    ├── index.js               ← Express сервер
    ├── prisma/schema.prisma   ← Модели БД
    ├── controllers/           ← Бизнес-логика
    ├── routes/                ← API маршруты
    ├── middleware/            ← Auth, errors, upload
    └── uploads/               ← Загруженные файлы
```

---

## 1. Требования

- Node.js 18+
- PostgreSQL 14+

---

## 2. PostgreSQL

### Docker (рекомендуется)

```bash
docker run -d \
  --name quizapp-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=quizapp \
  -p 5432:5432 \
  postgres:16-alpine
```

### Ubuntu/Debian

```bash
sudo apt install postgresql
sudo systemctl start postgresql
sudo -u postgres psql -c "CREATE USER quizapp WITH PASSWORD 'password';"
sudo -u postgres psql -c "CREATE DATABASE quizapp OWNER quizapp;"
```

### macOS

```bash
brew install postgresql@16 && brew services start postgresql@16
psql postgres -c "CREATE DATABASE quizapp;"
```

---

## 3. Backend

```bash
cd server
cp .env.example .env
```

Заполните `server/.env`:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/quizapp"
JWT_SECRET="замените-на-случайную-строку-32-символа"
JWT_EXPIRES_IN="7d"
PORT=4000
CLIENT_URL="http://localhost:5173"
```

Генерация JWT_SECRET:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

```bash
npm install
npm run db:push        # создать таблицы
npm run db:seed        # тестовые данные (опционально)
npm run dev            # запуск с hot-reload
```

Тестовые аккаунты после seed:
- `admin` / `admin123` — Администратор
- `organizer` / `organizer123` — Организатор

---

## 4. Frontend

```bash
# В корне quizapp/
cp .env.example .env
# .env содержит: VITE_API_URL=http://localhost:4000/api
npm install
npm run dev
```

Открыть: `http://localhost:5173`

---

## 5. API Reference

| Метод | Путь | Роль |
|-------|------|------|
| POST | `/api/auth/register` | — |
| POST | `/api/auth/login` | — |
| GET | `/api/auth/me` | auth |
| GET/PUT | `/api/users/me`, `/profile`, `/password` | auth |
| GET/PUT/DELETE | `/api/users/:id` | admin |
| GET | `/api/quizzes` | auth |
| GET | `/api/quizzes/mine` | org+ |
| POST/PUT/DELETE | `/api/quizzes` | org+ |
| POST | `/api/attempts` | auth |
| GET | `/api/attempts/my` | auth |
| GET | `/api/attempts/all` | admin |
| GET | `/api/attempts/quiz/:id` | org+ |
| POST | `/api/upload` | auth |

---

## 6. Production

### Backend (Railway / Render / VPS)

```bash
cd server
npm install --production
npx prisma migrate deploy
npx prisma generate
npm start
```

ENV в production:
```env
DATABASE_URL=postgresql://...облачная строка...
JWT_SECRET=...случайная строка...
NODE_ENV=production
CLIENT_URL=https://ваш-фронтенд.vercel.app
```

### Frontend (Vercel)

```bash
npm run build
vercel --prod
# VITE_API_URL=https://ваш-бэкенд.railway.app/api
```

---

## 7. Prisma Studio (GUI для БД)

```bash
cd server && npm run db:studio
# Открыть: http://localhost:5555
```

---

## 8. Назначить первого администратора

```sql
UPDATE users SET role = 'admin' WHERE login = 'ваш_логин';
```

Или через API с токеном существующего админа:
```bash
curl -X PUT http://localhost:4000/api/users/USER_ID \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"role": "admin"}'
```

---

## Частые проблемы

| Проблема | Решение |
|----------|---------|
| `Cannot find @prisma/client` | `npm run db:generate` в папке server |
| CORS ошибка | Проверить `CLIENT_URL` в server/.env |
| `connect ECONNREFUSED 5432` | PostgreSQL не запущен |
| `P2002 Unique constraint` | Логин уже занят |
| Белый экран Vercel | Добавить vercel.json (уже есть в проекте) |
