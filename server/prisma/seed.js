const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create admin user
  const adminHash = await bcrypt.hash('admin123', 12)
  const admin = await prisma.user.upsert({
    where: { login: 'admin' },
    update: {},
    create: {
      login: 'admin',
      nickname: 'Администратор',
      passwordHash: adminHash,
      role: 'admin',
    },
  })
  console.log('Created admin:', admin.login)

  // Create organizer
  const orgHash = await bcrypt.hash('organizer123', 12)
  const organizer = await prisma.user.upsert({
    where: { login: 'organizer' },
    update: {},
    create: {
      login: 'organizer',
      nickname: 'Организатор',
      passwordHash: orgHash,
      role: 'organizer',
    },
  })
  console.log('Created organizer:', organizer.login)

  // Create sample quiz
  const quiz = await prisma.quiz.upsert({
    where: { id: 'seed-quiz-1' },
    update: {},
    create: {
      id: 'seed-quiz-1',
      title: 'Демо-квиз: Общие знания',
      description: 'Тестовый квиз для демонстрации возможностей приложения',
      creatorId: organizer.id,
    },
  })

  // Questions
  const q1 = await prisma.question.create({
    data: {
      quizId: quiz.id,
      type: 'single',
      text: 'Сколько планет в Солнечной системе?',
      timeLimit: 30,
      orderIndex: 0,
      answers: {
        create: [
          { text: '7', isCorrect: false },
          { text: '8', isCorrect: true },
          { text: '9', isCorrect: false },
          { text: '10', isCorrect: false },
        ],
      },
    },
  })

  const q2 = await prisma.question.create({
    data: {
      quizId: quiz.id,
      type: 'multiple',
      text: 'Какие из следующих являются языками программирования?',
      timeLimit: 45,
      orderIndex: 1,
      answers: {
        create: [
          { text: 'Python', isCorrect: true },
          { text: 'HTML', isCorrect: false },
          { text: 'JavaScript', isCorrect: true },
          { text: 'CSS', isCorrect: false },
          { text: 'Rust', isCorrect: true },
        ],
      },
    },
  })

  const q3 = await prisma.question.create({
    data: {
      quizId: quiz.id,
      type: 'text',
      text: 'Как называется столица Франции?',
      timeLimit: 20,
      orderIndex: 2,
      answers: {
        create: [{ text: 'Париж', isCorrect: true }],
      },
    },
  })

  console.log('Created demo quiz with 3 questions')
  console.log('\n✅ Seed complete!')
  console.log('\nAdmin credentials:   login=admin     password=admin123')
  console.log('Organizer creds:    login=organizer  password=organizer123')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
