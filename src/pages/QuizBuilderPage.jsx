import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { quizzesApi, uploadApi } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input, Textarea, Label, Card, CardContent, CardHeader, CardTitle, Alert, AlertDescription, Separator } from '@/components/ui/index'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/dialog-select-tabs'
import { Plus, Trash2, ArrowLeft, Save, ImageIcon, Clock, Upload, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const QUESTION_TYPES = [
  { value: 'single',   label: '◉ Один ответ' },
  { value: 'multiple', label: '☑ Несколько ответов' },
  { value: 'text',     label: '✏️ Текстовый ответ' },
]

const LIMITS = {
  quizTitle: 50,
  quizDescription: 500,
  questionText: 300,
  answerText: 300,
}

function newAnswer(isCorrect = false) {
  return { id: crypto.randomUUID(), text: '', isCorrect }
}

function newQuestion() {
  return {
    id: crypto.randomUUID(),
    type: 'single',
    text: '',
    imageUrl: '',
    timeLimit: 30,
    answers: [newAnswer(true), newAnswer(false), newAnswer(false), newAnswer(false)],
  }
}

// Image upload button component
function ImageUploadField({ value, onChange, label = 'Изображение' }) {
  const fileRef = useRef()
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setUploadError('')
    try {
      const { url } = await uploadApi.image(file)
      onChange(url)
    } catch (err) {
      setUploadError('Ошибка загрузки: ' + err.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2"><ImageIcon className="w-4 h-4" /> {label}</Label>
      <div className="flex gap-2">
        <Input
          placeholder="https://... или загрузите файл"
          value={value}
          onChange={e => onChange(e.target.value)}
          className="flex-1"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => fileRef.current.click()}
          disabled={uploading}
          title="Выбрать файл"
        >
          {uploading ? <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" /> : <Upload className="w-4 h-4" />}
        </Button>
        {value && (
          <Button type="button" variant="outline" size="icon" onClick={() => onChange('')} title="Очистить">
            <X className="w-4 h-4" />
          </Button>
        )}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      </div>
      {uploadError && <p className="text-xs text-destructive">{uploadError}</p>}
      {value && value.startsWith('http') && (
        <img src={value} alt="Preview" className="h-24 w-auto max-w-full rounded-lg object-contain border bg-muted" onError={e => e.target.style.display='none'} />
      )}
    </div>
  )
}

function CharCounter({ value, max }) {
  const len = (value || '').length
  const over = len > max
  return (
    <span className={cn("text-xs ml-auto", over ? "text-destructive font-medium" : "text-muted-foreground")}>
      {len}/{max}
    </span>
  )
}

export default function QuizBuilderPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id

  const [quiz, setQuiz] = useState({ title: '', description: '', imageUrl: '', password: '', passingScore: '' })
  const [questions, setQuestions] = useState([newQuestion()])
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    setLoading(true)
    quizzesApi.getForEdit(id)
      .then(data => {
        setQuiz({
          title: data.title,
          description: data.description || '',
          imageUrl: data.imageUrl || '',
          password: data.password || '',
          passingScore: data.passingScore != null ? String(data.passingScore) : '',
        })
        if (data.questions?.length) {
          setQuestions(data.questions
            .filter(q => q.type !== 'match')
            .map(q => ({
              id: q.id,
              type: q.type,
              text: q.text,
              imageUrl: q.imageUrl || '',
              timeLimit: q.timeLimit || 30,
              answers: q.answers.map(a => ({ id: a.id, text: a.text, isCorrect: a.isCorrect })),
            })))
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [id])

  function addQuestion() { setQuestions(prev => [...prev, newQuestion()]) }
  function removeQuestion(qId) { setQuestions(prev => prev.filter(q => q.id !== qId)) }
  function updateQuestion(qId, field, value) { setQuestions(prev => prev.map(q => q.id === qId ? { ...q, [field]: value } : q)) }
  function addAnswer(qId) { setQuestions(prev => prev.map(q => q.id === qId ? { ...q, answers: [...q.answers, newAnswer()] } : q)) }
  function removeAnswer(qId, aId) { setQuestions(prev => prev.map(q => q.id === qId ? { ...q, answers: q.answers.filter(a => a.id !== aId) } : q)) }
  function updateAnswer(qId, aId, field, value) { setQuestions(prev => prev.map(q => q.id === qId ? { ...q, answers: q.answers.map(a => a.id === aId ? { ...a, [field]: value } : a) } : q)) }
  function setCorrectAnswer(qId, aId) { setQuestions(prev => prev.map(q => q.id === qId ? { ...q, answers: q.answers.map(a => ({ ...a, isCorrect: a.id === aId })) } : q)) }
  function toggleCorrectAnswer(qId, aId) { setQuestions(prev => prev.map(q => q.id === qId ? { ...q, answers: q.answers.map(a => a.id === aId ? { ...a, isCorrect: !a.isCorrect } : a) } : q)) }

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    if (!quiz.title.trim()) { setError('Введите название квиза'); return }
    if (quiz.title.length > LIMITS.quizTitle) { setError(`Название не должно превышать ${LIMITS.quizTitle} символов`); return }
    if (questions.length === 0) { setError('Добавьте хотя бы один вопрос'); return }
    for (const q of questions) {
      if (!q.text.trim()) { setError('Заполните текст всех вопросов'); return }
      if (q.text.length > LIMITS.questionText) { setError(`Текст вопроса не должен превышать ${LIMITS.questionText} символов`); return }
    }

    const passingScoreNum = quiz.passingScore !== '' ? parseInt(quiz.passingScore) : null
    if (passingScoreNum !== null && (isNaN(passingScoreNum) || passingScoreNum < 0 || passingScoreNum > questions.length)) {
      setError(`Проходной балл должен быть от 0 до ${questions.length}`)
      return
    }

    setSaving(true)
    const payload = {
      title: quiz.title,
      description: quiz.description || null,
      imageUrl: quiz.imageUrl || null,
      password: quiz.password || null,
      passingScore: passingScoreNum,
      questions: questions.map(q => ({
        type: q.type,
        text: q.text,
        imageUrl: q.imageUrl || null,
        timeLimit: parseInt(q.timeLimit) || null,
        answers: q.answers.filter(a => a.text.trim()).map(a => ({
          text: a.text.slice(0, LIMITS.answerText),
          isCorrect: a.isCorrect,
        })),
      })),
    }

    try {
      if (isEdit) await quizzesApi.update(id, payload)
      else await quizzesApi.create(payload)
      navigate('/organizer')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-16">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/organizer')}><ArrowLeft className="w-5 h-5" /></Button>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>{isEdit ? 'Редактировать квиз' : 'Создать квиз'}</h1>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

        <Card className="border-0 shadow-md">
          <CardHeader><CardTitle className="text-lg">Основная информация</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Название *</Label>
                <CharCounter value={quiz.title} max={LIMITS.quizTitle} />
              </div>
              <Input
                placeholder="Введите название..."
                value={quiz.title}
                maxLength={LIMITS.quizTitle}
                onChange={e => setQuiz(p => ({ ...p, title: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Описание</Label>
                <CharCounter value={quiz.description} max={LIMITS.quizDescription} />
              </div>
              <Textarea
                placeholder="Краткое описание..."
                value={quiz.description}
                maxLength={LIMITS.quizDescription}
                onChange={e => setQuiz(p => ({ ...p, description: e.target.value }))}
                rows={3}
              />
            </div>
            <ImageUploadField
              label="Обложка квиза"
              value={quiz.imageUrl}
              onChange={url => setQuiz(p => ({ ...p, imageUrl: url }))}
            />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Пароль <span className="text-muted-foreground text-xs">(пусто = открытый)</span></Label>
                <Input
                  type="password"
                  placeholder="Пароль для доступа..."
                  value={quiz.password}
                  onChange={e => setQuiz(p => ({ ...p, password: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>
                  Проходной балл
                  <span className="text-muted-foreground text-xs ml-1">(пусто = без порога)</span>
                </Label>
                <Input
                  type="number"
                  min="0"
                  max={questions.length}
                  placeholder={`0–${questions.length}`}
                  value={quiz.passingScore}
                  onChange={e => setQuiz(p => ({ ...p, passingScore: e.target.value }))}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold" style={{ fontFamily: 'Syne, sans-serif' }}>
            Вопросы <span className="text-muted-foreground text-base font-normal">({questions.length})</span>
          </h2>

          {questions.map((question, qIndex) => (
            <Card key={question.id} className="border-0 shadow-md">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0 mt-1">{qIndex + 1}</div>
                  <div className="flex-1 space-y-3">
                    <div className="flex gap-2">
                      <div className="flex-1 space-y-2">
                        <Label>Тип вопроса</Label>
                        <Select value={question.type} onValueChange={v => updateQuestion(question.id, 'type', v)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {QUESTION_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-32 space-y-2">
                        <Label className="flex items-center gap-1"><Clock className="w-3 h-3" /> Таймер (с)</Label>
                        <Input
                          type="number"
                          min="0"
                          max="300"
                          value={question.timeLimit}
                          onChange={e => updateQuestion(question.id, 'timeLimit', e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Текст вопроса *</Label>
                        <CharCounter value={question.text} max={LIMITS.questionText} />
                      </div>
                      <Textarea
                        placeholder="Введите вопрос..."
                        value={question.text}
                        maxLength={LIMITS.questionText}
                        onChange={e => updateQuestion(question.id, 'text', e.target.value)}
                        rows={2}
                        required
                      />
                    </div>
                    <ImageUploadField
                      label="Изображение к вопросу"
                      value={question.imageUrl}
                      onChange={url => updateQuestion(question.id, 'imageUrl', url)}
                    />
                  </div>
                  <Button type="button" variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => removeQuestion(question.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label className="text-sm">
                    {question.type === 'text' ? 'Правильный ответ' : 'Варианты ответов'}
                    {question.type === 'single' && <span className="text-muted-foreground text-xs ml-2">(кружок = правильный)</span>}
                    {question.type === 'multiple' && <span className="text-muted-foreground text-xs ml-2">(отметьте все правильные)</span>}
                  </Label>

                  {question.type === 'text' ? (
                    <Input
                      placeholder="Правильный ответ (регистр не важен)..."
                      maxLength={LIMITS.answerText}
                      value={question.answers[0]?.text || ''}
                      onChange={e => {
                        if (question.answers[0]) updateAnswer(question.id, question.answers[0].id, 'text', e.target.value)
                        else setQuestions(prev => prev.map(q => q.id === question.id
                          ? { ...q, answers: [{ id: crypto.randomUUID(), text: e.target.value, isCorrect: true }] }
                          : q))
                      }}
                    />
                  ) : (
                    <div className="space-y-2">
                      {question.answers.map(answer => (
                        <div key={answer.id} className={cn("flex items-center gap-2 p-2 rounded-lg", answer.isCorrect ? "bg-green-50 dark:bg-green-950/30" : "")}>
                          {question.type === 'single' ? (
                            <button
                              type="button"
                              onClick={() => setCorrectAnswer(question.id, answer.id)}
                              className={cn("w-5 h-5 rounded-full border-2 flex-shrink-0 transition-colors",
                                answer.isCorrect ? "border-green-500 bg-green-500" : "border-muted-foreground hover:border-green-400")}
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleCorrectAnswer(question.id, answer.id)}
                              className={cn("w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors",
                                answer.isCorrect ? "border-green-500 bg-green-500 text-white" : "border-muted-foreground hover:border-green-400")}>
                              {answer.isCorrect && <span className="text-xs">✓</span>}
                            </button>
                          )}
                          <div className="flex-1 min-w-0">
                            <Input
                              placeholder={`Вариант ${question.answers.indexOf(answer) + 1}...`}
                              value={answer.text}
                              maxLength={LIMITS.answerText}
                              onChange={e => updateAnswer(question.id, answer.id, 'text', e.target.value)}
                              className={cn(answer.isCorrect ? "border-green-300 dark:border-green-700" : "")}
                            />
                          </div>
                          <button type="button" onClick={() => removeAnswer(question.id, answer.id)} className="text-muted-foreground hover:text-destructive flex-shrink-0">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <Button type="button" variant="outline" size="sm" onClick={() => addAnswer(question.id)} className="w-full border-dashed">
                        <Plus className="w-4 h-4 mr-1" /> Добавить вариант
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}

          <Button type="button" variant="outline" onClick={addQuestion} className="w-full border-dashed py-6 text-base">
            <Plus className="w-5 h-5 mr-2" /> Добавить вопрос
          </Button>
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" className="flex-1" onClick={() => navigate('/organizer')}>Отмена</Button>
          <Button type="submit" className="flex-1 gap-2" disabled={saving}>
            <Save className="w-4 h-4" /> {saving ? 'Сохраняем...' : (isEdit ? 'Сохранить' : 'Создать квиз')}
          </Button>
        </div>
      </form>
    </div>
  )
}
