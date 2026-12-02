import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import AdminApplications from '../admin/Applications'
import { ApiError } from '../../services/api'
import { renderPage, seedSession } from '../../test/utils'

// Board/drawer renders are heavy under a full parallel run
vi.setConfig({ testTimeout: 20000 })

vi.mock('../../services/adminService', async (orig) => ({
  ...(await orig()),
  jobsAdmin: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
  getAdminApplications: vi.fn(),
  updateAdminApplication: vi.fn(),
}))
import { getAdminApplications, jobsAdmin, updateAdminApplication } from '../../services/adminService'

const job = { _id: 'j1', company: 'Northwind Labs', title: 'SDE Intern', rounds: ['Online assessment', 'Technical interview', 'HR interview'], deadline: '2026-12-20T00:00:00Z', status: 'open' }
const mk = (id, name, applicationStatus, extra = {}) => ({
  _id: id,
  user: { _id: `u-${id}`, name, email: `${name.split(' ')[0].toLowerCase()}@sample.dev` },
  job,
  applicationStatus,
  currentRound: null,
  timeline: [{ status: 'Applied', at: '2026-11-20T10:00:00Z', by: 'student' }],
  appliedAt: '2026-11-20T10:00:00Z',
  updatedAt: '2026-11-21T10:00:00Z',
  ...extra,
})
const applied = mk('a1', 'Asha Rao', 'Applied')
const shortlisted = mk('a2', 'Vikram Shah', 'Shortlisted', {
  timeline: [
    { status: 'Applied', at: '2026-11-20T10:00:00Z', by: 'student' },
    { status: 'Shortlisted', at: '2026-11-21T10:00:00Z', by: 'recruiter', message: 'OA on Monday (sample)' },
  ],
})
const interview = mk('a3', 'Meera Iyer', 'Interview', { currentRound: 1 })
const withdrawn = mk('a4', 'Kabir Das', 'Withdrawn')

beforeEach(() => {
  vi.clearAllMocks()
  seedSession('admin')
  jobsAdmin.list.mockResolvedValue({ items: [job], meta: { total: 1, page: 1, limit: 100 } })
  getAdminApplications.mockResolvedValue({ items: [applied, shortlisted, interview, withdrawn], meta: { total: 4, page: 1, limit: 20 } })
  updateAdminApplication.mockImplementation(async (id, body) => ({ ...[applied, shortlisted, interview].find((a) => a._id === id), applicationStatus: body.applicationStatus, currentRound: body.round ?? null }))
})

const open = async (user, name) => {
  await user.click(await screen.findByRole('button', { name: new RegExp(`^(Update status|View): ${name}`) }))
  return screen.getByRole('dialog', { name: new RegExp(`Update status: ${name}`) })
}
const radios = (dialog) => within(dialog).queryAllByRole('radio').map((r) => r.value)

describe('Admin applications', () => {
  it('lists applications with status, round and dates, and filters via the URL', async () => {
    const user = userEvent.setup()
    renderPage(<AdminApplications />, { path: '/admin/applications', route: '/admin/applications?job=j1' })
    expect(await screen.findByText('Asha Rao')).toBeInTheDocument()
    expect(getAdminApplications).toHaveBeenCalledWith(expect.objectContaining({ job: 'j1', status: '', q: '', page: 1 }))
    const table = screen.getByRole('table', { name: 'Student applications' })
    expect(within(table).getByText('Round 2: Technical interview')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Job')).toHaveValue('j1'))
    await user.selectOptions(screen.getByLabelText('Status'), 'Interview')
    await waitFor(() => expect(getAdminApplications).toHaveBeenLastCalledWith(expect.objectContaining({ job: 'j1', status: 'Interview' })))
    // Saved is never offered as a filter (private shortlists)
    expect(within(screen.getByLabelText('Status')).queryByRole('option', { name: 'Saved' })).toBeNull()
  })

  it('offers only the valid recruiter transitions', async () => {
    const user = userEvent.setup()
    renderPage(<AdminApplications />, { path: '/admin/applications' })
    let dialog = await open(user, 'Asha Rao')
    expect(radios(dialog)).toEqual(['Shortlisted', 'Rejected'])
    await user.click(within(dialog).getByRole('button', { name: 'Close panel' }))

    dialog = await open(user, 'Meera Iyer')
    expect(radios(dialog)).toEqual(['Interview', 'Selected', 'Rejected'])
    await user.click(within(dialog).getByRole('radio', { name: /schedule interview round/i }))
    const options = within(within(dialog).getByLabelText(/^interview round/i)).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['Choose a round…', 'Round 1: Online assessment', 'Round 3: HR interview'])
    await user.click(within(dialog).getByRole('button', { name: 'Close panel' }))

    dialog = await open(user, 'Kabir Das')
    expect(radios(dialog)).toEqual([])
    expect(within(dialog).getByText(/status can't be changed/i)).toBeInTheDocument()
  })

  it('requires a round for Interview and sends the contract payload', async () => {
    const user = userEvent.setup()
    renderPage(<AdminApplications />, { path: '/admin/applications' })
    const dialog = await open(user, 'Vikram Shah')
    expect(radios(dialog)).toEqual(['Interview', 'Rejected', 'Applied'])
    // recruiter message from the timeline is visible
    expect(within(dialog).getByText('OA on Monday (sample)')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('radio', { name: /schedule interview round/i }))
    const round = within(dialog).getByLabelText(/^interview round/i)
    await user.selectOptions(round, '')
    await user.click(within(dialog).getByRole('button', { name: 'Update status' }))
    expect(within(dialog).getByText('Choose the interview round')).toBeInTheDocument()
    expect(updateAdminApplication).not.toHaveBeenCalled()

    await user.selectOptions(round, '0')
    const msg = within(dialog).getByLabelText(/message to the student/i)
    await user.type(msg, 'OA link sent')
    expect(within(dialog).getByText('12/500')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Update status' }))
    await waitFor(() => expect(updateAdminApplication).toHaveBeenCalledWith('a2', { applicationStatus: 'Interview', round: 0, message: 'OA link sent' }))
    expect(await screen.findByText('Vikram Shah moved to Interview · Online assessment')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /Update status: Vikram Shah/ })).not.toBeInTheDocument())
    expect(getAdminApplications.mock.calls.length).toBeGreaterThan(1) // refreshed
  })

  it('shortlists without a round or message', async () => {
    const user = userEvent.setup()
    renderPage(<AdminApplications />, { path: '/admin/applications' })
    const dialog = await open(user, 'Asha Rao')
    expect(within(dialog).queryByLabelText(/^interview round/i)).toBeNull()
    await user.click(within(dialog).getByRole('radio', { name: /shortlist/i }))
    await user.click(within(dialog).getByRole('button', { name: 'Update status' }))
    await waitFor(() => expect(updateAdminApplication).toHaveBeenCalledWith('a1', { applicationStatus: 'Shortlisted' }))
  })

  it('shows server validation errors', async () => {
    updateAdminApplication.mockRejectedValueOnce(new ApiError('Invalid transition', { status: 400, errors: { applicationStatus: 'Invalid transition' } }))
    const user = userEvent.setup()
    renderPage(<AdminApplications />, { path: '/admin/applications' })
    const dialog = await open(user, 'Asha Rao')
    await user.click(within(dialog).getByRole('radio', { name: /reject/i }))
    await user.click(within(dialog).getByRole('button', { name: 'Update status' }))
    expect(await within(dialog).findByText('Invalid transition')).toBeInTheDocument()
  })

  it('shows an empty state', async () => {
    getAdminApplications.mockResolvedValue({ items: [], meta: { total: 0, page: 1, limit: 20 } })
    renderPage(<AdminApplications />, { path: '/admin/applications' })
    expect(await screen.findByText('No applications yet')).toBeInTheDocument()
  })
})
