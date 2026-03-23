// Wrap async route handlers to catch errors automatically
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

// Global error handler
function errorHandler(err, req, res, next) {
  console.error(`[${new Date().toISOString()}] ERROR:`, err.message)

  // Prisma unique constraint violation
  if (err.code === 'P2002') {
    const field = err.meta?.target?.[0] || 'поле'
    return res.status(409).json({ error: `Значение поля "${field}" уже занято` })
  }

  // Prisma record not found
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Запись не найдена' })
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Неверный токен' })
  }

  // Validation errors
  if (err.status) {
    return res.status(err.status).json({ error: err.message })
  }

  res.status(500).json({ error: 'Внутренняя ошибка сервера' })
}

// 404 handler
function notFound(req, res) {
  res.status(404).json({ error: `Маршрут ${req.method} ${req.path} не найден` })
}

module.exports = { asyncHandler, errorHandler, notFound }
