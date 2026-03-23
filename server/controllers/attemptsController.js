const prisma = require('../services/prisma')
const { asyncHandler } = require('../middleware/errors')

// POST /attempts  — submit completed quiz
const submitAttempt = asyncHandler(async (req, res) => {
  const { quizId, answers } = req.body
  // answers: [{ questionId, answer }]
  // answer is a JSON-serialisable value: answerId (string), answerIds (string[]), text (string)

  if (!quizId) return res.status(400).json({ error: 'quizId обязателен' })
  if (!Array.isArray(answers)) return res.status(400).json({ error: 'answers должен быть массивом' })

  // Load quiz with questions + correct answers
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      questions: {
        include: { answers: true },
        orderBy: { orderIndex: 'asc' },
      },
    },
  })

  if (!quiz) return res.status(404).json({ error: 'Квиз не найден' })

  let score = 0
  const userAnswersData = []

  for (const question of quiz.questions) {
    const userAnswer = answers.find(a => a.questionId === question.id)
    const rawAnswer = userAnswer?.answer ?? null
    let isCorrect = false

    switch (question.type) {
      case 'single': {
        const correctAnswer = question.answers.find(a => a.isCorrect)
        isCorrect = correctAnswer && rawAnswer === correctAnswer.id
        break
      }
      case 'multiple': {
        const correctIds = question.answers.filter(a => a.isCorrect).map(a => a.id).sort()
        const selectedIds = (Array.isArray(rawAnswer) ? rawAnswer : []).sort()
        isCorrect =
          correctIds.length === selectedIds.length &&
          correctIds.every((id, i) => id === selectedIds[i])
        break
      }
      case 'text': {
        const correctAnswer = question.answers.find(a => a.isCorrect)
        isCorrect =
          correctAnswer &&
          typeof rawAnswer === 'string' &&
          rawAnswer.trim().toLowerCase() === correctAnswer.text.trim().toLowerCase()
        break
      }
      case 'match': {
        // rawAnswer: { [leftAnswerId]: rightText }
        if (rawAnswer && typeof rawAnswer === 'object') {
          const pairs = question.answers.filter(a => a.isCorrect)
          isCorrect = pairs.every(p => rawAnswer[p.id] === p.text)
        }
        break
      }
    }

    if (isCorrect) score++

    userAnswersData.push({
      questionId: question.id,
      answer: JSON.stringify(rawAnswer),
      isCorrect,
    })
  }

  // Create attempt with all user answers in one transaction
  const attempt = await prisma.quizAttempt.create({
    data: {
      quizId,
      userId: req.user.id,
      score,
      totalQ: quiz.questions.length,
      userAnswers: {
        create: userAnswersData,
      },
    },
    include: {
      quiz: { select: { id: true, title: true } },
    },
  })

  res.status(201).json({
    attemptId: attempt.id,
    score,
    total: quiz.questions.length,
    percentage: Math.round((score / quiz.questions.length) * 100),
    quiz: attempt.quiz,
    createdAt: attempt.createdAt,
  })
})

// GET /attempts/my  — current user's attempt history
const getMyAttempts = asyncHandler(async (req, res) => {
  const attempts = await prisma.quizAttempt.findMany({
    where: { userId: req.user.id },
    include: {
      quiz: { select: { id: true, title: true, description: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  res.json(attempts)
})

// GET /attempts/quiz/:quizId  — organizer: all attempts for a specific quiz
const getQuizAttempts = asyncHandler(async (req, res) => {
  const { quizId } = req.params

  const quiz = await prisma.quiz.findUnique({ where: { id: quizId } })
  if (!quiz) return res.status(404).json({ error: 'Квиз не найден' })

  if (req.user.role !== 'admin' && quiz.creatorId !== req.user.id) {
    return res.status(403).json({ error: 'Нет доступа' })
  }

  const attempts = await prisma.quizAttempt.findMany({
    where: { quizId },
    include: {
      user: { select: { id: true, login: true, nickname: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  res.json(attempts)
})

// GET /attempts/:attemptId/details  — detailed attempt with user's answers
const getAttemptDetails = asyncHandler(async (req, res) => {
  const { attemptId } = req.params

  const attempt = await prisma.quizAttempt.findUnique({
    where: { id: attemptId },
    include: {
      user: { select: { id: true, login: true, nickname: true } },
      quiz: { select: { id: true, title: true, creatorId: true } },
      userAnswers: {
        include: {
          question: { include: { answers: true } },
        },
      },
    },
  })

  if (!attempt) return res.status(404).json({ error: 'Попытка не найдена' })

  // Only owner, quiz creator, or admin can see details
  const canView =
    attempt.userId === req.user.id ||
    attempt.quiz.creatorId === req.user.id ||
    req.user.role === 'admin'

  if (!canView) return res.status(403).json({ error: 'Нет доступа' })

  res.json(attempt)
})

// GET /attempts/all  — admin only: all attempts
const getAllAttempts = asyncHandler(async (req, res) => {
  const attempts = await prisma.quizAttempt.findMany({
    include: {
      user: { select: { id: true, login: true, nickname: true } },
      quiz: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  res.json(attempts)
})

module.exports = {
  submitAttempt,
  getMyAttempts,
  getQuizAttempts,
  getAttemptDetails,
  getAllAttempts,
}
