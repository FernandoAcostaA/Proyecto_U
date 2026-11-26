import axios from 'axios'

const TOKEN_KEY = 'blackhound_token'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  headers: {
    Accept: 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = tokenStorage.get()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = String(error?.config?.url ?? '')

    if (error?.response?.status === 401 && !url.includes('/auth/')) {
      tokenStorage.clear()
      window.dispatchEvent(new Event('blackhound:session-expired'))
    }

    return Promise.reject(error)
  },
)

export function getApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'No se pudo conectar con la API. Verifica que el backend esté en http://127.0.0.1:8000.'
    }

    const data = error.response.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined

    const firstValidationError = data?.errors
      ? Object.values(data.errors).flat().find(Boolean)
      : undefined

    return firstValidationError ?? data?.message ?? 'Ocurrió un error inesperado.'
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Ocurrió un error inesperado.'
}
