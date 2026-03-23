import { useAuth } from '@/context/AuthContext'
import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/index'
import { Button } from '@/components/ui/button'
import { BookOpen, Brain, Shield, Trophy, ArrowRight, Zap } from 'lucide-react'

export default function DashboardPage() {
  const { profile } = useAuth()

  const roleLabel = { player: 'Игрок', organizer: 'Организатор', admin: 'Администратор' }

  const cards = [
    {
      title: 'Квизы',
      description: 'Просматривайте и проходите доступные квизы',
      icon: BookOpen,
      to: '/quizzes',
      color: 'from-blue-500 to-blue-600',
      show: true,
    },
    {
      title: 'Мои квизы',
      description: 'Создавайте квизы и смотрите результаты',
      icon: Brain,
      to: '/organizer',
      color: 'from-violet-500 to-purple-600',
      show: profile?.role === 'organizer' || profile?.role === 'admin',
    },
    {
      title: 'Профиль',
      description: 'Настройки аккаунта и история прохождений',
      icon: Trophy,
      to: '/profile',
      color: 'from-amber-500 to-orange-500',
      show: true,
    },
    {
      title: 'Админ-панель',
      description: 'Управление пользователями, квизами и контентом',
      icon: Shield,
      to: '/admin',
      color: 'from-rose-500 to-red-600',
      show: profile?.role === 'admin',
    },
  ].filter(c => c.show)

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-primary via-purple-600 to-indigo-700 p-8 text-white shadow-2xl shadow-primary/20">
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-white/70 text-sm mb-2">
            <Zap className="w-4 h-4" />
            <span className="capitalize">{roleLabel[profile?.role] || profile?.role}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
            Привет, {profile?.nickname}! 👋
          </h1>
          <p className="text-white/80 text-lg">Готовы проверить свои знания?</p>
          <Link to="/quizzes">
            <Button className="mt-4 bg-white text-primary hover:bg-white/90 font-semibold shadow-lg">
              Начать квиз <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>
        {/* decorative */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 right-16 w-32 h-32 bg-white/5 rounded-full translate-y-1/2" />
      </div>

      {/* Navigation cards */}
      <div>
        <h2 className="text-lg font-semibold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Разделы</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map(({ title, description, icon: Icon, to, color }) => (
            <Link key={to} to={to}>
              <Card className="quiz-card-hover cursor-pointer h-full border-0 shadow-md overflow-hidden group">
                <CardContent className="p-6 flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg flex-shrink-0 group-hover:scale-110 transition-transform`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base mb-1" style={{ fontFamily: 'Syne, sans-serif' }}>{title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all flex-shrink-0 mt-1" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
