import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import Applications from '../student/Applications'
import { ApiError } from '../../services/api'
import { renderPage, seedSession } from '../../test/utils'

// Board/drawer renders are heavy under a full parallel run
vi.setConfig({ testTimeout: 20000 })

vi.mock('../../services/placementService', () => ({
  getApplications: vi.fn(),
  updateApplication: vi.fn(),
  deleteApplication: vi.fn(),
  applyApplication: vi.fn(),
  withdrawApplication: vi.fn(),
  APPLICATIONS_CHANGED: 'careerpath:applications-changed',
}))
import { applyApplication, deleteApplication, getApplications, updateApplication, withdrawApplication } from '../../services/placementService'

const days = (n) => new Date(Date.now() + n * 86400000).toISOString()
const rounds = ['Online assessment', 'Technical interview', 'HR interview']
const mkJob = (id, company, title, extra = {}) => ({ _id: id, company, title, deadline: days(10), status: 'open', isSample: true, rounds, ...extra })
const mkApp = (id, job, applicationStatus, extra = {}) => ({
  _id: id,
  job,
  resource: null,
  applicationStatus,
  currentRound: null,
  notes: '',
  timeline: [{ status: applicationStatus, at: '2026-11-01T10:00:00Z', by: 'student' }],
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: '2026-11-03T10:00:00Z',
  ...extra,
})

const savedOpen = mkApp('s1', mkJob('j1', 'Northwind Labs', 'SDE Intern', { deadline: days(5) }), 'Saved')
const savedClosed = mkApp('s2', mkJob('j2', 'Contoso Systems', 'Data Analyst', { deadline: days(-2), status: 'closed' }), 'Saved')
const applied = mkApp('a1', mkJob('j3', 'Bluepeak Analytics', 'Graduate Engineer'), 'Applied', {
  timeline: [
    { status: 'Saved', at: '2026-11-01T10:00:00Z', by: 'student' },
    { status: 'Applied', at: '2026-11-03T10:00:00Z', by: 'student' },
  ],
})
const shortlisted = mkApp('a2', mkJob('j4', 'Lanternstone Fintech', 'Backend Intern'), 'Shortlisted', {
  timeline: [
    { status: 'Applied', at: '2026-11-01T10:00:00Z', by: 'student' },
    { status: 'Shortlisted', at: '2026-11-04T10:00:00Z', by: 'recruiter', message: 'Shortlisted for the online assessment on 8 Dec (sample)' },
  ],
})
const interview = mkApp('a3', mkJob('j5', 'Harbor Bay Systems', 'SDE I'), 'Interview', {
  currentRound: 1,
  timeline: [
    { status: 'Applied', at: '2026-11-01T10:00:00Z', by: 'student' },
    { status: 'Shortlisted', at: '2026-11-02T10:00:00Z', by: 'recruiter' },
    { status: 'Interview', at: '2026-11-05T10:00:00Z', by: 'recruiter', round: 1, roundName: 'Technical interview', message: 'Technical round on Friday (sample)' },
  ],
})
const selected = mkApp('a4', mkJob('j6', 'Nimbusfield Cloud', 'Cloud Engineer'), 'Selected', { currentRound: 2 })
const rejected = mkApp('a5', mkJob('j7', 'Quartzline Media', 'Frontend Intern'), 'Rejected', { currentRound: 0 })
const withdrawn = mkApp('a6', mkJob('j8', 'Silverleaf Health', 'QA Engineer'), 'Withdrawn')
const legacyApp = {
  _id: 'l1',
  job: null,
  resource: { _id: 'p1', companyName: 'Acme Corp', role: 'Graduate Trainee', category: 'company', isSample: true },
  applicationStatus: 'Saved',
  notes: 'Old entry',
  createdAt: '2026-10-01T10:00:00Z',
  updatedAt: '2026-10-01T10:00:00Z',
}
const all = [savedOpen, savedClosed, applied, shortlisted, interview, selected, rejected, withdrawn, legacyApp]

beforeEach(() => {
  vi.clearAllMocks()
  seedSession('student')
  getApplications.mockResolvedValue(all)
  updateApplication.mockImplementation(async (id, changes) => ({ ...all.find((a) => a._id === id), ...changes }))
  applyApplication.mockImplementation(async (id) => ({
    ...all.find((a) => a._id === id),
    applicationStatus: 'Applied',
    timeline: [...all.find((a) => a._id === id).timeline, { status: 'Applied', at: new Date().toISOString(), by: 'student' }],
  }))
  withdrawApplication.mockImplementation(async (id) => ({ ...all.find((a) => a._id === id), applicationStatus: 'Withdrawn' }))
  deleteApplication.mockResolvedValue(null)
})

const column = (name) => screen.getByRole('region', { name: `${name} column` })
const render = async () => {
  renderPage(<Applications />, { path: '/student/applications' })
  await screen.findByText('SDE Intern')
}

describe('Applications tracker (action-driven)', () => {
  it('renders a read-only pipeline with Closed grouping Rejected and Withdrawn, and no status select', async () => {
    await render()
    expect(screen.queryAllByRole('combobox')).toHaveLength(0)
    expect(document.querySelector('[draggable="true"]')).toBeNull()
    const summary = screen.getByRole('list', { name: 'Applications by status' })
    expect(within(summary).getByText('Total tracked').parentElement).toHaveTextContent('9')
    expect(within(column('Saved')).getByText('SDE Intern')).toBeInTheDocument()
    expect(within(column('Saved')).getByText('Graduate Trainee')).toBeInTheDocument() // legacy row
    expect(within(column('Applied')).getByText('Graduate Engineer')).toBeInTheDocument()
    expect(within(column('Shortlisted')).getByText('Backend Intern')).toBeInTheDocument()
    expect(within(column('Interview')).getByText('SDE I')).toBeInTheDocument()
    expect(within(column('Interview')).getByText('Technical interview')).toBeInTheDocument() // round label
    expect(within(column('Offer')).getByText('Cloud Engineer')).toBeInTheDocument()
    const closed = column('Closed')
    expect(within(closed).getByText('Frontend Intern')).toBeInTheDocument()
    expect(within(closed).getByText('QA Engineer')).toBeInTheDocument()
    expect(within(closed).getByText('Rejected')).toBeInTheDocument()
    expect(within(closed).getByText('Withdrawn')).toBeInTheDocument()
  })

  it('offers only the valid student actions for each status', async () => {
    await render()
    const label = (a) => `${a.job.title} at ${a.job.company}`
    const has = (verb, a) => screen.queryByRole('button', { name: `${verb}: ${label(a)}` })
    // Apply: Saved only (disabled once the drive closed)
    expect(has('Apply', savedOpen)).toBeEnabled()
    expect(has('Apply', savedClosed)).toBeDisabled()
    for (const a of [applied, shortlisted, interview, selected, rejected, withdrawn]) expect(has('Apply', a)).toBeNull()
    // Withdraw: Applied / Shortlisted / Interview
    for (const a of [applied, shortlisted, interview]) expect(has('Withdraw', a)).toBeInTheDocument()
    for (const a of [savedOpen, selected, rejected, withdrawn]) expect(has('Withdraw', a)).toBeNull()
    // Remove: Saved / Withdrawn
    for (const a of [savedOpen, savedClosed, withdrawn]) expect(has('Remove', a)).toBeInTheDocument()
    for (const a of [applied, shortlisted, interview, selected, rejected]) expect(has('Remove', a)).toBeNull()
  })

  it('applies from Saved and moves the card to Applied', async () => {
    const user = userEvent.setup()
    await render()
    await user.click(screen.getByRole('button', { name: 'Apply: SDE Intern at Northwind Labs' }))
    expect(applyApplication).toHaveBeenCalledWith('s1')
    await waitFor(() => expect(within(column('Applied')).getByText('SDE Intern')).toBeInTheDocument())
    expect(within(column('Saved')).queryByText('SDE Intern')).not.toBeInTheDocument()
    expect(await screen.findByText('Applied to Northwind Labs')).toBeInTheDocument()
  })

  it('shows the API error if applying fails', async () => {
    applyApplication.mockRejectedValueOnce(new ApiError('You have already applied to this drive', { status: 400 }))
    const user = userEvent.setup()
    await render()
    await user.click(screen.getByRole('button', { name: 'Apply: SDE Intern at Northwind Labs' }))
    expect(await screen.findByText('You have already applied to this drive')).toBeInTheDocument()
    expect(within(column('Saved')).getByText('SDE Intern')).toBeInTheDocument()
  })

  it('withdraws after confirmation and moves the card to Closed', async () => {
    const user = userEvent.setup()
    await render()
    await user.click(screen.getByRole('button', { name: 'Withdraw: Graduate Engineer at Bluepeak Analytics' }))
    const dialog = screen.getByRole('dialog', { name: 'Withdraw your application?' })
    expect(withdrawApplication).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Withdraw' }))
    expect(withdrawApplication).toHaveBeenCalledWith('a1')
    await waitFor(() => expect(within(column('Closed')).getByText('Graduate Engineer')).toBeInTheDocument())
    expect(await screen.findByText('Application withdrawn')).toBeInTheDocument()
  })

  it('removes a saved row after confirmation', async () => {
    const user = userEvent.setup()
    await render()
    await user.click(screen.getByRole('button', { name: 'Remove: SDE Intern at Northwind Labs' }))
    await user.click(within(screen.getByRole('dialog', { name: 'Remove from your applications?' })).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(deleteApplication).toHaveBeenCalledWith('s1'))
    await waitFor(() => expect(screen.queryByText('SDE Intern')).not.toBeInTheDocument())
  })

  it('list view mirrors the actions and has no status select', async () => {
    const user = userEvent.setup()
    await render()
    await user.click(screen.getByRole('tab', { name: 'List' }))
    const table = screen.getByRole('table', { name: 'Tracked applications' })
    expect(within(table).getAllByRole('row')).toHaveLength(all.length + 1)
    expect(within(table).queryAllByRole('combobox')).toHaveLength(0)
    await user.click(within(table).getByRole('button', { name: 'Apply: SDE Intern at Northwind Labs' }))
    expect(applyApplication).toHaveBeenCalledWith('s1')
    expect(localStorage.getItem('ui.applicationsView')).toBe('"list"')
  })

  it('drawer shows next steps, selection progress and the attributed timeline; notes stay editable', async () => {
    const user = userEvent.setup()
    await render()
    await user.click(screen.getByRole('button', { name: 'Open details: SDE I at Harbor Bay Systems' }))
    const drawer = screen.getByRole('dialog', { name: 'SDE I at Harbor Bay Systems' })
    expect(within(drawer).getByRole('region', { name: 'Next steps' })).toHaveTextContent('Up next: Technical interview')
    const progress = within(drawer).getByRole('list', { name: 'Selection progress' })
    const current = within(progress).getAllByRole('listitem').find((li) => li.getAttribute('aria-current') === 'step')
    expect(current).toHaveTextContent('Technical interview')
    const timeline = within(drawer).getByRole('list', { name: 'Status timeline' })
    expect(within(timeline).getAllByText('You').length).toBeGreaterThan(0)
    expect(within(timeline).getAllByText('Recruiter').length).toBe(2)
    expect(within(timeline).getByText('Technical round on Friday (sample)')).toBeInTheDocument()
    expect(within(drawer).queryByRole('combobox')).toBeNull()
    expect(within(drawer).getByRole('button', { name: /withdraw/i })).toBeInTheDocument()
    expect(within(drawer).queryByRole('button', { name: /remove from tracker/i })).toBeNull()
    expect(within(drawer).getByRole('link', { name: /view job/i })).toHaveAttribute('href', '/student/jobs/j5')

    await user.type(within(drawer).getByLabelText('Notes for Harbor Bay Systems'), 'Revise graphs')
    await user.click(within(drawer).getByRole('button', { name: /save notes/i }))
    expect(updateApplication).toHaveBeenCalledWith('a3', { notes: 'Revise graphs' })
  })

  it('shows an empty state that points to Jobs & Drives', async () => {
    getApplications.mockResolvedValue([])
    renderPage(<Applications />, { path: '/student/applications' })
    expect(await screen.findByText('No applications yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse jobs & drives' })).toHaveAttribute('href', '/student/jobs')
  })

  it('shows an error state with retry', async () => {
    getApplications.mockRejectedValueOnce(new ApiError('Server unavailable', { status: 500 }))
    const user = userEvent.setup()
    renderPage(<Applications />, { path: '/student/applications' })
    expect(await screen.findByText('Server unavailable')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByText('SDE Intern')).toBeInTheDocument()
  })
})
