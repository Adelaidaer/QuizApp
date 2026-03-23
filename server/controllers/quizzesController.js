const prisma = require('../services/prisma')
const { asyncHandler } = require('../middleware/errors')

// GET /quizzes  — all authenticated users
const getQuizzes = asyncHandler(async (req, res) => {
  const { type } = req.query // 'open' | 'locked' | undefined (all)

  const where = {}
  if (type === 'open') where.password = null
  if (type === 'locked') where.password = { not: null }

  const quizzes = await prisma.quiz.findMany({
    where,
    include: {
      creator: { select: { id: true, login: true, nickname: true } },
      _count: { select: { questions: true, attempts: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  // Map _count fields, strip password value from response
  const result = quizzes.map(q => ({
    id: q.id,
    title: q.title,
    description: q.description,
    imageUrl: q.imageUrl,
    hasPassword: !!q.password,   // only expose boolean, not the actual password
    creatorId: q.creatorId,
    creator: q.creator,
    createdAt: q.createdAt,
    questionCount: q._count.questions,
    attemptCount: q._count.attempts,
  }))

  res.json(result)
})

// GET /quizzes/:id  — full quiz (with questions + answers for playing)
const getQuiz = asyncHandler(async (req, res) => {
  const { id } = req.params

  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: {
      creator: { select: { id: true, login: true, nickname: true } },
      questions: {
        include: { answers: true },
        orderBy: { orderIndex: 'asc' },
      },
    },
  })

  if (!quiz) return res.status(404).json({ error: 'Квиз не найден' })

  // Strip correct answers from response (don't reveal them during play)
  const safeQuestions = quiz.questions.map(q => ({
    ...q,
    answers: q.answers.map(a => ({
      id: a.id,
      text: a.text,
      // is_correct intentionally omitted for regular play
    })),
  }))

  res.json({
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    imageUrl: quiz.imageUrl,
    hasPassword: !!quiz.password,
    creatorId: quiz.creatorId,
    creator: quiz.creator,
    createdAt: quiz.createdAt,
    questions: safeQuestions,
  })
})

// POST /quizzes/verify-password  — check quiz password before playing
const verifyPassword = asyncHandler(async (req, res) => {
  const { quizId, password } = req.body

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    select: { password: true },
  })

  if (!quiz) return res.status(404).json({ error: 'Квиз не найден' })
  if (!quiz.password) return res.json({ valid: true }) // no password needed

  res.json({ valid: quiz.password === password })
})

// POST /quizzes  — organizer/admin
const createQuiz = asyncHandler(async (req, res) => {
  const { title, description, imageUrl, password, passingScore, questions } = req.body

  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Название квиза обязательно' })
  }

  const quiz = await prisma.quiz.create({
    data: {
      title: title.trim(),
      description: description?.trim() || null,
      imageUrl: imageUrl?.trim() || null,
      password: password?.trim() || null,
      passingScore: passingScore !== undefined ? passingScore : null,
      creatorId: req.user.id,
      questions: questions?.length
        ? { create: buildQuestionsData(questions) }
        : undefined,
    },
    include: {
      questions: { include: { answers: true }, orderBy: { orderIndex: 'asc' } },
      _count: { select: { questions: true } },
    },
  })

  res.status(201).json(quiz)
})

// PUT /quizzes/:id  — owner or admin
const updateQuiz = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { title, description, imageUrl, password, passingScore, questions } = req.body

  const quiz = await prisma.quiz.findUnique({ where: { id } })
  if (!quiz) return res.status(404).json({ error: 'Квиз не найден' })

  // Authorization check
  if (req.user.role !== 'admin' && quiz.creatorId !== req.user.id) {
    return res.status(403).json({ error: 'Нет доступа к этому квизу' })
  }

  // If questions provided, replace all existing ones
  if (questions !== undefined) {
    // Delete existing questions (cascade deletes answers)
    await prisma.question.deleteMany({ where: { quizId: id } })

    // Re-create
    for (const q of buildQuestionsData(questions)) {
      await prisma.question.create({
        data: { ...q, quizId: id },
      })
    }
  }

  const updated = await prisma.quiz.update({
    where: { id },
    data: {
      title: title?.trim() || quiz.title,
      description: description !== undefined ? (description?.trim() || null) : quiz.description,
      imageUrl: imageUrl !== undefined ? (imageUrl?.trim() || null) : quiz.imageUrl,
      password: password !== undefined ? (password?.trim() || null) : quiz.password,
      passingScore: passingScore !== undefined ? passingScore : quiz.passingScore,
    },
    include: {
      questions: { include: { answers: true }, orderBy: { orderIndex: 'asc' } },
      creator: { select: { id: true, login: true, nickname: true } },
    },
  })

  res.json(updated)
})

// DELETE /quizzes/:id  — owner or admin
const deleteQuiz = asyncHandler(async (req, res) => {
  const { id } = req.params

  const quiz = await prisma.quiz.findUnique({ where: { id } })
  if (!quiz) return res.status(404).json({ error: 'Квиз не найден' })

  if (req.user.role !== 'admin' && quiz.creatorId !== req.user.id) {
    return res.status(403).json({ error: 'Нет доступа к этому квизу' })
  }

  await prisma.quiz.delete({ where: { id } })
  res.json({ message: 'Квиз удалён' })
})

// GET /quizzes/mine  — organizer's own quizzes (or admin: all)
const getMyQuizzes = asyncHandler(async (req, res) => {
  const where = req.user.role === 'admin' ? {} : { creatorId: req.user.id }

  const quizzes = await prisma.quiz.findMany({
    where,
    include: {
      creator: { select: { id: true, login: true, nickname: true } },
      _count: { select: { questions: true, attempts: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  const result = quizzes.map(q => ({
    id: q.id,
    title: q.title,
    description: q.description,
    imageUrl: q.imageUrl,
    hasPassword: !!q.password,
    creatorId: q.creatorId,
    creator: q.creator,
    createdAt: q.createdAt,
    questionCount: q._count.questions,
    attemptCount: q._count.attempts,
  }))

  res.json(result)
})

// GET /quizzes/:id/edit  — full quiz with correct answers for editing
const getQuizForEdit = asyncHandler(async (req, res) => {
  const { id } = req.params

  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: {
      questions: {
        include: { answers: true },
        orderBy: { orderIndex: 'asc' },
      },
    },
  })

  if (!quiz) return res.status(404).json({ error: 'Квиз не найден' })

  if (req.user.role !== 'admin' && quiz.creatorId !== req.user.id) {
    return res.status(403).json({ error: 'Нет доступа' })
  }

  res.json(quiz)
})

// ─── Helper ──────────────────────────────────────────────────

function buildQuestionsData(questions) {
  return questions.map((q, index) => ({
    type: q.type,
    text: q.text,
    imageUrl: q.imageUrl || null,
    timeLimit: q.timeLimit || q.time_limit || null,
    orderIndex: index,
    answers: {
      create: (q.answers || [])
        .filter(a => a.text?.trim())
        .map(a => ({
          text: a.text.trim(),
          isCorrect: !!a.isCorrect || !!a.is_correct,
        })),
    },
  }))
}

module.exports = {
  getQuizzes, getQuiz, verifyPassword,
  createQuiz, updateQuiz, deleteQuiz,
  getMyQuizzes, getQuizForEdit,
}