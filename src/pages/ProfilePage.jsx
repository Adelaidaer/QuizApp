import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { attemptsApi } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input, Label, Card, CardContent, CardHeader, CardTitle, Alert, AlertDescription, Badge } from '@/components/ui/index'
import { formatDate } from '@/lib/utils'
import { User, Lock, Trophy, CheckCircle, Calendar, Star } from 'lucide-react'

export default function ProfilePage() {
  const { profile, updateProfile, updatePassword } = useAuth()
  const [nickname, setNickname] = useState(profile?.nickname || '')
  const [passwords, setPasswords] = useState({ new: '', confirm: '' })
  const [attempts, setAttempts] = useState([])
  const [loadingAttempts, setLoadingAttempts] = useState(true)
  const [nickMsg, setNickMsg] = useState(null)
  const [passMsg, setPassMsg] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    attemptsApi.getMy()
      .then(setAttempts)
      .catch(console.error)
      .finally(() => setLoadingAttempts(false))
  }, [])

  async function handleNicknameUpdate(e) {
    e.preventDefault()
    setSaving(true)
    setNickMsg(null)
    try {
      await updateProfile({ nickname })
      setNickMsg({ type: 'success', text: 'Никнейм обновлён!' })
    } catch (err) {
      setNickMsg({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function handlePasswordUpdate(e) {
    e.preventDefault()
    setPassMsg(null)
    if (passwords.new !== passwords.confirm) {
      setPassMsg({ type: 'error', text: 'Пароли не совпадают' })
      return
    }
    if (passwords.new.length < 6) {
      setPassMsg({ type: 'error', text: 'Пароль должен быть минимум 6 символов' })
      return
    }
    setSaving(true)
    try {
      await updatePassword(passwords.new)
      setPassMsg({ type: 'success', text: 'Пароль успешно изменён!' })
      setPasswords({ new: '', confirm: '' })
    } catch (err) {
      setPassMsg({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  const roleLabel = { player: 'Игрок', organizer: 'Организатор', admin: 'Администратор' }
  const roleColor = { player: 'default', organizer: 'secondary', admin: 'destructive' }

  return (
    <div className="space-y-8 max-w-4xl animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>Профиль</h1>
        <p className="text-muted-foreground mt-1">Управляйте своими данными</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <User className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>{profile?.nickname}</h2>
              <p className="text-muted-foreground text-sm">@{profile?.login}</p>
              <Badge variant={roleColor[profile?.role]} className="mt-1">{roleLabel[profile?.role]}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><User className="w-5 h-5 text-primary" /> Изменить никнейм</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleNicknameUpdate} className="space-y-4">
              {nickMsg && <Alert variant={nickMsg.type === 'success' ? 'success' : 'destructive'}><AlertDescription>{nickMsg.text}</AlertDescription></Alert>}
              <div className="space-y-2">
                <Label>Новый никнейм</Label>
                <Input value={nickname} onChange={e => setNickname(e.target.value)} required />
              </div>
              <Button type="submit" disabled={saving} className="w-full">Сохранить</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Lock className="w-5 h-5 text-primary" /> Сменить пароль</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordUpdate} className="space-y-4">
              {passMsg && <Alert variant={passMsg.type === 'success' ? 'success' : 'destructive'}><AlertDescription>{passMsg.text}</AlertDescription></Alert>}
              <div className="space-y-2">
                <Label>Новый пароль</Label>
                <Input type="password" value={passwords.new} onChange={e => setPasswords(p => ({ ...p, new: e.target.value }))} required minLength={6} />
              </div>
              <div className="space-y-2">
                <Label>Подтвердите пароль</Label>
                <Input type="password" value={passwords.confirm} onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} required />
              </div>
              <Button type="submit" disabled={saving} className="w-full">Изменить пароль</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" /> История прохождений
            <Badge variant="secondary" className="ml-auto">{attempts.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingAttempts ? (
            <p className="text-muted-foreground text-sm">Загрузка...</p>
          ) : attempts.length === 0 ? (
            <div className="text-center py-8">
              <Trophy className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">Вы ещё не проходили квизы</p>
            </div>
          ) : (
            <div className="space-y-3">
              {attempts.map(a => (
                <div key={a.id} className="flex items-center gap-4 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{a.quiz?.title || 'Удалённый квиз'}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Calendar className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{formatDate(a.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-primary/10 text-primary font-bold px-3 py-1 rounded-lg text-sm">
                    <Star className="w-3 h-3" /> {a.score}/{a.totalQ}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
