import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import Placement from '../student/Placement'
import { ApiError } from '../../services/api'
import { renderPage, seedSession } from '../../test/utils'

vi.mock('../../services/placementService', () => ({
  getResources: vi.fn(),
  getApplications: vi.fn(),
  createApplication: vi.fn(),
  updateApplication: vi.fn(),
  deleteApplication: vi.fn(),
}))
vi.mock('../../services/bookmarkService', () => ({
  getBookmarks: vi.fn(),
  toggleBookmark: vi.fn(),
}))
import { createApplication, deleteApplication, getApplications, getResources, updateApplication } from '../../services/placementService'
import { getBookmarks, toggleBookmark } from '../../services/bookmarkService'

const acme = { _id: 'p1', companyName: 'Acme Corp', role: 'SDE Intern', description: 'Sample opening', category: 'company', isSample: true }
const globex = { _id: 'p2', companyName: 'Globex', role: 'Analyst', description: 'Aptitude prep', category: 'aptitude', isSample: true }
const app = { _id: 'a1', resource: acme, applicationStatus: 'Saved', notes: '', createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z' }

beforeEach(() => {
  vi.clearAllMocks()
  seedSession('student')
  getResources.mockResolvedValue([acme, globex])
  getApplications.mockResolvedValue([app])
  getBookmarks.mockResolvedValue([])
  toggleBookmark.mockResolvedValue({ bookmarked: true, bookmark: { _id: 'b1', resourceId: 'p2' } })
  updateApplication.mockImplementation(async (id, changes) => ({ ...app, ...changes }))
  createApplication.mockResolvedValue({ _id: 'a2', resource: globex, applicationStatus: 'Saved', notes: '' })
  deleteApplication.mockResolvedValue(null)
})

const openTracker = async (user) => {
  renderPage(<Placement />, { path: '/student/placement' })
  await screen.findByText('Globex')
  await user.click(screen.getByRole('tab', { name: /application tracker/i }))
}

describe('Placement preparation', () => {
  it('labels sample data and filters resources by category tab', async () => {
    const user = userEvent.setup()
    renderPage(<Placement />, { path: '/student/placement' })
    expect(await screen.findByText('Acme Corp')).toBeInTheDocument()
    expect(screen.getAllByText('Sample data').length).toBeGreaterThan(0)
    expect(screen.getByText(/nothing here submits an application/i)).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Quantitative Aptitude' }))
    await waitFor(() => expect(getResources).toHaveBeenLastCalledWith('aptitude'))
  })

  it('adds a resource to the tracker and bookmarks another', async () => {
    const user = userEvent.setup()
    renderPage(<Placement />, { path: '/student/placement' })
    await screen.findByText('Globex')
    expect(await screen.findByRole('button', { name: 'In tracker' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Add to tracker' }))
    expect(createApplication).toHaveBeenCalledWith({ resourceId: 'p2' })
    await user.click(screen.getByRole('button', { name: 'Bookmark: Globex' }))
    expect(toggleBookmark).toHaveBeenCalledWith('placement', 'p2')
    expect(await screen.findByRole('button', { name: 'Remove bookmark: Globex' })).toBeInTheDocument()
  })

  it('shows a friendly message when the resource is already tracked (409)', async () => {
    createApplication.mockRejectedValue(new ApiError('Duplicate', { status: 409 }))
    getApplications.mockResolvedValue([])
    const user = userEvent.setup()
    renderPage(<Placement />, { path: '/student/placement' })
    await screen.findByText('Globex')
    await user.click(screen.getAllByRole('button', { name: 'Add to tracker' })[0])
    expect(await screen.findByText(/already in your tracker/i)).toBeInTheDocument()
  })

  it('changes application status in the tracker', async () => {
    const user = userEvent.setup()
    await openTracker(user)
    await user.selectOptions(screen.getByLabelText('Status for Acme Corp'), 'Interview')
    expect(updateApplication).toHaveBeenCalledWith('a1', { applicationStatus: 'Interview' })
    const item = screen.getByRole('list', { name: 'Tracked applications' })
    await waitFor(() => expect(within(item).getByLabelText('Status for Acme Corp')).toHaveValue('Interview'))
  })

  it('saves notes and removes an entry after confirmation', async () => {
    const user = userEvent.setup()
    await openTracker(user)
    await user.type(screen.getByLabelText('Notes for Acme Corp'), 'HR round on Monday')
    await user.click(screen.getByRole('button', { name: /save notes/i }))
    expect(updateApplication).toHaveBeenCalledWith('a1', { notes: 'HR round on Monday' })
    await user.click(screen.getByRole('button', { name: 'Remove Acme Corp from tracker' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(deleteApplication).toHaveBeenCalledWith('a1'))
    expect(await screen.findByText('Your tracker is empty')).toBeInTheDocument()
  })
})
