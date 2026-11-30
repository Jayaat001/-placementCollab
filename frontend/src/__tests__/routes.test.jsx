import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { AppRoutes } from '../App'
import { renderWithProviders, seedSession, USERS } from '../test/utils'

vi.mock('../services/dashboardService', () => ({
  getStudentDashboard: vi.fn(),
  getUserDashboard: vi.fn(),
}))
vi.mock('../services/adminService', async (orig) => ({
  ...(await orig()),
  getOverview: vi.fn(),
}))
vi.mock('../services/authService', () => ({
  login: vi.fn(),
  register: vi.fn(),
  getMe: vi.fn(),
  forgotPassword: vi.fn(),
}))
vi.mock('../services/dsaService', () => ({
  getTopics: vi.fn(),
  getQuestions: vi.fn(),
  updateProgress: vi.fn(),
  getSummary: vi.fn(),
}))

import { getStudentDashboard, getUserDashboard } from '../services/dashboardService'
import { getOverview } from '../services/adminService'
import { login } from '../services/authService'
import { getTopics } from '../services/dsaService'

const studentDash = {
  dsa: { solved: 4, total: 42 },
  interview: { completed: 3, total: 33 },
  learning: { completed: 2, total: 28 },
  resumeCompletion: 50,
  placement: { tracked: 1, byStatus: { Saved: 1, Applied: 0, Interview: 0, Selected: 0, Rejected: 0 } },
  readiness: 22,
  weeklyActivity: [],
  recentActivity: [],
  nextSteps: [],
}

// Warm the lazily-loaded page chunks so first renders don't race the import under parallel load.
beforeAll(async () => {
  await Promise.all([
    import('../pages/student/StudentDashboard'),
    import('../pages/user/UserDashboard'),
    import('../pages/admin/Overview'),
    import('../pages/student/DSA'),
  ])
}, 30000)

beforeEach(() => {
  vi.clearAllMocks()
  getStudentDashboard.mockResolvedValue(studentDash)
  getUserDashboard.mockResolvedValue({ featuredResources: [], recommendedPaths: [], savedCount: 0, recentBookmarks: [], learning: { completed: 0, total: 0 } })
  getOverview.mockResolvedValue({ totalUsers: 10, totalStudents: 6, totalGeneralUsers: 3, totalAdmins: 1, activeUsers: 9, dsaQuestions: 42, interviewQuestions: 33, resumes: 4, placementResources: 16, learningTopics: 28 })
  getTopics.mockResolvedValue([{ _id: 't1', topicName: 'Arrays', slug: 'arrays', description: 'Intro', order: 1, totalQuestions: 3, solvedCount: 1 }])
})

const location = () => screen.getByTestId('location')

describe('role routing', () => {
  it('sends unauthenticated visitors to /login', async () => {
    renderWithProviders(<AppRoutes />, { route: '/student/dashboard' })
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
    expect(location()).toHaveTextContent('/login')
  })

  it.each([
    ['student', '/student/dashboard', /welcome back, asha/i],
    ['user', '/user/dashboard', /welcome, uma/i],
    ['admin', '/admin/dashboard', /platform overview/i],
  ])('lets a %s open their own dashboard', async (role, route, heading) => {
    seedSession(role)
    renderWithProviders(<AppRoutes />, { route })
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
    expect(location()).toHaveTextContent(route)
  })

  it.each([
    ['student', '/admin/users', '/student/dashboard'],
    ['student', '/user/saved', '/student/dashboard'],
    ['user', '/student/dsa', '/user/dashboard'],
    ['user', '/admin/analytics', '/user/dashboard'],
    ['admin', '/student/resume', '/admin/dashboard'],
    ['admin', '/user/resources', '/admin/dashboard'],
  ])('redirects a %s visiting %s to %s', async (role, route, expected) => {
    seedSession(role)
    renderWithProviders(<AppRoutes />, { route })
    await waitFor(() => expect(location()).toHaveTextContent(expected))
  })

  it('maps /admin/overview and role roots to the dashboard', async () => {
    seedSession('admin')
    renderWithProviders(<AppRoutes />, { route: '/admin/overview' })
    await waitFor(() => expect(location()).toHaveTextContent('/admin/dashboard'))
  })

  it('redirects a logged-in user away from /login', async () => {
    seedSession('user')
    renderWithProviders(<AppRoutes />, { route: '/login' })
    await waitFor(() => expect(location()).toHaveTextContent('/user/dashboard'))
  })

  it('returns to the originally requested page after login', async () => {
    login.mockResolvedValue({ token: 'jwt', user: USERS.student })
    const user = userEvent.setup()
    renderWithProviders(<AppRoutes />, { route: '/student/dsa' })
    await screen.findByRole('heading', { name: /welcome back/i })
    await user.type(screen.getByLabelText(/email/i), 'student@demo.dev')
    await user.type(screen.getByLabelText(/^password/i), 'Demo@123')
    await user.click(screen.getByRole('button', { name: /log in/i }))
    await waitFor(() => expect(location()).toHaveTextContent('/student/dsa'))
    expect(await screen.findByRole('heading', { name: /data structures/i })).toBeInTheDocument()
  })

  it('shows the NotFound page for unknown public routes', async () => {
    renderWithProviders(<AppRoutes />, { route: '/does-not-exist' })
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /go to home/i })).toHaveAttribute('href', '/')
  })

  it('shows NotFound inside the app shell for unknown role routes', async () => {
    seedSession('student')
    renderWithProviders(<AppRoutes />, { route: '/student/nope' })
    expect(await screen.findByRole('heading', { name: /page not found/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to dashboard/i })).toHaveAttribute('href', '/student/dashboard')
  })
})
