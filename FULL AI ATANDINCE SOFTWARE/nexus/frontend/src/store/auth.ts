import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '@/lib/api'

interface User {
  id: string
  email: string
  role: 'admin' | 'manager' | 'employee'
  full_name?: string
  avatar_url?: string
  department?: string
  job_title?: string
}

interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  updateUser: (data: Partial<User>) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true })
        try {
          const res = await api.post('/auth/login', { email, password })
          const { token, user } = res.data
          set({ token, user, isLoading: false })
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
        } catch (err: any) {
          set({ isLoading: false })
          throw new Error(err.response?.data?.message || 'Login failed')
        }
      },

      logout: () => {
        set({ user: null, token: null })
        delete api.defaults.headers.common['Authorization']
        window.location.href = '/login'
      },

      updateUser: (data) => {
        set(state => ({ user: state.user ? { ...state.user, ...data } : null }))
      }
    }),
    {
      name: 'nexus-auth',
      partialize: (state) => ({ token: state.token, user: state.user })
    }
  )
)
