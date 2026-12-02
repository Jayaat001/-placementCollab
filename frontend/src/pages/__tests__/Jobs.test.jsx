import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import JobBoard from '../shared/JobBoard'
import JobDetail from '../shared/JobDetail'
import { ApiError } from '../../services/api'
import { renderPage, seedSession } from '../../test/utils'

// Board/drawer renders are heavy under a full parallel run
vi.setConfig({ testTimeout: 20000 })

vi.mock('../../services/jobService', () => ({
  getJobs: vi.fn(),
  getJobFilters: vi.fn(),
  getJob: vi.fn(),
}))
vi.mock('../../services/placementService', () => ({
  createApplication: vi.fn(),
  applyApplication: vi.fn(),
  withdrawApplication: vi.fn(),
  deleteApplication: vi.fn(),
  getApplications: vi.fn(() => Promise.resolve([])),
  APPLICATIONS_CHANGED: 'careerpath:applications-changed',
}))
vi.mock('../../services/bookmarkService', () => ({
  toggleBookmark: vi.fn(),
}))
import { getJob, getJobFilters, getJobs } from '../../services/jobService'
import { applyApplication, createApplication, getApplications, withdrawApplication } from '../../services/placementService'
import { toggleBookmark } from '../../services/bookmarkService'

const days = (n) => new Date(Date.now() + n * 86400000).toISOString()

const northwind = {
  _id: 'j1',
  company: 'Northwind Labs',
  title: 'Software Engineer Intern',
  type: 'Internship',
  location: 'Bengaluru',
  workMode: 'Hybrid',
  ctc: '₹40,000/month',
  ctcLpa: 4.8,
  openings: 6,
  eligibility: { branches: ['CSE', 'IT'], minCgpa: 7, batches: [2026, 2027] },
  skills: ['JavaScript', 'React', 'SQL', 'Git', 'REST APIs'],
  description: 'Build internal tools with the platform team.',
  responsibilities: ['Ship features end to end', 'Write tests'],
  rounds: ['Online assessment', 'Technical interview', 'HR interview'],
  deadline: days(2),
  driveDate: days(10),
  status: 'open',
  isSample: true,
  applicantCount: 12,
  application: null,
  bookmarked: false,
}
const bluepeak = {
  ...northwind,
  _id: 'j2',
  company: 'Bluepeak Analytics',
  title: 'Graduate Data Analyst',
  type: 'Full-time',
  ctc: '₹6.5 LPA',
  deadline: days(20),
  applicantCount: 3,
  application: { _id: 'a9', applicationStatus: 'Interview' },
}

beforeEach(() => {
  vi.clearAllMocks()
  getJobFilters.mockResolvedValue({ types: ['Full-time', 'Internship'], workModes: ['Hybrid', 'Remote'], locations: ['Bengaluru', 'Pune'] })
  getJobs.mockResolvedValue({ items: [northwind, bluepeak], meta: { total: 2, page: 1, limit: 12 } })
  toggleBookmark.mockResolvedValue({ bookmarked: true, bookmark: { _id: 'b1' } })
})

describe('Job board', () => {
  it('lists jobs with key facts, deadline pills and application status', async () => {
    seedSession('student')
    renderPage(<JobBoard />, { path: '/student/jobs' })
    const card = await screen.findByRole('article', { name: 'Software Engineer Intern at Northwind Labs' })
    expect(within(card).getByRole('link', { name: 'Software Engineer Intern' })).toHaveAttribute('href', '/student/jobs/j1')
    expect(within(card).getByText('Closes in 2 days')).toBeInTheDocument()
    expect(within(card).getByText('Sample')).toBeInTheDocument()
    expect(within(card).getByText('12')).toBeInTheDocument()
    expect(within(card).getByText('+1')).toBeInTheDocument() // 5 skills, 4 shown
    const other = screen.getByRole('article', { name: 'Graduate Data Analyst at Bluepeak Analytics' })
    expect(within(other).getByText('Tracked · Interview')).toBeInTheDocument()
    // one-line next-step hint for students
    expect(within(card).getByText('Apply soon — closes in 2 days')).toBeInTheDocument()
    expect(screen.getByText('2', { selector: 'span.font-semibold' })).toBeInTheDocument()
    expect(getJobs).toHaveBeenCalledWith(expect.objectContaining({ status: 'open', sort: 'deadline', page: 1 }))
  })

  it('filters by type, status and search, and sorts', async () => {
    seedSession('student')
    const user = userEvent.setup()
    renderPage(<JobBoard />, { path: '/student/jobs' })
    await screen.findByText('Northwind Labs')
    await waitFor(() => expect(screen.getByRole('option', { name: 'Pune' })).toBeInTheDocument())
    await user.selectOptions(screen.getByLabelText('Job type'), 'Internship')
    await waitFor(() => expect(getJobs).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'Internship', page: 1 })))
    await user.selectOptions(screen.getByLabelText('Location'), 'Pune')
    await waitFor(() => expect(getJobs).toHaveBeenLastCalledWith(expect.objectContaining({ location: 'Pune' })))
    await user.click(screen.getByRole('tab', { name: 'Closed' }))
    await waitFor(() => expect(getJobs).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'closed' })))
    await user.selectOptions(screen.getByLabelText('Sort by'), 'ctc')
    await waitFor(() => expect(getJobs).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'ctc' })))
    await user.type(screen.getByLabelText('Search jobs'), 'react')
    await waitFor(() => expect(getJobs).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'react', type: 'Internship', status: 'closed' })))
  })

  it('toggles a bookmark on a job card', async () => {
    seedSession('user')
    const user = userEvent.setup()
    renderPage(<JobBoard />, { path: '/user/jobs' })
    await user.click(await screen.findByRole('button', { name: 'Bookmark: Software Engineer Intern at Northwind Labs' }))
    expect(toggleBookmark).toHaveBeenCalledWith('job', 'j1')
    expect(await screen.findByRole('button', { name: 'Remove bookmark: Software Engineer Intern at Northwind Labs' })).toHaveAttribute('aria-pressed', 'true')
    // general users see the student-only tracking note and user links
    expect(screen.getByText(/application tracking is available on student accounts/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Software Engineer Intern' })).toHaveAttribute('href', '/user/jobs/j1')
  })

  it('shows an empty state with a clear-filters action', async () => {
    getJobs.mockResolvedValue({ items: [], meta: { total: 0, page: 1, limit: 12 } })
    seedSession('student')
    renderPage(<JobBoard />, { path: '/student/jobs', route: '/student/jobs?q=zzz' })
    expect(await screen.findByText('No opportunities match your filters')).toBeInTheDocument()
    expect(getJobs).toHaveBeenCalledWith(expect.objectContaining({ q: 'zzz' }))
  })

  it('shows an error state with retry', async () => {
    getJobs.mockRejectedValueOnce(new ApiError('Server unavailable', { status: 500 }))
    seedSession('student')
    const user = userEvent.setup()
    renderPage(<JobBoard />, { path: '/student/jobs' })
    expect(await screen.findByText('Server unavailable')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByText('Northwind Labs')).toBeInTheDocument()
  })
})

describe('Job detail', () => {
  it('renders sections, eligibility, rounds and key facts', async () => {
    getJob.mockResolvedValue({ ...northwind, similar: [bluepeak] })
    seedSession('student')
    renderPage(<JobDetail />, { path: '/student/jobs/:id', route: '/student/jobs/j1' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Software Engineer Intern' })).toBeInTheDocument()
    expect(getJob).toHaveBeenCalledWith('j1')
    expect(screen.getByText('Build internal tools with the platform team.')).toBeInTheDocument()
    expect(screen.getByText('7.0')).toBeInTheDocument()
    expect(screen.getByText('2026, 2027')).toBeInTheDocument()
    const rounds = screen.getByRole('list', { name: 'Selection rounds' })
    expect(within(rounds).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      expect.stringContaining('Online assessment'),
      expect.stringContaining('Technical interview'),
      expect.stringContaining('HR interview'),
    ])
    expect(screen.getByText(/nothing is sent to a real employer/i)).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Graduate Data Analyst at Bluepeak Analytics' })).toBeInTheDocument()
  })

  it('saves the job to the tracker and shows apply-soon next steps', async () => {
    getJob.mockResolvedValue({ ...northwind, similar: [] })
    createApplication.mockResolvedValue({ _id: 'a1', applicationStatus: 'Saved', currentRound: null, job: northwind, timeline: [{ status: 'Saved', at: new Date().toISOString(), by: 'student' }] })
    seedSession('student')
    const user = userEvent.setup()
    renderPage(<JobDetail />, { path: '/student/jobs/:id', route: '/student/jobs/j1' })
    await user.click(await screen.findByRole('button', { name: 'Save' }))
    expect(createApplication).toHaveBeenCalledWith({ jobId: 'j1', action: 'save' })
    expect(await screen.findByText('Your application · Saved')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Next steps' })).toHaveTextContent('Apply before it closes — closes in 2 days')
    // Saved → "Apply now" uses the PATCH action on the existing row
    applyApplication.mockResolvedValue({ _id: 'a1', applicationStatus: 'Applied', currentRound: null, job: northwind, timeline: [] })
    await user.click(screen.getAllByRole('button', { name: 'Apply now' })[0])
    expect(applyApplication).toHaveBeenCalledWith('a1')
    expect(await screen.findByText('Your application · Applied')).toBeInTheDocument()
  })

  it('applies straight away and then offers withdraw plus prep next steps', async () => {
    getJob.mockResolvedValue({ ...northwind, similar: [] })
    createApplication.mockResolvedValue({ _id: 'a1', applicationStatus: 'Applied', currentRound: null, job: northwind, timeline: [{ status: 'Applied', at: new Date().toISOString(), by: 'student' }] })
    seedSession('student')
    const user = userEvent.setup()
    renderPage(<JobDetail />, { path: '/student/jobs/:id', route: '/student/jobs/j1' })
    await screen.findByRole('heading', { level: 1, name: 'Software Engineer Intern' })
    await user.click(screen.getAllByRole('button', { name: 'Apply now' })[0])
    expect(createApplication).toHaveBeenCalledWith({ jobId: 'j1', action: 'apply' })
    expect(await screen.findByText('Your application · Applied')).toBeInTheDocument()
    const steps = screen.getByRole('region', { name: 'Next steps' })
    expect(steps).toHaveTextContent('Application submitted — awaiting shortlist')
    expect(within(steps).getByRole('link', { name: /practice test/i })).toHaveAttribute('href', '/student/practice')
    expect(screen.getByRole('button', { name: 'Withdraw' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /view in tracker/i })).toHaveAttribute('href', '/student/applications')
  })

  it('handles a duplicate (409) by refreshing the job', async () => {
    getJob.mockResolvedValueOnce({ ...northwind, similar: [] }).mockResolvedValueOnce({ ...northwind, application: { _id: 'a1', applicationStatus: 'Applied', currentRound: null }, similar: [] })
    createApplication.mockRejectedValue(new ApiError('Duplicate', { status: 409 }))
    seedSession('student')
    const user = userEvent.setup()
    renderPage(<JobDetail />, { path: '/student/jobs/:id', route: '/student/jobs/j1' })
    await screen.findByRole('heading', { level: 1, name: 'Software Engineer Intern' })
    await user.click(screen.getAllByRole('button', { name: 'Apply now' })[0])
    expect(await screen.findByText('This job is already in your applications')).toBeInTheDocument()
    expect(await screen.findByText('Your application · Applied')).toBeInTheDocument()
  })

  it('disables saving and applying once a drive has closed and explains why', async () => {
    getJob.mockResolvedValue({ ...northwind, deadline: days(-3), status: 'closed', similar: [] })
    seedSession('student')
    renderPage(<JobDetail />, { path: '/student/jobs/:id', route: '/student/jobs/j1' })
    const btn = await screen.findByRole('button', { name: 'Applications closed' })
    expect(btn).toBeDisabled()
    expect(btn).toHaveAccessibleDescription('The deadline for this drive has passed.')
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    expect(screen.getByRole('region', { name: 'Next steps' })).toHaveTextContent('Applications are closed')
    expect(screen.getAllByText('Closed').length).toBeGreaterThan(0)
  })

  it('shows selection progress, the recruiter timeline and lets the student withdraw', async () => {
    getJob.mockResolvedValue({ ...northwind, application: { _id: 'a7', applicationStatus: 'Interview', currentRound: 1 }, similar: [] })
    getApplications.mockResolvedValue([
      {
        _id: 'a7',
        job: northwind,
        applicationStatus: 'Interview',
        currentRound: 1,
        timeline: [
          { status: 'Applied', at: '2026-11-01T10:00:00Z', by: 'student' },
          { status: 'Shortlisted', at: '2026-11-02T10:00:00Z', by: 'recruiter' },
          { status: 'Interview', at: '2026-11-04T10:00:00Z', by: 'recruiter', round: 1, roundName: 'Technical interview', message: 'Panel interview on Friday (sample)' },
        ],
      },
    ])
    withdrawApplication.mockResolvedValue({ _id: 'a7', applicationStatus: 'Withdrawn', currentRound: 1, job: northwind, timeline: [] })
    seedSession('student')
    const user = userEvent.setup()
    renderPage(<JobDetail />, { path: '/student/jobs/:id', route: '/student/jobs/j1' })
    expect(await screen.findByText('Your application · Interview')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Next steps' })).toHaveTextContent('Up next: Technical interview')
    const steps = within(screen.getByRole('list', { name: 'Selection progress' })).getAllByRole('listitem')
    expect(steps.map((li) => li.textContent)).toEqual([
      expect.stringContaining('Applied'),
      expect.stringContaining('Shortlisted'),
      expect.stringContaining('Online assessment'),
      expect.stringContaining('Technical interview'),
      expect.stringContaining('HR interview'),
      expect.stringContaining('Offer'),
    ])
    expect(steps[3]).toHaveAttribute('aria-current', 'step')
    expect(await screen.findByText('Panel interview on Friday (sample)')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Withdraw' }))
    await user.click(within(screen.getByRole('dialog', { name: 'Withdraw your application?' })).getByRole('button', { name: 'Withdraw' }))
    expect(withdrawApplication).toHaveBeenCalledWith('a7')
    expect(await screen.findByText('Your application · Withdrawn')).toBeInTheDocument()
  })

  it('lets a general user bookmark but not track', async () => {
    getJob.mockResolvedValue({ ...northwind, similar: [] })
    seedSession('user')
    const user = userEvent.setup()
    renderPage(<JobDetail />, { path: '/user/jobs/:id', route: '/user/jobs/j1' })
    await screen.findByRole('heading', { level: 1, name: 'Software Engineer Intern' })
    expect(screen.queryByRole('button', { name: 'Apply now' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Next steps' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(toggleBookmark).toHaveBeenCalledWith('job', 'j1')
    expect(await screen.findByRole('button', { name: 'Saved' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows a not-found state for unknown jobs', async () => {
    getJob.mockRejectedValue(new ApiError('Job not found', { status: 404 }))
    seedSession('student')
    renderPage(<JobDetail />, { path: '/student/jobs/:id', route: '/student/jobs/nope' })
    expect(await screen.findByText("This opportunity isn't available")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /browse jobs & drives/i })).toHaveAttribute('href', '/student/jobs')
  })
})
