const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const prisma = require('../services/prisma')
const { asyncHandler } = require('../middleware/errors')

function signToken(userId) {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  )
}

// POST /auth/register
const register = asyncHandler(async (req, res) => {
  const { login, nickname, password, role } = req.body

  if (!login || !nickname || !password) {
    return res.status(400).json({ error: 'Логин, никнейм и пароль обязательны' })
  }
  if (login.length < 3) {
    return res.status(400).json({ error: 'Логин должен быть не менее 3 символов' })
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Пароль должен быть не менее 6 символов' })
  }

  const allowedRoles = ['player', 'organizer']
  const userRole = allowedRoles.includes(role) ? role : 'player'

  const existing = await prisma.user.findUnique({ where: { login } })
  if (existing) {
    return res.status(409).json({ error: 'Этот логин уже занят' })
  }

  const passwordHash = await bcrypt.hash(password, 12)

  const user = await prisma.user.create({
    data: { login, nickname, passwordHash, role: userRole },
    select: { id: true, login: true, nickname: true, role: true, createdAt: true },
  })

  const token = signToken(user.id)
  res.status(201).json({ token, user })
})

// POST /auth/login
const login = asyncHandler(async (req, res) => {
  const { login, password } = req.body

  if (!login || !password) {
    return res.status(400).json({ error: 'Логин и пароль обязательны' })
  }

  const user = await prisma.user.findUnique({ where: { login } })
  if (!user) {
    return res.status(401).json({ error: 'Неверный логин или пароль' })
  }

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) {
    return res.status(401).json({ error: 'Неверный логин или пароль' })
  }

  const token = signToken(user.id)
  const { passwordHash: _, ...safeUser } = user

  res.json({ token, user: safeUser })
})

// GET /auth/me  — verify token & return current user
const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user })
})

module.exports = { register, login, me }
