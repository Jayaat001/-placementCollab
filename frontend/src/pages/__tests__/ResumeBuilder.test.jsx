import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import ResumeBuilder from '../student/ResumeBuilder'
import { renderPage, seedSession } from '../../test/utils'

vi.mock('../../services/resumeService', () => ({
  getResumes: vi.fn(),
  createResume: vi.fn(),
  updateResume: vi.fn(),
  deleteResume: vi.fn(),
  getResume: vi.fn(),
}))
import { createResume, deleteResume, getResumes, updateResume } from '../../services/resumeService'

const saved = {
  _id: 'r1', user: 's1', title: 'SDE resume', template: 'modern', completion: 75,
  personalInfo: { fullName: 'Asha Saved', email: 'asha@x.dev', phone: '', address: '', linkedIn: '', github: '', portfolio: '' },
  summary: 'Saved summary', education: [], skills: ['Java'], projects: [], experience: [], internships: [], certifications: [], achievements: [], languages: [],
  createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-02T00:00:00Z',
}

const setup = () => {
  seedSession('student')
  return renderPage(<ResumeBuilder />, { path: '/student/resume' })
}
const preview = () => screen.getByRole('article', { name: 'Resume preview' })

beforeEach(() => {
  vi.clearAllMocks()
  getResumes.mockResolvedValue([])
  createResume.mockImplementation(async (body) => ({ ...body, _id: 'new1', completion: 50 }))
  updateResume.mockImplementation(async (id, body) => ({ ...body, _id: id }))
  deleteResume.mockResolvedValue(null)
})

describe('Resume builder', () => {
  it('updates the live preview as you type', async () => {
    const user = userEvent.setup()
    setup()
    expect(within(preview()).getByText('Your Name')).toBeInTheDocument()
    await user.type(screen.getByLabelText(/full name/i), 'Asha Verma')
    expect(within(preview()).getByRole('heading', { name: 'Asha Verma' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Summary'), 'Aspiring engineer')
    expect(within(preview()).getByText('Aspiring engineer')).toBeInTheDocument()
  })

  it('adds, edits and removes repeatable entries', async () => {
    const user = userEvent.setup()
    setup()
    const eduSection = screen.getByRole('region', { name: 'Education' })
    await user.click(within(eduSection).getByRole('button', { name: /add education/i }))
    await user.type(within(eduSection).getByLabelText('Degree'), 'B.Tech')
    await user.type(within(eduSection).getByLabelText('Institution'), 'MITS')
    expect(within(preview()).getByText('B.Tech')).toBeInTheDocument()
    expect(within(preview()).getByText('MITS')).toBeInTheDocument()

    await user.click(within(eduSection).getByRole('button', { name: /add education/i }))
    expect(within(eduSection).getAllByLabelText('Degree')).toHaveLength(2)
    await user.click(within(eduSection).getByRole('button', { name: 'Remove education 1' }))
    expect(within(eduSection).getAllByLabelText('Degree')).toHaveLength(1)
    expect(within(preview()).queryByText('B.Tech')).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Skills'), 'React, Node.js{Enter}')
    expect(within(preview()).getByText('React, Node.js')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove skill React' }))
    expect(within(preview()).getByText('Node.js')).toBeInTheDocument()
  })

  it('autosaves a draft to localStorage and restores it', async () => {
    const user = userEvent.setup()
    const { unmount } = setup()
    await user.type(screen.getByLabelText(/full name/i), 'Draft Person')
    await waitFor(() => {
      const draft = JSON.parse(localStorage.getItem('resume.draft'))
      expect(draft.resume.personalInfo.fullName).toBe('Draft Person')
    })
    expect(screen.getByText(/draft saved locally/i)).toBeInTheDocument()
    unmount()
    renderPage(<ResumeBuilder />, { path: '/student/resume' })
    expect(screen.getByLabelText(/full name/i)).toHaveValue('Draft Person')
  })

  it('validates required fields before saving, then creates the resume', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: /save resume/i }))
    expect(screen.getByText('Full name is required')).toBeInTheDocument()
    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(createResume).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/full name/i), 'Asha')
    await user.type(screen.getByLabelText(/^email/i), 'asha@x.dev')
    await user.click(screen.getByRole('button', { name: /save resume/i }))
    await waitFor(() => expect(createResume).toHaveBeenCalledTimes(1))
    const body = createResume.mock.calls[0][0]
    expect(body.personalInfo).toMatchObject({ fullName: 'Asha', email: 'asha@x.dev' })
    expect(body.template).toBe('classic')
    expect(Array.isArray(body.education)).toBe(true)
    // subsequent save updates the same resume
    expect(await screen.findByRole('button', { name: /update resume/i })).toBeInTheDocument()
  })

  it('loads a saved resume, switches template, and deletes with confirmation', async () => {
    getResumes.mockResolvedValue([saved])
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: 'Open SDE resume' }))
    expect(screen.getByLabelText(/full name/i)).toHaveValue('Asha Saved')
    expect(screen.getByRole('radio', { name: 'Modern' })).toBeChecked()
    await user.click(screen.getByRole('button', { name: /update resume/i }))
    await waitFor(() => expect(updateResume).toHaveBeenCalledWith('r1', expect.objectContaining({ title: 'SDE resume' })))

    await user.click(screen.getByRole('button', { name: 'Delete SDE resume' }))
    const dialog = screen.getByRole('dialog', { name: /delete resume/i })
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(deleteResume).toHaveBeenCalledWith('r1'))
  })

  it('exports via the browser print dialog', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: /export pdf/i }))
    expect(print).toHaveBeenCalled()
  })
})
