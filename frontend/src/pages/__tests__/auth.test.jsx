import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import Login from '../public/Login'
import Register from '../public/Register'
import ForgotPassword from '../public/ForgotPassword'
import { ApiError } from '../../services/api'
import { renderWithProviders, USERS } from '../../test/utils'

vi.mock('../../services/authService', () => ({
  login: vi.fn(),
  register: vi.fn(),
  getMe: vi.fn(),
  forgotPassword: vi.fn(),
}))
import { forgotPassword, login, register } from '../../services/authService'

const renderAt = (route, element) =>
  renderWithProviders(
    <Routes>
      <Route path={route} element={element} />
      <Route path="*" element={<p>landed</p>} />
    </Routes>,
    { route }
  )

beforeEach(() => vi.clearAllMocks())

describe('Login', () => {
  it('shows inline validation errors and does not call the API', async () => {
    const user = userEvent.setup()
    renderAt('/login', <Login />)
    await user.click(screen.getByRole('button', { name: /log in/i }))
    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('aria-invalid', 'true')
    await user.type(screen.getByLabelText(/email/i), 'not-an-email')
    await user.click(screen.getByRole('button', { name: /log in/i }))
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()
  })

  it.each([
    ['student', '/student/dashboard'],
    ['user', '/user/dashboard'],
    ['admin', '/admin/dashboard'],
  ])('logs a %s in and redirects to %s', async (role, path) => {
    login.mockResolvedValue({ token: 'jwt-token', user: USERS[role] })
    const user = userEvent.setup()
    renderAt('/login', <Login />)
    await user.type(screen.getByLabelText(/email/i), USERS[role].email)
    await user.type(screen.getByLabelText(/^password/i), 'Demo@123')
    await user.click(screen.getByRole('button', { name: /log in/i }))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(path))
    expect(login).toHaveBeenCalledWith({ email: USERS[role].email, password: 'Demo@123' })
    expect(localStorage.getItem('token')).toBe('jwt-token')
    expect(JSON.parse(localStorage.getItem('user')).role).toBe(role)
  })

  it('fills demo credentials and shows API errors', async () => {
    login.mockRejectedValue(new ApiError('Invalid email or password', { status: 401 }))
    const user = userEvent.setup()
    renderAt('/login', <Login />)
    await user.click(screen.getByRole('button', { name: /use admin/i }))
    expect(screen.getByLabelText(/email/i)).toHaveValue('admin@demo.dev')
    await user.click(screen.getByRole('button', { name: /log in/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })
})

describe('Register', () => {
  it('validates name, email, password length and confirmation', async () => {
    const user = userEvent.setup()
    renderAt('/register', <Register />)
    await user.click(screen.getByRole('button', { name: /create account/i }))
    expect(screen.getByText('Name is required')).toBeInTheDocument()
    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    await user.type(screen.getByLabelText(/full name/i), 'Asha')
    await user.type(screen.getByLabelText(/^email/i), 'asha@x.dev')
    await user.type(screen.getByLabelText(/^password/i), '123')
    await user.type(screen.getByLabelText(/confirm password/i), '124')
    await user.click(screen.getByRole('button', { name: /create account/i }))
    expect(screen.getByText('Password must be at least 6 characters')).toBeInTheDocument()
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
  })

  it('registers a general user and redirects to their dashboard', async () => {
    register.mockResolvedValue({ token: 't', user: USERS.user })
    const user = userEvent.setup()
    renderAt('/register', <Register />)
    await user.type(screen.getByLabelText(/full name/i), 'Uma User')
    await user.type(screen.getByLabelText(/^email/i), 'user@demo.dev')
    await user.type(screen.getByLabelText(/^password/i), 'secret1')
    await user.type(screen.getByLabelText(/confirm password/i), 'secret1')
    await user.click(screen.getByRole('radio', { name: /general user/i }))
    await user.click(screen.getByRole('button', { name: /create account/i }))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/user/dashboard'))
    expect(register).toHaveBeenCalledWith({ name: 'Uma User', email: 'user@demo.dev', password: 'secret1', role: 'user' })
  })

  it('shows a duplicate email error from the API', async () => {
    register.mockRejectedValue(new ApiError('Email already registered', { status: 409 }))
    const user = userEvent.setup()
    renderAt('/register', <Register />)
    await user.type(screen.getByLabelText(/full name/i), 'Asha')
    await user.type(screen.getByLabelText(/^email/i), 'student@demo.dev')
    await user.type(screen.getByLabelText(/^password/i), 'secret1')
    await user.type(screen.getByLabelText(/confirm password/i), 'secret1')
    await user.click(screen.getByRole('button', { name: /create account/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered')
    expect(screen.getByLabelText(/^email/i)).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('ForgotPassword', () => {
  it('shows the demo confirmation message from the server', async () => {
    forgotPassword.mockResolvedValue('If an account exists, reset instructions would be sent. (Demo — no email is sent.)')
    const user = userEvent.setup()
    renderAt('/forgot-password', <ForgotPassword />)
    await user.type(screen.getByLabelText(/email/i), 'a@b.dev')
    await user.click(screen.getByRole('button', { name: /request reset/i }))
    expect(await screen.findByRole('status')).toHaveTextContent(/no email is sent/i)
    expect(forgotPassword).toHaveBeenCalledWith('a@b.dev')
  })
})
