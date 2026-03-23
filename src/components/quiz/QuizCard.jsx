import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/index'
import { Lock, CheckCircle, BookOpen, HelpCircle } from 'lucide-react'

export default function QuizCard({ quiz, isPassed, onPasswordRequired }) {
  const hasPassword = !!quiz.password

  const handleClick = (e) => {
    if (hasPassword && onPasswordRequired) {
      e.preventDefault()
      onPasswordRequired(quiz)
    }
  }

  // Support both imageUrl (API) and image_url (legacy)
  const imageUrl = quiz.imageUrl || quiz.image_url

  return (
    <Link to={`/quiz/${quiz.id}`} onClick={handleClick}>
      <Card className="quiz-card-hover cursor-pointer h-full overflow-hidden group border-0 shadow-md">
        {/* Image area */}
        <div className="relative w-full bg-gradient-to-br from-primary/20 via-purple-100/50 to-indigo-100/50 dark:from-primary/10 dark:via-purple-900/20 dark:to-indigo-900/20 overflow-hidden"
          style={{ aspectRatio: '16/9' }}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={quiz.title}
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
              style={{ backgroundColor: 'transparent' }}
              onError={e => { e.target.style.display = 'none' }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BookOpen className="w-12 h-12 text-primary/30" />
            </div>
          )}
          {/* Badges */}
          <div className="absolute top-3 left-3 flex gap-2 flex-wrap">
            {hasPassword && (
              <span className="flex items-center gap-1 text-xs font-medium bg-black/60 text-white px-2 py-1 rounded-full backdrop-blur-sm">
                <Lock className="w-3 h-3" /> С паролем
              </span>
            )}
            {isPassed && (
              <span className="flex items-center gap-1 text-xs font-medium bg-green-500 text-white px-2 py-1 rounded-full">
                <CheckCircle className="w-3 h-3" /> Пройден
              </span>
            )}
          </div>
        </div>

        <CardContent className="p-4">
          <h3 className="font-semibold text-base line-clamp-2 mb-1" style={{ fontFamily: 'Syne, sans-serif' }}>{quiz.title}</h3>
          {quiz.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{quiz.description}</p>
          )}
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <HelpCircle className="w-3 h-3" />
              {quiz.questionCount ?? quiz.question_count ?? '?'} вопросов
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
