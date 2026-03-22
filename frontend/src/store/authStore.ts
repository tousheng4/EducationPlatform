import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { UserInfo } from '../types'
import type { RoleType } from '../constants'
import { STORAGE_KEYS } from '../constants'

interface AuthState {
  token: string | null
  userInfo: UserInfo | null
  roles: RoleType[]
  setAuth: (token: string, userInfo: UserInfo) => void
  clearAuth: () => void
  hasRole: (role: RoleType) => boolean
  hasAnyRole: (roles: RoleType[]) => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      userInfo: null,
      roles: [],

      setAuth: (token, userInfo) => {
        set({ token, userInfo, roles: userInfo.roles as RoleType[] })
      },

      clearAuth: () => {
        set({ token: null, userInfo: null, roles: [] })
      },

      hasRole: (role) => {
        return get().roles.includes(role)
      },

      hasAnyRole: (rolesToCheck) => {
        const current = get().roles
        return rolesToCheck.some((r) => current.includes(r))
      },
    }),
    {
      name: STORAGE_KEYS.AUTH_TOKEN,
      storage: createJSONStorage(() => localStorage),
    },
  ),
)
