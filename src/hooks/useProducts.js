import { useEffect, useState } from 'react'
import { apiRequest } from '../services/apiClient'

export function useProducts({ search = '', category = '', reloadKey = 0 } = {}) {
  const [result, setResult] = useState({ key: '', products: [], error: '' })
  const params = new URLSearchParams({ limit: '100' })
  if (search.trim()) params.set('search', search.trim())
  if (category) params.set('category', category)
  const url = `/api/products?${params}`
  const key = `${url}|${reloadKey}`

  useEffect(() => {
    const controller = new AbortController()
    apiRequest(url, { signal: controller.signal })
      .then((response) => setResult({ key, products: response.products, error: '' }))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setResult({ key, products: [], error: requestError.message })
      })

    return () => controller.abort()
  }, [key, url])

  return {
    products: result.key === key ? result.products : [],
    loading: result.key !== key,
    error: result.key === key ? result.error : '',
  }
}
