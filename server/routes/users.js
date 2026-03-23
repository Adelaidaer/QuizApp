const express = require('express')
const router = express.Router()
const { authMiddleware, requireAdmin } = require('../middleware/auth')
const {
  getMe, updateProfile, updatePassword, getMyAttempts,
  getAllUsers, updateUser, adminResetPassword, deleteUser,
} = require('../controllers/usersController')

// All routes require auth
router.use(authMiddleware)

// Current user
router.get('/me', getMe)
router.put('/profile', updateProfile)
router.put('/password', updatePassword)
router.get('/my-attempts', getMyAttempts)

// Admin only
router.get('/', requireAdmin, getAllUsers)
router.put('/:id', requireAdmin, updateUser)
router.put('/:id/password', requireAdmin, adminResetPassword)
router.delete('/:id', requireAdmin, deleteUser)

module.exports = router
