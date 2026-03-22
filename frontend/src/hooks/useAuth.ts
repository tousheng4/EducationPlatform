/**
 * Authentication hook — provides current user info and role checks.
 */

import { useCallback } from 'react';
import { useAuthStore } from '../store/authStore';
import type { RoleType } from '../constants';

export function useAuth() {
  const { token, userInfo, roles, setAuth, clearAuth } = useAuthStore();

  const isAuthenticated = !!token;

  const hasRole = useCallback(
    (role: RoleType): boolean => roles.includes(role),
    [roles],
  );

  const hasAnyRole = useCallback(
    (...checkRoles: RoleType[]): boolean =>
      checkRoles.some((r) => roles.includes(r)),
    [roles],
  );

  return {
    token,
    userInfo,
    roles,
    isAuthenticated,
    hasRole,
    hasAnyRole,
    setAuth,
    clearAuth,
  };
}
