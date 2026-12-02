import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import JobsManage from '../admin/JobsManage'
import { renderPage, seedSession } from '../../test/utils'

vi.mock('../../services/adminService', async (orig) => ({
  ...(await orig()),
  jobsAdmin: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
  getJobApplicants: vi.fn(),
}))
import { getJobApplicants, jobsAdmin } from '../../services/adminService'

const future = new Date(Date.now() + 10 * 86400000).toISOString()
const job = {
  _id: 'j1',
  company: 'Northwind Labs',
  title: 'Associate Software Engineer',
  type: 'Full-time',
  location: 'Pune',
  workMode: 'Hybrid',
  ctc: '₹7 LPA',
  ctcLpa: 7,
  openings: 4,
  eligibility: { branches: ['CSE'], minCgpa: 7, batches: [2026] },
  skills: ['Java'],
  description: '',
  responsibilities: [],
  rounds: ['Online assessment'],
  deadline: future,
  driveDate: null,
  status: 'open',
  isSample: true,
  applicantCount: 2,
}

beforeEach(() => {
  vi.clearAllMocks()
  seedSession('admin')
  jobsAdmin.list.mockResolvedValue({ items: [job], meta: { total: 1, page: 1, limit: 10 } })
  jobsAdmin.create.mockResolvedValue({ _id: 'j2' })
  getJobApplicants.mockResolvedValue([
    { _id: 'a1', user: { _id: 's1', name: 'Asha Rao', email: 'asha@sample.dev' }, applicationStatus: 'Applied', updatedAt: '2026-11-20T00:00:00Z' },
    { _id: 'a2', user: { _id: 's2', name: 'Vikram Shah', email: 'vikram@sample.dev' }, applicationStatus: 'Interview', updatedAt: '2026-11-22T00:00:00Z' },
  ])
})

const openForm = async (user) => {
  renderPage(<JobsManage />, { path: '/admin/jobs' })
  expect(await screen.findByText('Associate Software Engineer')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /add job/i }))
  return screen.getByRole('dialog', { name: 'Add job' })
}

describe('Admin jobs & drives', () => {
  it('lists jobs with applicant counts and filters by status', async () => {
    const user = userEvent.setup()
    renderPage(<JobsManage />, { path: '/admin/jobs' })
    expect(await screen.findByText('Northwind Labs')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Jobs & drives' })).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Status'), 'closed')
    await waitFor(() => expect(jobsAdmin.list).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'closed', page: 1 })))
  })

  it('validates required fields and ranges before creating a job', async () => {
    const user = userEvent.setup()
    const dialog = await openForm(user)
    await user.click(within(dialog).getByRole('button', { name: 'Create job' }))
    for (const msg of ['Company is required', 'Job title is required', 'Location is required', 'Application deadline is required']) {
      expect(within(dialog).getByText(msg)).toBeInTheDocument()
    }
    expect(jobsAdmin.create).not.toHaveBeenCalled()

    await user.type(within(dialog).getByLabelText(/^company/i), 'Contoso Systems')
    await user.type(within(dialog).getByLabelText(/^job title/i), 'Data Analyst Intern')
    await user.selectOptions(within(dialog).getByLabelText(/^type/i), 'Internship')
    await user.type(within(dialog).getByLabelText(/^location/i), 'Remote')
    await user.selectOptions(within(dialog).getByLabelText(/^work mode/i), 'Remote')
    await user.type(within(dialog).getByLabelText(/^application deadline/i), '2026-12-31')
    await user.type(within(dialog).getByLabelText(/^minimum cgpa/i), '11')
    await user.type(within(dialog).getByLabelText(/^eligible batches/i), '2026, 2027')
    await user.type(within(dialog).getByLabelText(/^eligible branches/i), 'CSE, IT')
    await user.click(within(dialog).getByRole('button', { name: 'Create job' }))
    expect(within(dialog).getByText('Minimum CGPA must be between 0 and 10')).toBeInTheDocument()
    expect(jobsAdmin.create).not.toHaveBeenCalled()

    const cgpa = within(dialog).getByLabelText(/^minimum cgpa/i)
    await user.clear(cgpa)
    await user.type(cgpa, '6.5')
    await user.click(within(dialog).getByRole('button', { name: 'Create job' }))
    await waitFor(() => expect(jobsAdmin.create).toHaveBeenCalledTimes(1))
    const body = jobsAdmin.create.mock.calls[0][0]
    expect(body).toMatchObject({
      company: 'Contoso Systems',
      title: 'Data Analyst Intern',
      type: 'Internship',
      location: 'Remote',
      workMode: 'Remote',
      eligibility: { branches: ['CSE', 'IT'], minCgpa: 6.5, batches: [2026, 2027] },
    })
    expect(typeof body.deadline).toBe('string')
    expect(new Date(body.deadline).toISOString()).toBe(body.deadline)
    expect(body.driveDate).toBeNull()
  }, 30000)

  it('opens the applicants drawer for a job', async () => {
    const user = userEvent.setup()
    renderPage(<JobsManage />, { path: '/admin/jobs' })
    await user.click(await screen.findByRole('button', { name: 'View applicants for Associate Software Engineer' }))
    const drawer = screen.getByRole('dialog', { name: /applicants for associate software engineer/i })
    expect(await within(drawer).findByText('Asha Rao')).toBeInTheDocument()
    expect(within(drawer).getByText('Vikram Shah')).toBeInTheDocument()
    expect(getJobApplicants).toHaveBeenCalledWith('j1')
  })
})
