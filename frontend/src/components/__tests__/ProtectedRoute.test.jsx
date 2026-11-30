import { screen } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import ProtectedRoute from '../ProtectedRoute'
import { renderWithProviders, seedSession } from '../../test/utils'

const tree = (
  <Routes>
    <Route path="/login" element={<p>login page</p>} />
    <Route path="/student/dashboard" element={<p>student dashboard</p>} />
    <Route path="/user/dashboard" element={<p>user dashboard</p>} />
    <Route element={<ProtectedRoute />}>
      <Route path="/profile" element={<p>profile page</p>} />
    </Route>
    <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
      <Route path="/admin/users" element={<p>admin page</p>} />
    </Route>
  </Routes>
)

describe('ProtectedRoute', () => {
  it('redirects unauthenticated visitors to /login', () => {
    renderWithProviders(tree, { route: '/profile' })
    expect(screen.getByText('login page')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  it('renders the page for a logged-in user', () => {
    seedSession('student')
    renderWithProviders(tree, { route: '/profile' })
    expect(screen.getByText('profile page')).toBeInTheDocument()
  })

  it('redirects a student away from admin routes to their own dashboard', () => {
    seedSession('student')
    renderWithProviders(tree, { route: '/admin/users' })
    expect(screen.getByText('student dashboard')).toBeInTheDocument()
  })

  it('redirects a general user away from admin routes to their own dashboard', () => {
    seedSession('user')
    renderWithProviders(tree, { route: '/admin/users' })
    expect(screen.getByText('user dashboard')).toBeInTheDocument()
  })

  it('lets an admin into admin routes', () => {
    seedSession('admin')
    renderWithProviders(tree, { route: '/admin/users' })
    expect(screen.getByText('admin page')).toBeInTheDocument()
  })

  it('treats a token without a stored user as logged out', () => {
    localStorage.setItem('token', 'orphan')
    renderWithProviders(tree, { route: '/profile' })
    expect(screen.getByText('login page')).toBeInTheDocument()
  })
})
