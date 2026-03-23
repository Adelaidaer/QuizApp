import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { quizzesApi } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, Badge } from '@/components/ui/index'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog-select-tabs'
import { formatDate } from '@/lib/utils'
import { Plus, Edit, Trash2, BarChart2, Lock, Globe, BookOpen, AlertTriangle } from 'lucide-react'

export default function OrganizerPage() {
  const navigate = useNavigate()
  const [quizzes, setQuizzes] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    quizzesApi.getMine()
      .then(setQuizzes)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete() {
    setDeleting(true)
    try {
      await quizzesApi.delete(deleteTarget.id)
      setQuizzes(prev => prev.filter(q => q.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) {
      alert(err.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>Мои квизы</h1>
          <p className="text-muted-foreground mt-1">Управляйте своими квизами</p>
        </div>
        <Link to="/organizer/create">
          <Button className="gap-2"><Plus className="w-4 h-4" /> Создать квиз</Button>
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="border-0 shadow-md animate-pulse">
              <CardContent className="p-6 space-y-3">
                <div className="h-5 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : quizzes.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>Квизов пока нет</h3>
          <p className="text-muted-foreground mb-6">Создайте свой первый квиз</p>
          <Link to="/organizer/create"><Button><Plus className="w-4 h-4 mr-2" /> Создать квиз</Button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quizzes.map(quiz => (
            <Card key={quiz.id} className="border-0 shadow-md hover:shadow-lg transition-shadow">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate" style={{ fontFamily: 'Syne, sans-serif' }}>{quiz.title}</h3>
                    {quiz.description && <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{quiz.description}</p>}
                  </div>
                  <Badge variant={quiz.hasPassword ? 'secondary' : 'outline'} className="flex-shrink-0">
                    {quiz.hasPassword ? <><Lock className="w-3 h-3 mr-1" />Закрытый</> : <><Globe className="w-3 h-3 mr-1" />Открытый</>}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> {quiz.questionCount} вопр.</span>
                  <span className="flex items-center gap-1"><BarChart2 className="w-3.5 h-3.5" /> {quiz.attemptCount} попыток</span>
                </div>
                <p className="text-xs text-muted-foreground">{formatDate(quiz.createdAt)}</p>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => navigate(`/organizer/edit/${quiz.id}`)}>
                    <Edit className="w-3.5 h-3.5" /> Изменить
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => navigate(`/organizer/results/${quiz.id}`)}>
                    <BarChart2 className="w-3.5 h-3.5" /> Результаты
                  </Button>
                  <Button size="sm" variant="outline" className="text-destructive hover:text-destructive hover:bg-destructive/10 px-3" onClick={() => setDeleteTarget(quiz)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive"><AlertTriangle className="w-5 h-5" /> Удалить квиз?</DialogTitle>
            <DialogDescription>Квиз <strong>"{deleteTarget?.title}"</strong> будет удалён безвозвратно.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 mt-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteTarget(null)}>Отмена</Button>
            <Button variant="destructive" className="flex-1" onClick={handleDelete} disabled={deleting}>{deleting ? 'Удаляем...' : 'Удалить'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
