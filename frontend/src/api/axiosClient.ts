import axios from 'axios'
import type { ApiError } from '../types'

/**
 * AXIOS CLIENT — centralized HTTP configuration
 *
 * Instead of calling axios.get('http://localhost:8080/api/...') everywhere,
 * we create ONE configured instance. All API files import THIS client.
 *
 * Benefits:
 *   - Base URL defined once — change the backend URL in one place
 *   - Interceptors handle auth headers / error logging globally
 *   - Consistent Content-Type headers on every request
 *
 * Axios vs fetch:
 *   - Axios automatically parses JSON response bodies
 *   - Axios throws errors for non-2xx status codes (fetch doesn't!)
 *   - Axios has built-in request/response interceptors
 *   - Axios cancels requests cleanly
 */
const axiosClient = axios.create({
  // Since vite.config.ts proxies /api → http://localhost:8080,
  // we can use just '/api' here (no full host needed in dev).
  // In production, set VITE_API_BASE_URL env variable.
  baseURL: import.meta.env.VITE_API_BASE_URL || '',

  // Default headers sent with every request
  headers: {
    'Content-Type': 'application/json',
  },

  // If request takes longer than 10 seconds, throw a timeout error
  timeout: 10000,
})

// =============================================================
// REQUEST INTERCEPTOR
// Runs before every request is sent.
// Perfect place to attach auth tokens (JWT) later.
// =============================================================
axiosClient.interceptors.request.use(
  (config) => {
    // In a real app with authentication, you'd do:
    // const token = localStorage.getItem('token')
    // if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error)
)

// =============================================================
// RESPONSE INTERCEPTOR
// Runs after every response comes back.
// We centralize error handling here — extract the error message
// from Spring Boot's GlobalExceptionHandler JSON response.
// =============================================================
axiosClient.interceptors.response.use(
  // Success (2xx): just pass the response through unchanged
  (response) => response,

  // Error (4xx, 5xx, network error):
  (error) => {
    // error.response exists if the server responded (4xx / 5xx)
    if (error.response) {
      const apiError: ApiError = error.response.data

      // Log to console in development
      console.error(`API Error ${apiError.status}: ${apiError.message}`)

      // Re-throw with the clean API error so components can use it
      return Promise.reject(apiError)
    }

    // Network error (server down, no internet, etc.)
    if (error.request) {
      const networkError: ApiError = {
        status: 0,
        message: 'Cannot connect to server. Is the backend running on port 8080?',
        timestamp: new Date().toISOString(),
      }
      return Promise.reject(networkError)
    }

    // Something else went wrong
    return Promise.reject({ status: 0, message: error.message, timestamp: new Date().toISOString() })
  }
)

export default axiosClient
