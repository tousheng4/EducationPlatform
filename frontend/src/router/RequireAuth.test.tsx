import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ROLES } from '../constants'
import { RequireAuth } from './RequireAuth'

const mockUseAuthStore = vi.fn()

vi.mock('../store/authStore', () => ({
  useAuthStore: (selector: (s: unknown) => unknown) => mockUseAuthStore(selector),
}))

describe('RequireAuth', () => {
  beforeEach(() => {
    mockUseAuthStore.mockReset()
  })

  it('redirects to login when token is missing', () => {
    mockUseAuthStore.mockImplementation((sel: (s: { token: null; roles: never[] }) => unknown) =>
      sel({ token: null, roles: [] }),
    )

    render(
      <MemoryRouter initialEntries={['/protected']}>
        <Routes>
          <Route
            path="/protected"
            element={
              <RequireAuth allowedRoles={[ROLES.STUDENT]}>
                <div>Secret</div>
              </RequireAuth>
            }
          />
          <Route path="/login" element={<div data-testid="login">Login</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('login')).toBeInTheDocument()
  })

  it('redirects to 403 when role not allowed', () => {
    mockUseAuthStore.mockImplementation((sel: (s: { token: string; roles: string[] }) => unknown) =>
      sel({ token: 't', roles: [ROLES.STUDENT] }),
    )

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <RequireAuth allowedRoles={[ROLES.SYS_ADMIN]}>
                <div>Admin</div>
              </RequireAuth>
            }
          />
          <Route path="/403" element={<div data-testid="403">Forbidden</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('403')).toBeInTheDocument()
  })

  it('renders children when token and role match', () => {
    mockUseAuthStore.mockImplementation((sel: (s: { token: string; roles: string[] }) => unknown) =>
      sel({ token: 't', roles: [ROLES.TEACHER] }),
    )

    render(
      <MemoryRouter initialEntries={['/t']}>
        <Routes>
          <Route
            path="/t"
            element={
              <RequireAuth allowedRoles={[ROLES.TEACHER, ROLES.COURSE_ADMIN]}>
                <div>Teacher area</div>
              </RequireAuth>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Teacher area')).toBeInTheDocument()
  })
})
