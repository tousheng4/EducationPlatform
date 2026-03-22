/**
 * Route guard: unauthenticated users go to /login; missing role -> /403.
 */

import React from 'react'
import { Navigate } from 'react-router-dom'
import { ROLES } from '../constants'
import { useAuthStore } from '../store/authStore'
import type { RoleType } from '../constants'

export function RequireAuth({
  children,
  allowedRoles,
}: {
  children: React.ReactNode
  allowedRoles?: RoleType[]
}) {
  const { token, roles } = useAuthStore()

  if (!token) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const hasRole = allowedRoles.some((r) => roles.includes(r))
    if (!hasRole) {
      return <Navigate to="/403" replace />
    }
  }

  return <>{children}</>
}

/** Role sets used by routes — exported for tests and documentation. */
export const STUDENT_ROLES: RoleType[] = [ROLES.STUDENT]
export const TEACHER_ROLES: RoleType[] = [ROLES.TEACHER, ROLES.COURSE_ADMIN]
export const ADMIN_ROLES: RoleType[] = [ROLES.COURSE_ADMIN, ROLES.SYS_ADMIN]
