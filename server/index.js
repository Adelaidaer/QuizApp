require('dotenv').config()
const express = require('express')
const cors = require('cors')
const path = require('path')

const authRoutes = require('./routes/auth')
const usersRoutes = require('./routes/users')
const quizzesRoutes = require('./routes/quizzes')
const attemptsRoutes = require('./routes/attempts')
const uploadRoutes = require('./routes/upload')
const { errorHandler, notFound } = require('./middleware/errors')

const app = express()
const PORT = process.env.PORT || 4000

// ─── Middleware ───────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// ─── Health check ────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// ─── API Routes ──────────────────────────────────────────────
app.use('/api/auth', authRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/quizzes', quizzesRoutes)
app.use('/api/attempts', attemptsRoutes)
app.use('/api/upload', uploadRoutes)

// ─── Error handlers ──────────────────────────────────────────
app.use(notFound)
app.use(errorHandler)

// ─── Start ───────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`)
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`)
  console.log(`   Client URL:  ${process.env.CLIENT_URL || 'http://localhost:5173'}`)
})

module.exports = app
