import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import StudentDashboard from '../student/StudentDashboard'
import UserDashboard from '../user/UserDashboard'
import { ApiError } from '../../services/api'
import { renderPage, seedSession } from '../../test/utils'

vi.mock('../../services/dashboardService', () => ({
  getStudentDashboard: vi.fn(),
  getUserDashboard: vi.fn(),
}))
import { getStudentDashboard, getUserDashboard } from '../../services/dashboardService'

const full = {
  dsa: { solved: 12, total: 42 },
  interview: { completed: 11, total: 33 },
  learning: { completed: 5, total: 28 },
  resumeCompletion: 75,
  placement: { tracked: 3, byStatus: { Saved: 1, Applied: 1, Interview: 1, Selected: 0, Rejected: 0 } },
  readiness: 48,
  weeklyActivity: [
    { date: '2026-11-24', day: 'Tue', count: 2 },
    { date: '2026-11-25', day: 'Wed', count: 0 },
  ],
  recentActivity: [{ _id: 'act1', activityType: 'dsa_solved', meta: { title: 'Two Sum' }, timestamp: '2026-11-29T10:00:00Z' }],
  nextSteps: [{ label: 'Build your resume', link: '/student/resume' }],
  recentUpdates: [
    { applicationId: 'a1', job: { _id: 'j1', company: 'Northwind Labs', title: 'SDE Intern' }, status: 'Interview', at: '2026-11-29T10:00:00Z', round: 1, roundName: 'Technical interview', message: 'Panel on Friday (sample)' },
  ],
}

beforeEach(() => vi.clearAllMocks())

describe('Student dashboard', () => {
  it('renders stats, readiness, activity and next steps from the API', async () => {
    getStudentDashboard.mockResolvedValue(full)
    seedSession('student')
    renderPage(<StudentDashboard />, { path: '/student/dashboard' })
    expect(await screen.findByRole('heading', { name: 'Welcome back, Asha' })).toBeInTheDocument()
    expect(screen.getByText('12 / 42')).toBeInTheDocument()
    expect(screen.getByText('33%')).toBeInTheDocument() // interview 11/33
    expect(screen.getByText('75%')).toBeInTheDocument()
    expect(screen.getByText('48%')).toBeInTheDocument()
    expect(screen.getByText('5 / 28')).toBeInTheDocument()
    expect(screen.getByText('Solved a DSA question: Two Sum')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Build your resume' })).toHaveAttribute('href', '/student/resume')
    expect(screen.getByRole('region', { name: 'Weekly learning activity' })).toBeInTheDocument()
    const updates = screen.getByRole('region', { name: 'Application updates' })
    expect(within(updates).getByRole('link', { name: /Northwind Labs/ })).toHaveAttribute('href', '/student/jobs/j1')
    expect(updates).toHaveTextContent('SDE Intern · Technical interview')
    expect(updates).toHaveTextContent('Panel on Friday (sample)')
  })

  it('shows empty states for a brand-new student', async () => {
    getStudentDashboard.mockResolvedValue({
      ...full,
      dsa: { solved: 0, total: 42 },
      resumeCompletion: 0,
      readiness: 0,
      weeklyActivity: [{ date: '2026-11-30', day: 'Sun', count: 0 }],
      recentActivity: [],
      nextSteps: [],
      recentUpdates: [],
    })
    seedSession('student')
    renderPage(<StudentDashboard />, { path: '/student/dashboard' })
    expect(await screen.findByText('No activity yet')).toBeInTheDocument()
    expect(screen.getByText('No recruiter updates yet')).toBeInTheDocument()
    expect(screen.getByText(/no activity this week yet/i)).toBeInTheDocument()
    expect(screen.getByText("You're all caught up")).toBeInTheDocument()
    expect(screen.getByText('No resume saved yet')).toBeInTheDocument()
  })

  it('shows an error state with retry', async () => {
    getStudentDashboard.mockRejectedValueOnce(new ApiError('Server unavailable', { status: 500 })).mockResolvedValueOnce(full)
    seedSession('student')
    const user = userEvent.setup()
    renderPage(<StudentDashboard />, { path: '/student/dashboard' })
    expect(await screen.findByText('Server unavailable')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByText('12 / 42')).toBeInTheDocument()
  })
})

describe('Student dashboard v2 cards', () => {
  it('shows upcoming deadlines and practice performance', async () => {
    getStudentDashboard.mockResolvedValue({
      ...full,
      practice: { attempts: 3, avgPercent: 64 },
      upcomingDeadlines: [
        { _id: 'j1', company: 'Northwind Labs', title: 'SDE Intern', location: 'Pune', ctc: '₹6 LPA', deadline: new Date(Date.now() + 86400000 * 1.5).toISOString(), status: 'open', application: { _id: 'a1', applicationStatus: 'Applied' } },
      ],
    })
    seedSession('student')
    renderPage(<StudentDashboard />, { path: '/student/dashboard' })
    const deadlines = await screen.findByRole('region', { name: 'Upcoming deadlines' })
    expect(within(deadlines).getByRole('link', { name: /SDE Intern/ })).toHaveAttribute('href', '/student/jobs/j1')
    expect(within(deadlines).getByText('Closes in 2 days')).toBeInTheDocument()
    expect(within(deadlines).getByRole('link', { name: /SDE Intern/ })).toHaveTextContent('Applied')
    const practice = screen.getByRole('region', { name: 'Practice performance' })
    expect(within(practice).getByText('3')).toBeInTheDocument()
    expect(within(practice).getByRole('progressbar', { name: 'Average practice score' })).toBeInTheDocument()
  })

  it('shows empty states for deadlines and practice', async () => {
    getStudentDashboard.mockResolvedValue({ ...full, practice: { attempts: 0, avgPercent: 0 }, upcomingDeadlines: [] })
    seedSession('student')
    renderPage(<StudentDashboard />, { path: '/student/dashboard' })
    expect(await screen.findByText('No deadlines coming up')).toBeInTheDocument()
    expect(screen.getByText('No practice tests yet')).toBeInTheDocument()
  })
})

describe('General user dashboard', () => {
  it('lists the latest opportunities linking to the user job pages', async () => {
    getUserDashboard.mockResolvedValue({
      featuredResources: [],
      recommendedPaths: [],
      savedCount: 0,
      recentBookmarks: [{ _id: 'b9', resourceType: 'job', resourceId: 'j7', title: 'Orbitron Systems', subtitle: 'Graduate Engineer', createdAt: '2026-11-29T00:00:00Z' }],
      learning: { completed: 0, total: 0 },
      latestJobs: [{ _id: 'j7', company: 'Orbitron Systems', title: 'Graduate Engineer', type: 'Full-time', location: 'Pune', workMode: 'On-site', deadline: new Date(Date.now() + 86400000 * 9).toISOString(), status: 'open', isSample: true }],
    })
    seedSession('user')
    renderPage(<UserDashboard />, { path: '/user/dashboard' })
    const latest = await screen.findByRole('region', { name: 'Latest opportunities' })
    expect(within(latest).getByRole('link', { name: 'Graduate Engineer' })).toHaveAttribute('href', '/user/jobs/j7')
    expect(screen.getByRole('link', { name: 'Orbitron Systems' })).toHaveAttribute('href', '/user/jobs/j7')
  })

  it('renders API data plus recently viewed items from localStorage', async () => {
    localStorage.setItem('user.recentlyViewed', JSON.stringify([{ key: 'learning:java', type: 'learning', title: 'Java learning path', link: '/user/learning/java', viewedAt: '2026-11-29T00:00:00Z' }]))
    getUserDashboard.mockResolvedValue({
      featuredResources: [{ _id: 'p1', companyName: 'Acme Corp', role: 'SDE', category: 'company', isSample: true }],
      recommendedPaths: [{ _id: 'l1', language: 'Python', slug: 'python', totalTopics: 4, completedTopics: 1 }],
      savedCount: 2,
      recentBookmarks: [{ _id: 'b1', resourceType: 'learning', title: 'Variables', subtitle: 'Python', createdAt: '2026-11-29T00:00:00Z' }],
      learning: { completed: 1, total: 28 },
    })
    seedSession('user')
    renderPage(<UserDashboard />, { path: '/user/dashboard' })
    expect(await screen.findByText('Acme Corp')).toBeInTheDocument()
    expect(screen.getByText('Sample data')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /python/i })).toHaveAttribute('href', '/user/learning/python')
    expect(screen.getByRole('link', { name: 'Java learning path' })).toHaveAttribute('href', '/user/learning/java')
    expect(screen.getByText('Variables')).toBeInTheDocument()
  })

  it('shows empty states when nothing has been saved or viewed', async () => {
    getUserDashboard.mockResolvedValue({ featuredResources: [], recommendedPaths: [], savedCount: 0, recentBookmarks: [], learning: { completed: 0, total: 0 } })
    seedSession('user')
    renderPage(<UserDashboard />, { path: '/user/dashboard' })
    expect(await screen.findByText('Nothing viewed yet')).toBeInTheDocument()
    expect(screen.getByText('No saved resources')).toBeInTheDocument()
  })
})
