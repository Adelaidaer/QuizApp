const express = require('express')
const router = express.Router()
const { authMiddleware, requireOrganizer } = require('../middleware/auth')
const {
  getQuizzes, getQuiz, verifyPassword,
  createQuiz, updateQuiz, deleteQuiz,
  getMyQuizzes, getQuizForEdit,
} = require('../controllers/quizzesController')

// All routes require auth
router.use(authMiddleware)

// Player + all
router.get('/', getQuizzes)
router.get('/mine', requireOrganizer, getMyQuizzes)
router.post('/verify-password', verifyPassword)
router.get('/:id', getQuiz)
router.get('/:id/edit', requireOrganizer, getQuizForEdit)

// Organizer + admin
router.post('/', requireOrganizer, createQuiz)
router.put('/:id', requireOrganizer, updateQuiz)
router.delete('/:id', requireOrganizer, deleteQuiz)

module.exports = router
