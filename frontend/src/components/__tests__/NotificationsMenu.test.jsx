import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import NotificationsMenu from '../shell/NotificationsMenu'
import { renderWithProviders, seedSession } from '../../test/utils'

const updates = [
  { applicationId: 'a1', job: { _id: 'j1', company: 'Northwind Labs', title: 'SDE Intern' }, status: 'Interview', at: '2026-11-30T10:00:00Z', round: 1, roundName: 'Technical interview', message: 'Panel on Friday (sample)' },
  { applicationId: 'a2', job: { _id: 'j2', company: 'Bluepeak', title: 'Analyst' }, status: 'Shortlisted', at: '2026-11-20T10:00:00Z', round: null, roundName: null, message: null },
]

describe('NotificationsMenu', () => {
  it('lists recruiter updates with an unread marker until the panel is closed', async () => {
    seedSession('student')
    localStorage.setItem('ui.updatesLastSeen', String(new Date('2026-11-25T00:00:00Z').getTime()))
    const user = userEvent.setup()
    renderWithProviders(<NotificationsMenu role="student" updates={updates} deadlines={[]} />)
    const bell = screen.getByRole('button', { name: 'Notifications (1 new update)' })
    await user.click(bell)
    const list = within(screen.getByRole('dialog', { name: 'Notifications' })).getByRole('list', { name: 'Application updates' })
    const items = within(list).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Northwind Labs')
    expect(items[0]).toHaveTextContent('Technical interview')
    expect(items[0]).toHaveTextContent('Panel on Friday (sample)')
    expect(within(items[0]).getByRole('img', { name: 'New' })).toBeInTheDocument()
    expect(within(items[1]).queryByRole('img', { name: 'New' })).toBeNull()
    expect(within(items[0]).getByRole('link')).toHaveAttribute('href', '/student/jobs/j1')
    await user.click(bell) // close → marks as seen
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument()
    expect(Number(JSON.parse(localStorage.getItem('ui.updatesLastSeen')))).toBe(new Date('2026-11-30T10:00:00Z').getTime())
  })
})
