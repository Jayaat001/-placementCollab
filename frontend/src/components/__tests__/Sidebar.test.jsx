import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import AppShell from '../../layouts/AppShell'
import { navConfig } from '../../config/navConfig'
import { renderWithProviders, seedSession } from '../../test/utils'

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
  student: ['Dashboard', 'My Profile', 'DSA Preparation', 'Interview Preparation', 'Resume Builder', 'Placement Preparation', 'Learning Hub', 'My Progress', 'Settings'],
  user: ['Dashboard', 'Career Resources', 'Learning Hub', 'Saved Resources', 'My Profile', 'Settings'],
  admin: ['Overview', 'User Management', 'Student Management', 'DSA Management', 'Interview Management', 'Placement Resources', 'Learning Resources', 'Analytics', 'Settings'],
}

describe('Sidebar / AppShell', () => {
  it.each(Object.keys(EXPECTED))('shows exactly the %s navigation items', (role) => {
    renderShell(role)
    const nav = screen.getByRole('navigation', { name: 'Primary' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(EXPECTED[role])
    links.forEach((l, i) => expect(l).toHaveAttribute('href', navConfig[role][i].to))
  })

  it('highlights the active item, including nested routes', () => {
    renderShell('student', '/student/dsa/arrays')
    const nav = screen.getByRole('navigation', { name: 'Primary' })
    expect(within(nav).getByRole('link', { name: 'DSA Preparation' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current')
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
