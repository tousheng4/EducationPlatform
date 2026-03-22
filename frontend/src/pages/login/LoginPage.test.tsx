import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LoginPage from './LoginPage'
import { ROLES } from '../../constants'

const navigateMock = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => navigateMock,
  }
})

const loginMock = vi.fn()
vi.mock('../../api/auth', () => ({
  authApi: {
    login: (body: unknown) => loginMock(body),
  },
}))

const setAuthMock = vi.fn()
vi.mock('../../store/authStore', () => ({
  useAuthStore: (selector: (s: { setAuth: typeof setAuthMock }) => unknown) =>
    selector({ setAuth: setAuthMock }),
}))

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders login title and form fields', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )
    expect(screen.getByPlaceholderText('请输入用户名')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('请输入密码')).toBeInTheDocument()
  })

  it('submits credentials and navigates for teacher role', async () => {
    loginMock.mockResolvedValue({
      data: {
        data: {
          token: 'jwt',
          user: {
            id: 1,
            username: 't1',
            realName: 'Teacher',
            roles: [ROLES.TEACHER],
          },
        },
      },
    })

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByPlaceholderText('请输入用户名'), { target: { value: 't1' } })
    fireEvent.change(screen.getByPlaceholderText('请输入密码'), { target: { value: 'secret' } })
    fireEvent.click(screen.getByRole('button', { name: '登录' }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalled()
      expect(setAuthMock).toHaveBeenCalled()
      expect(navigateMock).toHaveBeenCalledWith('/teacher', { replace: true })
    })
  })
})
