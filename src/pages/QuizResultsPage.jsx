import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { quizzesApi, attemptsApi } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, Badge } from '@/components/ui/index'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog-select-tabs'
import { formatDate } from '@/lib/utils'
import { ArrowLeft, Trophy, BarChart2, CheckCircle, XCircle, User } from 'lucide-react'

export default function QuizResultsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [quiz, setQuiz] = useState(null)
  const [attempts, setAttempts] = useState([])
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedAttempt, setSelectedAttempt] = useState(null)
  const [attemptDetails, setAttemptDetails] = useState(null)
  const [loadingDetails, setLoadingDetails] = useState(false)

  useEffect(() => {
    Promise.all([
      quizzesApi.getForEdit(id),
      attemptsApi.getForQuiz(id),
    ]).then(([quizData, attemptsData]) => {
      setQuiz(quizData)
      setQuestions(quizData.questions || [])
      setAttempts(attemptsData)
    }).catch(console.error).finally(() => setLoading(false))
  }, [id])

  async function openAttempt(attempt) {
    setSelectedAttempt(attempt)
    setAttemptDetails(null)
    setLoadingDetails(true)
    try {
      const details = await attemptsApi.getDetails(attempt.id)
      setAttemptDetails(details)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingDetails(false)
    }
  }

  const avgScore = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length * 10) / 10 : 0
  const maxScore = attempts.length ? Math.max(...attempts.map(a => a.score)) : 0

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="max-w-4xl space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/organizer')}><ArrowLeft className="w-5 h-5" /></Button>
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>Результаты</h1>
          <p className="text-muted-foreground">{quiz?.title}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Попыток', value: attempts.length, icon: BarChart2, color: 'text-blue-500' },
          { label: 'Ср. балл', value: avgScore, icon: Trophy, color: 'text-yellow-500' },
          { label: 'Лучший', value: maxScore, icon: Trophy, color: 'text-green-500' },
          { label: 'Вопросов', value: questions.length, icon: CheckCircle, color: 'text-purple-500' },
        ].map(s => (
          <Card key={s.label} className="border-0 shadow-md">
            <CardContent className="p-4 flex items-center gap-3">
              <s.icon className={`w-8 h-8 ${s.color}`} />
              <div>
                <p className="text-2xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-0 shadow-md">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><User className="w-5 h-5 text-primary" /> Прохождения</CardTitle></CardHeader>
        <CardContent className="p-0">
          {attempts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <BarChart2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Никто ещё не проходил этот квиз</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-left">
                    <th className="px-4 py-3 text-sm font-medium text-muted-foreground">Пользователь</th>
                    <th className="px-4 py-3 text-sm font-medium text-muted-foreground">Балл</th>
                    <th className="px-4 py-3 text-sm font-medium text-muted-foreground">Дата</th>
                    <th className="px-4 py-3 text-sm font-medium text-muted-foreground"></th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map(attempt => (
                    <tr key={attempt.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-sm">{attempt.user?.nickname || 'Аноним'}</p>
                        <p className="text-xs text-muted-foreground">@{attempt.user?.login}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="font-mono">
                          <Trophy className="w-3 h-3 mr-1 text-yellow-500" />{attempt.score} / {attempt.totalQ}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">{formatDate(attempt.createdAt)}</td>
                      <td className="px-4 py-3">
                        <Button size="sm" variant="ghost" onClick={() => openAttempt(attempt)}>Детали</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedAttempt} onOpenChange={() => { setSelectedAttempt(null); setAttemptDetails(null) }}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Ответы: {selectedAttempt?.user?.nickname} — {selectedAttempt?.score}/{selectedAttempt?.totalQ}</DialogTitle>
          </DialogHeader>
          {loadingDetails ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : attemptDetails ? (
            <div className="space-y-3 mt-2">
              {attemptDetails.userAnswers?.map((ua, i) => {
                const q = ua.question
                let answerText = '—'
                try {
                  const parsed = JSON.parse(ua.answer)
                  if (Array.isArray(parsed)) {
                    answerText = parsed.map(aid => q.answers.find(a => a.id === aid)?.text || aid).join(', ')
                  } else if (parsed && typeof parsed === 'object') {
                    answerText = Object.entries(parsed).map(([k, v]) => `${q.answers.find(a => a.id === k)?.text || k} → ${v}`).join('; ')
                  } else if (parsed !== null) {
                    const found = q.answers.find(a => a.id === parsed)
                    answerText = found ? found.text : String(parsed)
                  }
                } catch { answerText = ua.answer || '—' }

                return (
                  <div key={ua.id} className={`p-3 rounded-xl border-l-4 ${ua.isCorrect ? 'border-green-500 bg-green-50 dark:bg-green-950/20' : 'border-red-400 bg-red-50 dark:bg-red-950/20'}`}>
                    <div className="flex items-start gap-2">
                      {ua.isCorrect ? <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{i + 1}. {q?.text}</p>
                        <p className="text-xs text-muted-foreground mt-1">Ответ: <span className="font-medium">{answerText}</span></p>
                        {!ua.isCorrect && q && (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">
                            Правильно: {q.answers.filter(a => a.isCorrect).map(a => a.text).join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
