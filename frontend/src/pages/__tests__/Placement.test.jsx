import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import Placement from '../student/Placement'
import { renderPage, seedSession } from '../../test/utils'

vi.mock('../../services/placementService', () => ({
  getResources: vi.fn(),
}))
vi.mock('../../services/bookmarkService', () => ({
  getBookmarks: vi.fn(),
  toggleBookmark: vi.fn(),
}))
import { getResources } from '../../services/placementService'
import { getBookmarks, toggleBookmark } from '../../services/bookmarkService'

const acme = { _id: 'p1', companyName: 'Acme Corp', role: 'SDE Intern', description: 'Sample opening', category: 'company', isSample: true }
const globex = { _id: 'p2', companyName: 'Globex', role: 'Analyst', description: 'Aptitude prep', category: 'aptitude', isSample: true }

beforeEach(() => {
  vi.clearAllMocks()
  seedSession('student')
  getResources.mockResolvedValue([acme, globex])
  getBookmarks.mockResolvedValue([])
  toggleBookmark.mockResolvedValue({ bookmarked: true, bookmark: { _id: 'b1', resourceId: 'p2' } })
})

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

  it('no longer offers "Add to tracker" on prep resources and links to Jobs & Drives instead', async () => {
    renderPage(<Placement />, { path: '/student/placement' })
    await screen.findByText('Globex')
    expect(screen.queryByRole('button', { name: /add to tracker/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /application tracker/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /browse jobs/i })).toHaveAttribute('href', '/student/jobs')
    expect(screen.getByRole('link', { name: /my applications/i })).toHaveAttribute('href', '/student/applications')
  })

  it('bookmarks a resource and expands its details', async () => {
    const user = userEvent.setup()
    renderPage(<Placement />, { path: '/student/placement' })
    await screen.findByText('Globex')
    await user.click(screen.getByRole('button', { name: 'Bookmark: Globex' }))
    expect(toggleBookmark).toHaveBeenCalledWith('placement', 'p2')
    expect(await screen.findByRole('button', { name: 'Remove bookmark: Globex' })).toBeInTheDocument()
    const [first] = screen.getAllByRole('button', { name: /view details/i })
    await user.click(first)
    expect(screen.getByRole('button', { name: /show less/i })).toHaveAttribute('aria-expanded', 'true')
  })
})
