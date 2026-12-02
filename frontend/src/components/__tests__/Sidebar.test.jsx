import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import AppShell from '../../layouts/AppShell'
import { navConfig } from '../../config/navConfig'
import { renderWithProviders, seedSession } from '../../test/utils'
import { vi } from 'vitest'

vi.mock('../../services/dashboardService', () => ({
  getStudentDashboard: vi.fn(() => Promise.reject(new Error('offline'))),
  getUserDashboard: vi.fn(),
}))
import { getStudentDashboard } from '../../services/dashboardService'

const renderShell = (role, route = `/${role}/dashboard`) => {
  seedSession(role)
  return renderWithProviders(
    <Routes>
      <Route path={`/${role}`} element={<AppShell role={role} />}>
        <Route path="*" element={<p>page body</p>} />
      </Route>
      <Route path="/login" element={<p>login page</p>} />
    </Routes>,
    { route }
  )
}

const EXPECTED = {
  student: ['Dashboard', 'My Progress', 'DSA Practice', 'Aptitude Practice', 'Interview Prep', 'Learning Hub', 'Jobs & Drives', 'My Applications', 'Placement Prep', 'Resume Builder', 'My Profile', 'Settings'],
  user: ['Dashboard', 'Jobs & Drives', 'Career Resources', 'Learning Hub', 'Saved Resources', 'My Profile', 'Settings'],
  admin: ['Dashboard', 'Analytics', 'Users', 'Students', 'DSA Questions', 'Interview Questions', 'Practice Tests', 'Learning Paths', 'Placement Resources', 'Jobs & Drives', 'Applications', 'Settings'],
}
const GROUPS = {
  student: ['Overview', 'Prepare', 'Placements', 'Account'],
  user: ['Overview', 'Explore', 'Library', 'Account'],
  admin: ['Overview', 'People', 'Content', 'Placements', 'Account'],
}

describe('Sidebar / AppShell', () => {
  it.each(Object.keys(EXPECTED))('shows exactly the %s navigation items', (role) => {
    renderShell(role)
    const nav = screen.getByRole('navigation', { name: 'Primary' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(EXPECTED[role])
    links.forEach((l, i) => expect(l).toHaveAttribute('href', navConfig[role][i].to))
    GROUPS[role].forEach((g) => expect(within(nav).getByText(g)).toBeInTheDocument())
  })

  it('highlights the active item, including nested routes', () => {
    renderShell('student', '/student/dsa/arrays')
    const nav = screen.getByRole('navigation', { name: 'Primary' })
    expect(within(nav).getByRole('link', { name: 'DSA Practice' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current')
    // breadcrumbs: group › page › subpage
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(crumbs).toHaveTextContent('Prepare')
    expect(within(crumbs).getByRole('link', { name: 'DSA Practice' })).toHaveAttribute('href', '/student/dsa')
    expect(within(crumbs).getByText('Arrays')).toHaveAttribute('aria-current', 'page')
  })

  it('opens the command palette with Ctrl+K and navigates to a matching page', async () => {
    const user = userEvent.setup()
    renderShell('student')
    await user.keyboard('{Control>}k{/Control}')
    const dialog = screen.getByRole('dialog', { name: 'Search pages' })
    const input = within(dialog).getByRole('combobox', { name: 'Search pages' })
    expect(input).toHaveFocus()
    await user.type(input, 'applic')
    const options = within(dialog).getAllByRole('option')
    expect(options[0]).toHaveTextContent('My Applications')
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('dialog', { name: 'Search pages' })).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/student/applications')
  })

  it("only lists the current role's pages in the command palette", async () => {
    const user = userEvent.setup()
    renderShell('user')
    await user.click(screen.getAllByRole('button', { name: 'Search pages' })[0])
    const dialog = screen.getByRole('dialog', { name: 'Search pages' })
    expect(within(dialog).getAllByRole('option')).toHaveLength(EXPECTED.user.length)
    await user.type(within(dialog).getByRole('combobox'), 'dsa')
    expect(within(dialog).queryAllByRole('option')).toHaveLength(0)
    expect(within(dialog).getByText(/no pages match/i)).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Search pages' })).not.toBeInTheDocument()
  })

  it('shows the application count and upcoming deadlines for students', async () => {
    getStudentDashboard.mockResolvedValueOnce({
      placement: { tracked: 3, byStatus: {} },
      upcomingDeadlines: [{ _id: 'j1', company: 'Northwind Labs', title: 'SDE Intern', deadline: new Date(Date.now() + 86400000 * 5).toISOString(), status: 'open', application: null }],
    })
    const user = userEvent.setup()
    renderShell('student')
    const nav = screen.getByRole('navigation', { name: 'Primary' })
    await waitFor(() => expect(within(nav).getByRole('link', { name: 'My Applications' })).toHaveTextContent('3'))
    await user.click(screen.getByRole('button', { name: /notifications \(1 upcoming deadline\)/i }))
    const pop = screen.getByRole('dialog', { name: 'Notifications' })
    expect(within(pop).getByRole('link', { name: /SDE Intern/ })).toHaveAttribute('href', '/student/jobs/j1')
    expect(within(pop).getByText('Closes in 5 days')).toBeInTheDocument()
  })

  it('shows a calm empty state in the notifications popover for non-students', async () => {
    const user = userEvent.setup()
    renderShell('admin')
    await user.click(screen.getByRole('button', { name: 'Notifications' }))
    expect(within(screen.getByRole('dialog', { name: 'Notifications' })).getByText("You're all caught up")).toBeInTheDocument()
  })

  it('collapses and expands, persisting the preference', async () => {
    const user = userEvent.setup()
    renderShell('student')
    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
    const expandBtn = screen.getByRole('button', { name: 'Expand sidebar' })
    expect(expandBtn).toHaveAttribute('aria-expanded', 'false')
    expect(localStorage.getItem('ui.sidebarCollapsed')).toBe('true')
    // labels stay available to assistive tech when collapsed
    expect(within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('link', { name: 'Resume Builder' })).toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: 'Primary' })).getByText('Resume Builder')).toHaveClass('sr-only')
    await user.click(expandBtn)
    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument()
    expect(localStorage.getItem('ui.sidebarCollapsed')).toBe('false')
  })

  it('restores the collapsed state from localStorage', () => {
    localStorage.setItem('ui.sidebarCollapsed', 'true')
    renderShell('admin')
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()
  })

  it('opens the mobile drawer, focuses the first link and closes on Escape', async () => {
    const user = userEvent.setup()
    renderShell('user')
    await user.click(screen.getByRole('button', { name: 'Open navigation menu' }))
    const drawer = screen.getByRole('dialog', { name: 'Navigation menu' })
    expect(within(drawer).getAllByRole('link')).toHaveLength(EXPECTED.user.length)
    expect(within(drawer).getByRole('link', { name: 'Dashboard' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Navigation menu' })).not.toBeInTheDocument()
  })

  it('closes the drawer when the overlay is clicked or a link is chosen', async () => {
    const user = userEvent.setup()
    renderShell('student')
    await user.click(screen.getByRole('button', { name: 'Open navigation menu' }))
    await user.click(screen.getByTestId('drawer-overlay'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open navigation menu' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'My Progress' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/student/progress')
  })

  it('logs out from the user menu', async () => {
    const user = userEvent.setup()
    renderShell('student')
    await user.click(screen.getByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('menuitem', { name: /log out/i }))
    expect(screen.getByText('login page')).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBeNull()
  })
})
