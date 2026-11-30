import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import Users from '../admin/Users'
import { ApiError } from '../../services/api'
import { renderPage, seedSession, USERS } from '../../test/utils'

vi.mock('../../services/adminService', () => ({
  getUsers: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
}))
import { createUser, deleteUser, getUsers, updateUser } from '../../services/adminService'

const bob = { _id: 'u2', name: 'Bob Builder', email: 'bob@sample.dev', role: 'student', isActive: true, avatar: '', createdAt: '2026-10-01T00:00:00Z' }
const me = { ...USERS.admin, createdAt: '2026-09-01T00:00:00Z' }

const setup = () => {
  seedSession('admin')
  return renderPage(<Users />, { path: '/admin/users' })
}

beforeEach(() => {
  vi.clearAllMocks()
  getUsers.mockResolvedValue({ items: [me, bob], meta: { total: 2, page: 1, limit: 10 } })
  createUser.mockImplementation(async (body) => ({ _id: 'u9', ...body, isActive: true }))
  updateUser.mockImplementation(async (id, body) => ({ ...bob, ...body }))
  deleteUser.mockResolvedValue(null)
})

describe('Admin user management', () => {
  it('lists users and filters by role and search', async () => {
    const user = userEvent.setup()
    setup()
    expect(await screen.findByText('Bob Builder')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Role'), 'student')
    await waitFor(() => expect(getUsers).toHaveBeenLastCalledWith({ q: '', role: 'student', page: 1, limit: 10 }))
    await user.type(screen.getByRole('searchbox'), 'bob')
    await waitFor(() => expect(getUsers).toHaveBeenLastCalledWith({ q: 'bob', role: 'student', page: 1, limit: 10 }))
  })

  it('validates and creates a user from the modal', async () => {
    const user = userEvent.setup()
    setup()
    await screen.findByText('Bob Builder')
    await user.click(screen.getByRole('button', { name: /add user/i }))
    const dialog = screen.getByRole('dialog', { name: 'Add user' })
    expect(within(dialog).getByLabelText(/^name/i)).toHaveFocus()
    await user.click(within(dialog).getByRole('button', { name: 'Create user' }))
    expect(within(dialog).getByText('Name is required')).toBeInTheDocument()
    expect(createUser).not.toHaveBeenCalled()
    await user.type(within(dialog).getByLabelText(/^name/i), 'Cara New')
    await user.type(within(dialog).getByLabelText(/^email/i), 'cara@sample.dev')
    await user.type(within(dialog).getByLabelText(/^password/i), 'secret1')
    await user.selectOptions(within(dialog).getByLabelText(/^role/i), 'admin')
    await user.click(within(dialog).getByRole('button', { name: 'Create user' }))
    await waitFor(() => expect(createUser).toHaveBeenCalledWith({ name: 'Cara New', email: 'cara@sample.dev', password: 'secret1', role: 'admin' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(getUsers).toHaveBeenCalledTimes(2) // refetched
  })

  it('edits a user via PATCH fields only', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: 'Edit Bob Builder' }))
    const dialog = screen.getByRole('dialog', { name: 'Edit user' })
    expect(within(dialog).queryByLabelText(/^password/i)).not.toBeInTheDocument()
    const name = within(dialog).getByLabelText(/^name/i)
    await user.clear(name)
    await user.type(name, 'Robert Builder')
    await user.click(within(dialog).getByRole('checkbox', { name: /account is active/i }))
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(updateUser).toHaveBeenCalledWith('u2', { name: 'Robert Builder', role: 'student', isActive: false }))
    expect(await screen.findByText('Robert Builder')).toBeInTheDocument()
  })

  it('closes the modal with Escape', async () => {
    const user = userEvent.setup()
    setup()
    await screen.findByText('Bob Builder')
    await user.click(screen.getByRole('button', { name: /add user/i }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('deletes after confirmation', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: 'Delete Bob Builder' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete user?' })
    expect(deleteUser).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(deleteUser).toHaveBeenCalledWith('u2'))
  })

  it('surfaces the 400 self-protection message', async () => {
    deleteUser.mockRejectedValue(new ApiError('You cannot delete your own account', { status: 400 }))
    updateUser.mockRejectedValue(new ApiError('You cannot change your own role', { status: 400 }))
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: 'Delete Root Admin' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('You cannot delete your own account')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Role for Root Admin'), 'student')
    expect(updateUser).toHaveBeenCalledWith('a1', { role: 'student' })
    expect(await screen.findByText('You cannot change your own role')).toBeInTheDocument()
  })

  it('toggles active status inline', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('switch', { name: 'Deactivate Bob Builder' }))
    expect(updateUser).toHaveBeenCalledWith('u2', { isActive: false })
    expect(await screen.findByRole('switch', { name: 'Activate Bob Builder' })).toHaveTextContent('Inactive')
  })
})
