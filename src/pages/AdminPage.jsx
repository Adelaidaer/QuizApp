import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { usersApi, quizzesApi, attemptsApi } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input, Label, Card, CardContent, CardHeader, CardTitle, Badge, Alert, AlertDescription } from '@/components/ui/index'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog-select-tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/dialog-select-tabs'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/dialog-select-tabs'
import { formatDate } from '@/lib/utils'
import { Shield, Users, BookOpen, BarChart2, Edit, Trash2, Key, Search, Plus, AlertTriangle } from 'lucide-react'

export default function AdminPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [quizzes, setQuizzes] = useState([])
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [editUser, setEditUser] = useState(null)
  const [editUserForm, setEditUserForm] = useState({})
  const [savingUser, setSavingUser] = useState(false)
  const [userMsg, setUserMsg] = useState(null)

  const [resetPasswordUser, setResetPasswordUser] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [resettingPassword, setResettingPassword] = useState(false)
  const [resetMsg, setResetMsg] = useState(null)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { if (profile?.role === 'admin') fetchAll() }, [])

  if (profile?.role !== 'admin') return (
    <div className="text-center py-20">
      <Shield className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
      <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>Доступ запрещён</h2>
      <p className="text-muted-foreground">У вас нет прав администратора</p>
    </div>
  )

  async function fetchAll() {
    setLoading(true)
    try {
      const [u, q, a] = await Promise.all([usersApi.getAll(), quizzesApi.getMine(), attemptsApi.getAll()])
      setUsers(u)
      setQuizzes(q)
      setAttempts(a)
    } catch (err) { console.error(err) }
    setLoading(false)
  }

  function openEditUser(user) {
    setEditUser(user)
    setEditUserForm({ login: user.login, nickname: user.nickname, role: user.role })
    setUserMsg(null)
  }

  async function handleSaveUser(e) {
    e.preventDefault()
    setSavingUser(true)
    setUserMsg(null)
    try {
      const updated = await usersApi.update(editUser.id, editUserForm)
      setUsers(prev => prev.map(u => u.id === editUser.id ? { ...u, ...updated } : u))
      setUserMsg({ type: 'success', text: 'Пользователь обновлён!' })
      setTimeout(() => setEditUser(null), 1200)
    } catch (err) {
      setUserMsg({ type: 'error', text: err.message })
    } finally {
      setSavingUser(false)
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault()
    setResettingPassword(true)
    setResetMsg(null)
    try {
      await usersApi.resetPassword(resetPasswordUser.id, { newPassword })
      setResetMsg({ type: 'success', text: 'Пароль сброшен!' })
      setTimeout(() => { setResetPasswordUser(null); setNewPassword(''); setResetMsg(null) }, 1500)
    } catch (err) {
      setResetMsg({ type: 'error', text: err.message })
    } finally {
      setResettingPassword(false)
    }
  }

  async function handleDeleteUser() {
    setDeleting(true)
    try {
      await usersApi.delete(deleteTarget.id)
      setUsers(prev => prev.filter(u => u.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) { alert(err.message) }
    setDeleting(false)
  }

  async function handleDeleteQuiz() {
    setDeleting(true)
    try {
      await quizzesApi.delete(deleteTarget.id)
      setQuizzes(prev => prev.filter(q => q.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) { alert(err.message) }
    setDeleting(false)
  }

  const roleLabel = { player: 'Игрок', organizer: 'Организатор', admin: 'Администратор' }
  const roleColor = { player: 'default', organizer: 'secondary', admin: 'destructive' }
  const filteredUsers = users.filter(u => u.login?.toLowerCase().includes(search.toLowerCase()) || u.nickname?.toLowerCase().includes(search.toLowerCase()))
  const filteredQuizzes = quizzes.filter(q => q.title?.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center shadow-lg">
          <Shield className="w-7 h-7 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>Администрирование</h1>
          <p className="text-muted-foreground">Управление системой</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Пользователей', value: users.length, icon: Users, color: 'from-blue-500 to-blue-600' },
          { label: 'Квизов', value: quizzes.length, icon: BookOpen, color: 'from-violet-500 to-purple-600' },
          { label: 'Попыток', value: attempts.length, icon: BarChart2, color: 'from-green-500 to-emerald-600' },
        ].map(s => (
          <Card key={s.label} className="border-0 shadow-md">
            <CardContent className="p-5 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center flex-shrink-0`}>
                <s.icon className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Поиск..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users" className="gap-1.5"><Users className="w-4 h-4" /> Пользователи</TabsTrigger>
          <TabsTrigger value="quizzes" className="gap-1.5"><BookOpen className="w-4 h-4" /> Квизы</TabsTrigger>
          <TabsTrigger value="attempts" className="gap-1.5"><BarChart2 className="w-4 h-4" /> Попытки</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-4">
          <Card className="border-0 shadow-md">
            <CardHeader className="flex-row items-center justify-between py-4">
              <CardTitle className="text-base">Все пользователи ({filteredUsers.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b">
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Логин</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Никнейм</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Роль</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Действия</th>
                  </tr></thead>
                  <tbody>
                    {filteredUsers.map(user => (
                      <tr key={user.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 text-sm font-medium">@{user.login}</td>
                        <td className="px-4 py-3 text-sm">{user.nickname}</td>
                        <td className="px-4 py-3"><Badge variant={roleColor[user.role]}>{roleLabel[user.role]}</Badge></td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" onClick={() => openEditUser(user)} title="Редактировать"><Edit className="w-4 h-4" /></Button>
                            <Button size="sm" variant="ghost" onClick={() => { setResetPasswordUser(user); setNewPassword(''); setResetMsg(null) }} title="Сбросить пароль"><Key className="w-4 h-4" /></Button>
                            {user.id !== profile.id && (
                              <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => setDeleteTarget({ ...user, _type: 'user' })} title="Удалить"><Trash2 className="w-4 h-4" /></Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quizzes" className="mt-4">
          <Card className="border-0 shadow-md">
            <CardHeader className="flex-row items-center justify-between py-4">
              <CardTitle className="text-base">Все квизы ({filteredQuizzes.length})</CardTitle>
              <Button size="sm" onClick={() => navigate('/organizer/create')} className="gap-1"><Plus className="w-4 h-4" /> Создать</Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b">
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Название</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Автор</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Вопр.</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Попытки</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Действия</th>
                  </tr></thead>
                  <tbody>
                    {filteredQuizzes.map(quiz => (
                      <tr key={quiz.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium">{quiz.title}</p>
                          {quiz.hasPassword && <Badge variant="secondary" className="mt-0.5 text-xs">🔒 С паролем</Badge>}
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">@{quiz.creator?.login}</td>
                        <td className="px-4 py-3 text-sm">{quiz.questionCount}</td>
                        <td className="px-4 py-3 text-sm">{quiz.attemptCount}</td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" onClick={() => navigate(`/organizer/edit/${quiz.id}`)}><Edit className="w-4 h-4" /></Button>
                            <Button size="sm" variant="ghost" onClick={() => navigate(`/organizer/results/${quiz.id}`)}><BarChart2 className="w-4 h-4" /></Button>
                            <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => setDeleteTarget({ ...quiz, _type: 'quiz' })}><Trash2 className="w-4 h-4" /></Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attempts" className="mt-4">
          <Card className="border-0 shadow-md">
            <CardHeader><CardTitle className="text-base">Последние попытки ({attempts.length})</CardTitle></CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b">
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Пользователь</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Квиз</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Балл</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Дата</th>
                  </tr></thead>
                  <tbody>
                    {attempts.map(attempt => (
                      <tr key={attempt.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium">{attempt.user?.nickname}</p>
                          <p className="text-xs text-muted-foreground">@{attempt.user?.login}</p>
                        </td>
                        <td className="px-4 py-3 text-sm">{attempt.quiz?.title || '—'}</td>
                        <td className="px-4 py-3"><Badge variant="outline" className="font-mono">{attempt.score}/{attempt.totalQ}</Badge></td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(attempt.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit User Dialog */}
      <Dialog open={!!editUser} onOpenChange={() => setEditUser(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Edit className="w-5 h-5 text-primary" /> Редактировать пользователя</DialogTitle></DialogHeader>
          <form onSubmit={handleSaveUser} className="space-y-4">
            {userMsg && <Alert variant={userMsg.type === 'success' ? 'success' : 'destructive'}><AlertDescription>{userMsg.text}</AlertDescription></Alert>}
            <div className="space-y-2"><Label>Логин</Label><Input value={editUserForm.login || ''} onChange={e => setEditUserForm(p => ({ ...p, login: e.target.value }))} required /></div>
            <div className="space-y-2"><Label>Никнейм</Label><Input value={editUserForm.nickname || ''} onChange={e => setEditUserForm(p => ({ ...p, nickname: e.target.value }))} required /></div>
            <div className="space-y-2">
              <Label>Роль</Label>
              <Select value={editUserForm.role} onValueChange={v => setEditUserForm(p => ({ ...p, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="player">Игрок</SelectItem>
                  <SelectItem value="organizer">Организатор</SelectItem>
                  <SelectItem value="admin">Администратор</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setEditUser(null)}>Отмена</Button>
              <Button type="submit" className="flex-1" disabled={savingUser}>{savingUser ? 'Сохраняем...' : 'Сохранить'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!resetPasswordUser} onOpenChange={() => setResetPasswordUser(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Key className="w-5 h-5 text-primary" /> Сброс пароля</DialogTitle>
            <DialogDescription>Пользователь: <strong>@{resetPasswordUser?.login}</strong></DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4">
            {resetMsg && <Alert variant={resetMsg.type === 'success' ? 'success' : 'destructive'}><AlertDescription>{resetMsg.text}</AlertDescription></Alert>}
            <div className="space-y-2"><Label>Новый пароль</Label><Input type="password" placeholder="Минимум 6 символов" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={6} /></div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setResetPasswordUser(null)}>Отмена</Button>
              <Button type="submit" className="flex-1" disabled={resettingPassword}>{resettingPassword ? 'Сбрасываем...' : 'Сбросить'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive"><AlertTriangle className="w-5 h-5" /> Подтвердите удаление</DialogTitle>
            <DialogDescription>
              {deleteTarget?._type === 'user' ? `Пользователь @${deleteTarget?.login} будет удалён` : `Квиз "${deleteTarget?.title}" будет удалён`} безвозвратно.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 mt-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteTarget(null)}>Отмена</Button>
            <Button variant="destructive" className="flex-1" disabled={deleting}
              onClick={deleteTarget?._type === 'user' ? handleDeleteUser : handleDeleteQuiz}>
              {deleting ? 'Удаляем...' : 'Удалить'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
