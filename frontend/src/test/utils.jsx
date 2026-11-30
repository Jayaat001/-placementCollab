import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import { AppToaster } from '../components/Toast'

export const USERS = {
  student: { _id: 's1', name: 'Asha Student', email: 'student@demo.dev', role: 'student', isActive: true, avatar: '' },
  user: { _id: 'u1', name: 'Uma User', email: 'user@demo.dev', role: 'user', isActive: true, avatar: '' },
  admin: { _id: 'a1', name: 'Root Admin', email: 'admin@demo.dev', role: 'admin', isActive: true, avatar: '' },
}

// Seed a logged-in session the same way AuthContext reads it (localStorage `user` + `token`).
export const seedSession = (user, token = 'test-token') => {
  const u = typeof user === 'string' ? USERS[user] : user
  localStorage.setItem('user', JSON.stringify(u))
  localStorage.setItem('token', token)
  return u
}

/** Renders the current pathname so tests can assert redirects. */
export function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location">{location.pathname}</div>
}

export const renderWithProviders = (ui, { route = '/' } = {}) =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider refreshOnMount={false}>
        {ui}
        <LocationDisplay />
        <AppToaster />
      </AuthProvider>
    </MemoryRouter>
  )

/** Render a single page element at `path`, visiting `route`. */
export const renderPage = (element, { path = '/', route = path } = {}) =>
  renderWithProviders(
    <Routes>
      <Route path={path} element={element} />
      <Route path="*" element={<p>other page</p>} />
    </Routes>,
    { route }
  )
