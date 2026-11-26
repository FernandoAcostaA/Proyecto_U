import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DependencyList,
} from 'react'
import { getApiError } from '@/shared/api/client'

export function useApiData<T>(
  loader: () => Promise<T>,
  deps: DependencyList,
  enabled = true,
) {
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState('')
  const requestId = useRef(0)

  const reload = useCallback(async () => {
    const currentRequest = ++requestId.current
    setLoading(true)
    setError('')

    try {
      const result = await loaderRef.current()

      if (currentRequest === requestId.current) {
        setData(result)
      }

      return result
    } catch (caught) {
      if (currentRequest === requestId.current) {
        setError(getApiError(caught))
      }

      return null
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return
    }

    void reload()

    return () => {
      requestId.current++
    }
  }, [enabled, reload, ...deps])

  return { data, loading, error, reload, setData }
}
