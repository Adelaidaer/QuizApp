import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { quizzesApi, attemptsApi } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/dialog-select-tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog-select-tabs'
import { Input, Label, Alert, AlertDescription, Card, CardContent } from '@/components/ui/index'
import { Button } from '@/components/ui/button'
import QuizCard from '@/components/quiz/QuizCard'
import { Globe, Lock, Search, BookOpen } from 'lucide-react'

export default function QuizzesPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [openQuizzes, setOpenQuizzes] = useState([])
  const [lockedQuizzes, setLockedQuizzes] = useState([])
  const [passedIds, setPassedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [passwordQuiz, setPasswordQuiz] = useState(null)
  const [passwordInput, setPasswordInput] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [checkingPassword, setCheckingPassword] = useState(false)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setLoading(true)
    try {
      const [open, locked, attempts] = await Promise.all([
        quizzesApi.getAll('open'),
        quizzesApi.getAll('locked'),
        attemptsApi.getMy(),
      ])
      setOpenQuizzes(open)
      setLockedQuizzes(locked)
      setPassedIds(new Set(attempts.map(a => a.quizId)))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function filterQuizzes(list) {
    if (!search.trim()) return list
    const q = search.toLowerCase()
    return list.filter(quiz =>
      quiz.title.toLowerCase().includes(q) ||
      (quiz.description || '').toLowerCase().includes(q)
    )
  }

  function handlePasswordRequired(quiz) {
    setPasswordQuiz(quiz)
    setPasswordInput('')
    setPasswordError('')
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault()
    setPasswordError('')
    setCheckingPassword(true)
    try {
      const { valid } = await quizzesApi.verifyPassword({
        quizId: passwordQuiz.id,
        password: passwordInput,
      })
      if (valid) {
        setPasswordQuiz(null)
        navigate(`/quiz/${passwordQuiz.id}`)
      } else {
        setPasswordError('Неверный пароль')
      }
    } catch {
      setPasswordError('Ошибка проверки пароля')
    } finally {
      setCheckingPassword(false)
    }
  }

  function QuizGrid({ items, emptyMessage }) {
    if (loading) return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="border-0 shadow-md overflow-hidden animate-pulse">
            <div className="h-40 bg-muted" />
            <CardContent className="p-4 space-y-2">
              <div className="h-4 bg-muted rounded w-3/4" />
              <div className="h-3 bg-muted rounded w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
    if (items.length === 0) return (
      <div className="text-center py-16">
        <BookOpen className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
        <p className="text-muted-foreground text-lg">{emptyMessage}</p>
      </div>
    )
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(q => (
          <QuizCard
            key={q.id}
            quiz={{ ...q, image_url: q.imageUrl, question_count: q.questionCount, password: q.hasPassword ? 'yes' : null }}
            isPassed={passedIds.has(q.id)}
            onPasswordRequired={q.hasPassword ? handlePasswordRequired : undefined}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>Квизы</h1>
          <p className="text-muted-foreground mt-1">Найдите и пройдите интересный квиз</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Поиск квизов..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <Tabs defaultValue="open">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="open" className="flex items-center gap-1.5">
            <Globe className="w-4 h-4" /> Открытые
            <span className="ml-1 text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">{filterQuizzes(openQuizzes).length}</span>
          </TabsTrigger>
          <TabsTrigger value="locked" className="flex items-center gap-1.5">
            <Lock className="w-4 h-4" /> С паролем
            <span className="ml-1 text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">{filterQuizzes(lockedQuizzes).length}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="open" className="mt-6">
          <QuizGrid items={filterQuizzes(openQuizzes)} emptyMessage="Открытых квизов пока нет" />
        </TabsContent>
        <TabsContent value="locked" className="mt-6">
          <QuizGrid items={filterQuizzes(lockedQuizzes)} emptyMessage="Квизов с паролем пока нет" />
        </TabsContent>
      </Tabs>

      <Dialog open={!!passwordQuiz} onOpenChange={() => setPasswordQuiz(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" /> Введите пароль
            </DialogTitle>
            <DialogDescription>Квиз защищён паролем: <strong>{passwordQuiz?.title}</strong></DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {passwordError && <Alert variant="destructive"><AlertDescription>{passwordError}</AlertDescription></Alert>}
            <div className="space-y-2">
              <Label>Пароль квиза</Label>
              <Input type="password" placeholder="Введите пароль..." value={passwordInput} onChange={e => setPasswordInput(e.target.value)} autoFocus required />
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setPasswordQuiz(null)}>Отмена</Button>
              <Button type="submit" className="flex-1" disabled={checkingPassword}>{checkingPassword ? 'Проверяем...' : 'Войти'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
