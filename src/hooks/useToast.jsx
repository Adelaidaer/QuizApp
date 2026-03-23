import { useState, useCallback } from 'react'
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

let toastId = 0

export function useToast() {
  const [toasts, setToasts] = useState([])

  const toast = useCallback(({ title, description, variant = 'default', duration = 4000 }) => {
    const id = ++toastId
    setToasts(prev => [...prev, { id, title, description, variant }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration)
  }, [])

  const dismiss = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  return { toasts, toast, dismiss }
}

export function ToastContainer({ toasts, dismiss }) {
  if (!toasts.length) return null

  const icons = {
    default: <Info className="h-4 w-4 text-primary" />,
    success: <CheckCircle className="h-4 w-4 text-green-500" />,
    destructive: <AlertCircle className="h-4 w-4 text-destructive" />,
  }

  const styles = {
    default: 'border-border',
    success: 'border-green-500/30 bg-green-50 dark:bg-green-950/30',
    destructive: 'border-destructive/30 bg-destructive/10',
  }

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-80">
      {toasts.map(t => (
        <div
          key={t.id}
          className={cn(
            "flex items-start gap-3 rounded-xl border bg-background p-4 shadow-lg animate-fade-in",
            styles[t.variant]
          )}
        >
          <div className="mt-0.5">{icons[t.variant] || icons.default}</div>
          <div className="flex-1 min-w-0">
            {t.title && <p className="text-sm font-semibold">{t.title}</p>}
            {t.description && <p className="text-sm text-muted-foreground mt-0.5">{t.description}</p>}
          </div>
          <button onClick={() => dismiss(t.id)} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
