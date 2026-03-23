import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input, Label, Card, CardContent, CardHeader, CardTitle, CardDescription, Alert, AlertDescription } from '@/components/ui/index'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/dialog-select-tabs'
import { Brain, Eye, EyeOff } from 'lucide-react'

export default function RegisterPage() {
  const [form, setForm] = useState({ login: '', nickname: '', password: '', confirmPassword: '', role: 'player' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirmPassword) {
      setError('Пароли не совпадают')
      return
    }
    if (form.login.length < 3) {
      setError('Логин должен быть не менее 3 символов')
      return
    }
    setLoading(true)
    try {
      await register({ login: form.login, nickname: form.nickname, password: form.password, role: form.role })
      navigate('/dashboard')
    } catch (err) {
      if (err.message.includes('already registered') || err.message.includes('unique')) {
        setError('Этот логин уже занят')
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-accent/20 to-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary mb-4 shadow-lg shadow-primary/30">
            <Brain className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>QuizApp</h1>
          <p className="text-muted-foreground mt-1">Создайте аккаунт</p>
        </div>

        <Card className="shadow-xl border-0 bg-card/90 backdrop-blur">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl">Регистрация</CardTitle>
            <CardDescription>Заполните форму для создания аккаунта</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label htmlFor="login">Логин <span className="text-muted-foreground text-xs">(уникальный)</span></Label>
                <Input
                  id="login"
                  placeholder="my_login"
                  value={form.login}
                  onChange={e => setForm(p => ({ ...p, login: e.target.value.toLowerCase().replace(/\s/g, '_') }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nickname">Никнейм <span className="text-muted-foreground text-xs">(отображаемое имя)</span></Label>
                <Input
                  id="nickname"
                  placeholder="Крутой Игрок"
                  value={form.nickname}
                  onChange={e => setForm(p => ({ ...p, nickname: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Роль</Label>
                <Select value={form.role} onValueChange={v => setForm(p => ({ ...p, role: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="player">Игрок</SelectItem>
                    <SelectItem value="organizer">Организатор</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Пароль</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Минимум 6 символов"
                    value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                    required
                    minLength={6}
                    className="pr-10"
                  />
                  <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Подтвердите пароль</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={form.confirmPassword}
                  onChange={e => setForm(p => ({ ...p, confirmPassword: e.target.value }))}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Создаём аккаунт...' : 'Зарегистрироваться'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground mt-4">
          Уже есть аккаунт?{' '}
          <Link to="/login" className="text-primary font-medium hover:underline">Войти</Link>
        </p>
      </div>
    </div>
  )
}
