const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

// ─── Token storage ───────────────────────────────────────────
export const tokenStorage = {
  get: () => localStorage.getItem('quizapp_token'),
  set: (token) => localStorage.setItem('quizapp_token', token),
  clear: () => localStorage.removeItem('quizapp_token'),
}

// ─── Core fetch wrapper ──────────────────────────────────────
async function apiFetch(path, options = {}) {
  const token = tokenStorage.get()

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  })

  // Handle 401 — clear token and redirect to login
  if (res.status === 401) {
    tokenStorage.clear()
    if (!window.location.pathname.includes('/login')) {
      window.location.href = '/login'
    }
    const data = await res.json().catch(() => ({}))
    throw new ApiError(data.error || 'Не авторизован', 401)
  }

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new ApiError(data.error || `HTTP ${res.status}`, res.status)
  }

  return data
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

// ─── Convenience methods ─────────────────────────────────────
export const api = {
  get:    (path)         => apiFetch(path, { method: 'GET' }),
  post:   (path, body)   => apiFetch(path, { method: 'POST',   body: JSON.stringify(body) }),
  put:    (path, body)   => apiFetch(path, { method: 'PUT',    body: JSON.stringify(body) }),
  delete: (path)         => apiFetch(path, { method: 'DELETE' }),

  // Multipart file upload
  upload: (path, formData) => {
    const token = tokenStorage.get()
    return fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }).then(async res => {
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new ApiError(data.error || `HTTP ${res.status}`, res.status)
      return data
    })
  },
}

// ─── Auth API ─────────────────────────────────────────────────
export const authApi = {
  register: (body)     => api.post('/auth/register', body),
  login:    (body)     => api.post('/auth/login', body),
  me:       ()         => api.get('/auth/me'),
}

// ─── Users API ───────────────────────────────────────────────
export const usersApi = {
  getMe:          ()         => api.get('/users/me'),
  updateProfile:  (body)     => api.put('/users/profile', body),
  updatePassword: (body)     => api.put('/users/password', body),
  getMyAttempts:  ()         => api.get('/users/my-attempts'),

  // Admin
  getAll:         ()         => api.get('/users'),
  update:         (id, body) => api.put(`/users/${id}`, body),
  resetPassword:  (id, body) => api.put(`/users/${id}/password`, body),
  delete:         (id)       => api.delete(`/users/${id}`),
}

// ─── Quizzes API ─────────────────────────────────────────────
export const quizzesApi = {
  getAll:          (type)     => api.get(`/quizzes${type ? `?type=${type}` : ''}`),
  getMine:         ()         => api.get('/quizzes/mine'),
  getById:         (id)       => api.get(`/quizzes/${id}`),
  getForEdit:      (id)       => api.get(`/quizzes/${id}/edit`),
  verifyPassword:  (body)     => api.post('/quizzes/verify-password', body),
  create:          (body)     => api.post('/quizzes', body),
  update:          (id, body) => api.put(`/quizzes/${id}`, body),
  delete:          (id)       => api.delete(`/quizzes/${id}`),
}

// ─── Attempts API ────────────────────────────────────────────
export const attemptsApi = {
  submit:      (body)      => api.post('/attempts', body),
  getMy:       ()          => api.get('/attempts/my'),
  getAll:      ()          => api.get('/attempts/all'),
  getForQuiz:  (quizId)    => api.get(`/attempts/quiz/${quizId}`),
  getDetails:  (attemptId) => api.get(`/attempts/${attemptId}/details`),
}

// ─── Upload API ──────────────────────────────────────────────
export const uploadApi = {
  image: (file) => {
    const form = new FormData()
    form.append('image', file)
    return api.upload('/upload', form)
  },
}
