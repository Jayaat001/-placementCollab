import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import Interview from '../student/Interview'
import MockInterview from '../student/MockInterview'
import { renderPage, seedSession } from '../../test/utils'

vi.mock('../../services/interviewService', () => ({
  getCategories: vi.fn(),
  getQuestions: vi.fn(),
  updateProgress: vi.fn(),
  getMock: vi.fn(),
}))
vi.mock('../../services/bookmarkService', () => ({ toggleBookmark: vi.fn() }))
import { getCategories, getMock, getQuestions, updateProgress } from '../../services/interviewService'
import { toggleBookmark } from '../../services/bookmarkService'

const cat = { _id: 'c-js', categoryName: 'JavaScript', slug: 'javascript', totalQuestions: 2, completedCount: 0 }
const q1 = { _id: 'iq1', category: { _id: 'c-js', categoryName: 'JavaScript', slug: 'javascript' }, question: 'What is a closure?', answer: 'A function bundled with its lexical scope.', difficulty: 'Medium', completed: false, bookmarked: false }

beforeEach(() => {
  vi.clearAllMocks()
  seedSession('student')
  getCategories.mockResolvedValue([cat])
  getQuestions.mockResolvedValue({ items: [q1], meta: { total: 1, page: 1, limit: 10 } })
  updateProgress.mockResolvedValue({ questionId: 'iq1', completed: true })
  toggleBookmark.mockResolvedValue({ bookmarked: true, bookmark: { _id: 'b' } })
})

describe('Interview preparation', () => {
  it('expands a Q&A card to show the answer', async () => {
    const user = userEvent.setup()
    renderPage(<Interview />, { path: '/student/interview' })
    const toggle = await screen.findByRole('button', { name: 'What is a closure?' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(/lexical scope/)).not.toBeInTheDocument()
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('A function bundled with its lexical scope.')).toBeInTheDocument()
  })

  it('marks a question complete and updates category progress', async () => {
    const user = userEvent.setup()
    renderPage(<Interview />, { path: '/student/interview' })
    await user.click(await screen.findByRole('button', { name: /mark complete/i }))
    expect(updateProgress).toHaveBeenCalledWith('iq1', true)
    expect(await screen.findByRole('button', { name: /completed/i, pressed: true })).toBeInTheDocument()
    expect(screen.getByText('Overall: 1 of 2')).toBeInTheDocument()
  })

  it('filters by category, completion and search', async () => {
    const user = userEvent.setup()
    renderPage(<Interview />, { path: '/student/interview' })
    await screen.findByText('What is a closure?')
    await user.selectOptions(screen.getByLabelText('Category'), 'c-js')
    await waitFor(() => expect(getQuestions).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'c-js', page: 1 })))
    await user.selectOptions(screen.getByLabelText('Completion'), 'false')
    await waitFor(() => expect(getQuestions).toHaveBeenLastCalledWith(expect.objectContaining({ completed: 'false' })))
    await user.type(screen.getByRole('searchbox'), 'closure')
    await waitFor(() => expect(getQuestions).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'closure' })))
  })

  it('bookmarks with the interview resource type', async () => {
    const user = userEvent.setup()
    renderPage(<Interview />, { path: '/student/interview' })
    await user.click(await screen.findByRole('button', { name: 'Bookmark: What is a closure?' }))
    expect(toggleBookmark).toHaveBeenCalledWith('interview', 'iq1')
  })
})

describe('Mock interview', () => {
  it('steps through questions, reveals answers and summarises self-marks', async () => {
    getMock.mockResolvedValue([q1, { ...q1, _id: 'iq2', question: 'What is hoisting?', answer: 'Declarations move up.' }])
    const user = userEvent.setup()
    renderPage(<MockInterview />, { path: '/student/interview/mock' })
    await user.selectOptions(await screen.findByLabelText('Number of questions'), '3')
    await user.click(screen.getByRole('button', { name: /start practice/i }))
    expect(getMock).toHaveBeenCalledWith({ category: '', count: 3 })
    expect(await screen.findByRole('heading', { name: 'What is a closure?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /reveal answer/i }))
    expect(screen.getByText(/lexical scope/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /i got it/i }))
    await user.click(screen.getByRole('button', { name: /reveal answer/i }))
    await user.click(screen.getByRole('button', { name: /needs practice/i }))
    expect(screen.getByText(/confident on 1 of 2/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /mark confident answers/i }))
    expect(updateProgress).toHaveBeenCalledWith('iq1', true)
    expect(updateProgress).toHaveBeenCalledTimes(1)
  })
})
