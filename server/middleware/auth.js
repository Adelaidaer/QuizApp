const jwt = require('jsonwebtoken')
const prisma = require('../services/prisma')

// Verify JWT and attach user to req
async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Токен авторизации не предоставлен' })
    }

    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, login: true, nickname: true, role: true },
    })

    if (!user) {
      return res.status(401).json({ error: 'Пользователь не найден' })
    }

    req.user = user
    next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Токен истёк' })
    }
    return res.status(401).json({ error: 'Неверный токен' })
  }
}

// Role-based access control factory
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Не авторизован' })
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Недостаточно прав' })
    }
    next()
  }
}

const requireAdmin = requireRole('admin')
const requireOrganizer = requireRole('organizer', 'admin')

module.exports = { authMiddleware, requireRole, requireAdmin, requireOrganizer }
