const bcrypt = require('bcryptjs')
const prisma = require('../services/prisma')
const { asyncHandler } = require('../middleware/errors')

// GET /users/me
const getMe = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, login: true, nickname: true, role: true, createdAt: true },
  })
  res.json(user)
})

// PUT /users/profile
const updateProfile = asyncHandler(async (req, res) => {
  const { nickname } = req.body
  if (!nickname || !nickname.trim()) {
    return res.status(400).json({ error: 'Никнейм не может быть пустым' })
  }

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { nickname: nickname.trim() },
    select: { id: true, login: true, nickname: true, role: true },
  })
  res.json(user)
})

// PUT /users/password
const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'Новый пароль должен быть не менее 6 символов' })
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id } })

  if (currentPassword) {
    const valid = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!valid) {
      return res.status(400).json({ error: 'Текущий пароль неверный' })
    }
  }

  const passwordHash = await bcrypt.hash(newPassword, 12)
  await prisma.user.update({
    where: { id: req.user.id },
    data: { passwordHash },
  })

  res.json({ message: 'Пароль успешно изменён' })
})

// GET /users/my-attempts  — quiz history for current player
const getMyAttempts = asyncHandler(async (req, res) => {
  const attempts = await prisma.quizAttempt.findMany({
    where: { userId: req.user.id },
    include: { quiz: { select: { id: true, title: true, description: true } } },
    orderBy: { createdAt: 'desc' },
  })
  res.json(attempts)
})

// ─── Admin routes ────────────────────────────────────────────

// GET /users  — admin only
const getAllUsers = asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, login: true, nickname: true, role: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  })
  res.json(users)
})

// PUT /users/:id  — admin only
const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { login, nickname, role } = req.body

  const allowedRoles = ['player', 'organizer', 'admin']
  if (role && !allowedRoles.includes(role)) {
    return res.status(400).json({ error: 'Недопустимая роль' })
  }

  if (login) {
    const existing = await prisma.user.findFirst({
      where: { login, id: { not: id } },
    })
    if (existing) {
      return res.status(409).json({ error: 'Этот логин уже занят' })
    }
  }

  const updateData = {}
  if (login) updateData.login = login
  if (nickname) updateData.nickname = nickname
  if (role) updateData.role = role

  const user = await prisma.user.update({
    where: { id },
    data: updateData,
    select: { id: true, login: true, nickname: true, role: true },
  })
  res.json(user)
})

// PUT /users/:id/password  — admin only: reset any user's password
const adminResetPassword = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { newPassword } = req.body

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'Пароль должен быть не менее 6 символов' })
  }

  const passwordHash = await bcrypt.hash(newPassword, 12)
  await prisma.user.update({
    where: { id },
    data: { passwordHash },
  })

  res.json({ message: 'Пароль сброшен' })
})

// DELETE /users/:id  — admin only
const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params

  if (id === req.user.id) {
    return res.status(400).json({ error: 'Нельзя удалить самого себя' })
  }

  await prisma.user.delete({ where: { id } })
  res.json({ message: 'Пользователь удалён' })
})

module.exports = {
  getMe, updateProfile, updatePassword, getMyAttempts,
  getAllUsers, updateUser, adminResetPassword, deleteUser,
}
