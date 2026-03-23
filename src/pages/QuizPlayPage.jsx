import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { quizzesApi, attemptsApi } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input, Card, CardContent, Alert, AlertDescription } from '@/components/ui/index'
import { cn } from '@/lib/utils'
import { Clock, ChevronRight, CheckCircle, Trophy, ArrowLeft } from 'lucide-react'

export default function QuizPlayPage() {
  const { id } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [quiz, setQuiz]           = useState(null)
  const [questions, setQuestions] = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState('')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [userAnswers, setUserAnswers]   = useState({})
  const [timeLeft, setTimeLeft]         = useState(null)
  const [phase, setPhase]               = useState('loading')
  const [results, setResults]           = useState(null)
  const [submitting, setSubmitting]     = useState(false)

  useEffect(() => { loadQuiz() }, [id])

  async function loadQuiz() {
    setLoading(true)
    try {
      const data = await quizzesApi.getById(id)
      setQuiz(data)
      setQuestions(data.questions || [])
      setPhase('playing')
      if (data.questions?.[0]?.timeLimit) setTimeLeft(data.questions[0].timeLimit)
    } catch (err) {
      setError(err.message || 'Квиз не найден')
    } finally {
      setLoading(false)
    }
  }

  const currentQuestion = questions[currentIndex]

  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion?.timeLimit) return
    setTimeLeft(currentQuestion.timeLimit)
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(interval); handleNext(); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [currentIndex, phase])

  function handleSingleAnswer(answerId) {
    setUserAnswers(prev => ({ ...prev, [currentQuestion.id]: answerId }))
  }

  function handleMultiAnswer(answerId) {
    setUserAnswers(prev => {
      const current = prev[currentQuestion.id] || []
      const updated = current.includes(answerId) ? current.filter(a => a !== answerId) : [...current, answerId]
      return { ...prev, [currentQuestion.id]: updated }
    })
  }

  function handleTextAnswer(text) {
    setUserAnswers(prev => ({ ...prev, [currentQuestion.id]: text }))
  }

  function handleMatchAnswer(leftId, rightText) {
    setUserAnswers(prev => {
      const current = prev[currentQuestion.id] || {}
      return { ...prev, [currentQuestion.id]: { ...current, [leftId]: rightText } }
    })
  }

  const handleNext = useCallback(async () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(i => i + 1)
    } else {
      await finishQuiz()
    }
  }, [currentIndex, questions, userAnswers])

  async function finishQuiz() {
    setSubmitting(true)
    setPhase('loading')
    try {
      const answers = questions.map(q => ({
        questionId: q.id,
        answer: userAnswers[q.id] ?? null,
      }))
      const result = await attemptsApi.submit({ quizId: id, answers })
      setResults(result)
      setPhase('results')
    } catch (err) {
      setError(err.message)
      setPhase('playing')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-3">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-muted-foreground">Загрузка квиза...</p>
      </div>
    </div>
  )

  if (error) return (
    <div className="max-w-md mx-auto mt-16 text-center space-y-4">
      <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>
      <Button onClick={() => navigate('/quizzes')}><ArrowLeft className="w-4 h-4 mr-2" />Назад к квизам</Button>
    </div>
  )

  if (phase === 'results' && results) {
    const pct = results.percentage ?? Math.round((results.score / results.total) * 100)
    const passingScore = quiz?.passingScore
    const passed = passingScore == null ? null : results.score >= passingScore
    const grade = pct >= 80 ? { label: 'Отлично!', color: 'text-green-500', icon: '🏆' }
      : pct >= 60 ? { label: 'Хорошо!', color: 'text-blue-500', icon: '🎯' }
      : pct >= 40 ? { label: 'Неплохо', color: 'text-yellow-500', icon: '📚' }
      : { label: 'Попробуйте ещё', color: 'text-red-500', icon: '💪' }

    return (
      <div className="max-w-lg mx-auto mt-8 animate-fade-in">
        <Card className="border-0 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-br from-primary to-purple-700 p-8 text-white text-center">
            <div className="text-6xl mb-3">{grade.icon}</div>
            <h2 className="text-2xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>{grade.label}</h2>
            <p className="text-white/80 mt-1">{quiz?.title}</p>
          </div>
          <CardContent className="p-8 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Trophy className="w-8 h-8 text-primary" />
              <span className="text-5xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>{results.score}</span>
              <span className="text-2xl text-muted-foreground">/ {results.total}</span>
            </div>
            <div className={`text-2xl font-bold ${grade.color} mb-4`}>{pct}%</div>
            {passed !== null && (
              <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-semibold mb-4 ${passed ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'}`}>
                {passed ? '✅ Тест пройден' : `❌ Не пройден (нужно ${passingScore} из ${results.total})`}
              </div>
            )}
            <div className="w-full bg-muted rounded-full h-3 mb-8">
              <div className="bg-primary h-3 rounded-full transition-all duration-1000" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => navigate('/quizzes')}>К квизам</Button>
              <Button className="flex-1" onClick={() => navigate('/profile')}>
                <Trophy className="w-4 h-4 mr-2" /> История
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!currentQuestion) return null
  const progress = (currentIndex / questions.length) * 100
  const userAns = userAnswers[currentQuestion.id]
  const leftAnswers = currentQuestion.type === 'match' ? currentQuestion.answers : []

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Вопрос {currentIndex + 1} из {questions.length}</span>
          {currentQuestion.timeLimit && timeLeft !== null && (
            <span className={cn("flex items-center gap-1 font-mono font-medium", timeLeft <= 5 ? 'text-destructive animate-pulse' : '')}>
              <Clock className="w-4 h-4" /> {timeLeft}с
            </span>
          )}
        </div>
        <div className="w-full bg-muted rounded-full h-2">
          <div className="bg-primary h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <Card className="border-0 shadow-lg">
        <CardContent className="p-6 space-y-6">
          {currentQuestion.imageUrl && (
            <img src={currentQuestion.imageUrl} alt="Question" className="w-full rounded-lg object-contain max-h-72 bg-muted" />
          )}
          <h2 className="text-xl font-semibold" style={{ fontFamily: 'Syne, sans-serif' }}>{currentQuestion.text}</h2>

          {currentQuestion.type === 'single' && (
            <div className="space-y-3">
              {currentQuestion.answers.map(answer => (
                <button key={answer.id} onClick={() => handleSingleAnswer(answer.id)}
                  className={cn("w-full text-left p-4 rounded-xl border-2 transition-all duration-150 hover:border-primary/50",
                    userAns === answer.id ? "border-primary bg-primary/10 text-primary font-medium" : "border-border hover:bg-muted")}>
                  {answer.text}
                </button>
              ))}
            </div>
          )}

          {currentQuestion.type === 'multiple' && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Выберите все правильные ответы</p>
              {currentQuestion.answers.map(answer => {
                const selected = (userAns || []).includes(answer.id)
                return (
                  <button key={answer.id} onClick={() => handleMultiAnswer(answer.id)}
                    className={cn("w-full text-left p-4 rounded-xl border-2 transition-all duration-150 flex items-center gap-3",
                      selected ? "border-primary bg-primary/10" : "border-border hover:border-primary/50 hover:bg-muted")}>
                    <div className={cn("w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0",
                      selected ? "border-primary bg-primary" : "border-muted-foreground")}>
                      {selected && <CheckCircle className="w-3 h-3 text-white" />}
                    </div>
                    <span className={selected ? "text-primary font-medium" : ""}>{answer.text}</span>
                  </button>
                )
              })}
            </div>
          )}

          {currentQuestion.type === 'text' && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Введите ответ</p>
              <Input placeholder="Ваш ответ..." value={userAns || ''} onChange={e => handleTextAnswer(e.target.value)} className="text-base" />
            </div>
          )}

          {currentQuestion.type === 'match' && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Сопоставьте каждому элементу его пару</p>
              {leftAnswers.map(left => (
                <div key={left.id} className="flex items-center gap-3">
                  <span className="flex-1 text-sm p-3 rounded-lg bg-primary/10 text-primary font-medium">{left.text}</span>
                  <span className="text-muted-foreground">→</span>
                  <select className="flex-1 text-sm border rounded-md p-2 bg-background"
                    value={(userAns || {})[left.id] || ''}
                    onChange={e => handleMatchAnswer(left.id, e.target.value)}>
                    <option value="">Выберите...</option>
                    {currentQuestion.answers.map(a => (
                      <option key={a.id} value={a.text}>{a.text}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={() => navigate('/quizzes')}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Выйти
        </Button>
        <Button onClick={handleNext} disabled={submitting} className="px-8">
          {submitting ? 'Сохраняем...' : currentIndex < questions.length - 1
            ? (<>Далее <ChevronRight className="w-4 h-4 ml-2" /></>)
            : (<>Завершить <CheckCircle className="w-4 h-4 ml-2" /></>)}
        </Button>
      </div>
    </div>
  )
}
