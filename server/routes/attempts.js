const express = require('express')
const router = express.Router()
const { authMiddleware, requireAdmin } = require('../middleware/auth')
const {
  submitAttempt, getMyAttempts,
  getQuizAttempts, getAttemptDetails, getAllAttempts,
} = require('../controllers/attemptsController')

router.use(authMiddleware)

router.post('/', submitAttempt)
router.get('/my', getMyAttempts)
router.get('/all', requireAdmin, getAllAttempts)
router.get('/quiz/:quizId', getQuizAttempts)
router.get('/:attemptId/details', getAttemptDetails)

module.exports = router
