import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

let csrfPromise = null

export async function ensureCsrfCookie(force = false) {
  if (force || !document.cookie.includes('XSRF-TOKEN=')) {
    if (!csrfPromise || force) {
      csrfPromise = axios
        .get('/sanctum/csrf-cookie', {
          withCredentials: true,
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
        })
        .finally(() => {
          csrfPromise = null
        })
    }
    await csrfPromise
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config
    if (error.response?.status === 419 && config && !config._retriedCsrf) {
      config._retriedCsrf = true
      await ensureCsrfCookie(true)
      return api(config)
    }
    return Promise.reject(error)
  }
)

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) {
    return err.response.data.message
  }
  if (err?.response?.data?.errors) {
    const first = Object.values(err.response.data.errors)[0]
    if (Array.isArray(first) && first.length) return first[0]
  }
  return err?.message || fallback
}

export default api
