-- ============================================================
-- QuizApp — Полная SQL схема для Supabase
-- Выполните этот скрипт в Supabase SQL Editor
-- ============================================================

-- 1. ПОЛЬЗОВАТЕЛИ
-- Таблица дополняет встроенную auth.users Supabase
CREATE TABLE IF NOT EXISTS public.users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  login       TEXT UNIQUE NOT NULL,
  nickname    TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'organizer', 'admin')),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 2. КВИЗЫ
CREATE TABLE IF NOT EXISTS public.quizzes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  description  TEXT,
  image_url    TEXT,
  password     TEXT,                  -- NULL = открытый квиз
  creator_id   UUID REFERENCES public.users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ВОПРОСЫ
CREATE TABLE IF NOT EXISTS public.questions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id     UUID REFERENCES public.quizzes(id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN ('single', 'multiple', 'text', 'match')),
  text        TEXT NOT NULL,
  image_url   TEXT,
  time_limit  INTEGER,                -- секунды; NULL = без ограничения
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 4. ВАРИАНТЫ ОТВЕТОВ
CREATE TABLE IF NOT EXISTS public.answers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE,
  text        TEXT NOT NULL,
  is_correct  BOOLEAN NOT NULL DEFAULT FALSE
);

-- 5. ПОПЫТКИ ПРОХОЖДЕНИЯ
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id     UUID REFERENCES public.quizzes(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES public.users(id) ON DELETE CASCADE,
  score       INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 6. ОТВЕТЫ ПОЛЬЗОВАТЕЛЯ
CREATE TABLE IF NOT EXISTS public.user_answers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id  UUID REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE,
  answer      TEXT,                   -- JSON-строка (id или массив id или текст)
  is_correct  BOOLEAN NOT NULL DEFAULT FALSE
);

-- ============================================================
-- ИНДЕКСЫ для производительности
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_quizzes_creator       ON public.quizzes(creator_id);
CREATE INDEX IF NOT EXISTS idx_questions_quiz        ON public.questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_answers_question      ON public.answers(question_id);
CREATE INDEX IF NOT EXISTS idx_attempts_quiz         ON public.quiz_attempts(quiz_id);
CREATE INDEX IF NOT EXISTS idx_attempts_user         ON public.quiz_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_answers_attempt  ON public.user_answers(attempt_id);

-- ============================================================
-- RLS (Row Level Security)
-- ============================================================
ALTER TABLE public.users         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_answers  ENABLE ROW LEVEL SECURITY;

-- ── USERS ────────────────────────────────────────────────────

-- Каждый видит свою строку
CREATE POLICY "users_select_own" ON public.users
  FOR SELECT USING (auth.uid() = id);

-- Администратор видит всех
CREATE POLICY "users_select_admin" ON public.users
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- Вставка при регистрации
CREATE POLICY "users_insert_self" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Обновление своих данных
CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Администратор обновляет всех
CREATE POLICY "users_update_admin" ON public.users
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- Удаление только администратором
CREATE POLICY "users_delete_admin" ON public.users
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- ── QUIZZES ──────────────────────────────────────────────────

-- Все аутентифицированные видят все квизы
CREATE POLICY "quizzes_select_all" ON public.quizzes
  FOR SELECT USING (auth.role() = 'authenticated');

-- Вставка: организаторы и администраторы
CREATE POLICY "quizzes_insert_org_admin" ON public.quizzes
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('organizer', 'admin'))
    AND creator_id = auth.uid()
  );

-- Обновление: владелец или администратор
CREATE POLICY "quizzes_update_owner_admin" ON public.quizzes
  FOR UPDATE USING (
    creator_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- Удаление: владелец или администратор
CREATE POLICY "quizzes_delete_owner_admin" ON public.quizzes
  FOR DELETE USING (
    creator_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- ── QUESTIONS ────────────────────────────────────────────────

CREATE POLICY "questions_select_all" ON public.questions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "questions_insert_owner_admin" ON public.questions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quizzes
      WHERE id = quiz_id AND (
        creator_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
      )
    )
  );

CREATE POLICY "questions_update_owner_admin" ON public.questions
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.quizzes
      WHERE id = quiz_id AND (
        creator_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
      )
    )
  );

CREATE POLICY "questions_delete_owner_admin" ON public.questions
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.quizzes
      WHERE id = quiz_id AND (
        creator_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
      )
    )
  );

-- ── ANSWERS ──────────────────────────────────────────────────

CREATE POLICY "answers_select_all" ON public.answers
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "answers_insert_owner_admin" ON public.answers
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questions q
      JOIN public.quizzes qz ON qz.id = q.quiz_id
      WHERE q.id = question_id AND (
        qz.creator_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
      )
    )
  );

CREATE POLICY "answers_update_owner_admin" ON public.answers
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      JOIN public.quizzes qz ON qz.id = q.quiz_id
      WHERE q.id = question_id AND (
        qz.creator_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
      )
    )
  );

CREATE POLICY "answers_delete_owner_admin" ON public.answers
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      JOIN public.quizzes qz ON qz.id = q.quiz_id
      WHERE q.id = question_id AND (
        qz.creator_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
      )
    )
  );

-- ── QUIZ_ATTEMPTS ────────────────────────────────────────────

-- Игрок видит только свои попытки; организатор/администратор — все
CREATE POLICY "attempts_select_own_or_admin" ON public.quiz_attempts
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.quizzes WHERE id = quiz_id AND creator_id = auth.uid()
    )
    OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "attempts_insert_self" ON public.quiz_attempts
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "attempts_delete_admin" ON public.quiz_attempts
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- ── USER_ANSWERS ──────────────────────────────────────────────

CREATE POLICY "user_answers_select_own_or_org" ON public.user_answers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.quiz_attempts
      WHERE id = attempt_id AND (
        user_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM public.quizzes
          WHERE id = quiz_id AND creator_id = auth.uid()
        )
        OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
      )
    )
  );

CREATE POLICY "user_answers_insert_self" ON public.user_answers
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quiz_attempts
      WHERE id = attempt_id AND user_id = auth.uid()
    )
  );

-- ============================================================
-- Функция: автоматически создаём запись в public.users
-- при регистрации через Supabase Auth (опционально, 
-- используйте если хотите server-side trigger)
-- ============================================================
-- CREATE OR REPLACE FUNCTION public.handle_new_user()
-- RETURNS TRIGGER AS $$
-- BEGIN
--   INSERT INTO public.users (id, login, nickname, role)
--   VALUES (
--     NEW.id,
--     COALESCE(NEW.raw_user_meta_data->>'login', NEW.email),
--     COALESCE(NEW.raw_user_meta_data->>'nickname', 'User'),
--     COALESCE(NEW.raw_user_meta_data->>'role', 'player')
--   );
--   RETURN NEW;
-- END;
-- $$ LANGUAGE plpgsql SECURITY DEFINER;
--
-- CREATE OR REPLACE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
