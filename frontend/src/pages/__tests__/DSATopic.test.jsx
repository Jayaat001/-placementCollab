import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import DSATopic from '../student/DSATopic'
import { renderPage, seedSession } from '../../test/utils'

vi.mock('../../services/dsaService', () => ({
  getTopics: vi.fn(),
  getQuestions: vi.fn(),
  updateProgress: vi.fn(),
}))
vi.mock('../../services/bookmarkService', () => ({
  toggleBookmark: vi.fn(),
  getBookmarks: vi.fn(),
  deleteBookmark: vi.fn(),
}))
import { getQuestions, getTopics, updateProgress } from '../../services/dsaService'
import { toggleBookmark } from '../../services/bookmarkService'

const topic = { _id: 'topic-arrays', topicName: 'Arrays', slug: 'arrays', description: 'Contiguous memory.', order: 1, totalQuestions: 2, solvedCount: 0 }
const questions = [
  { _id: 'q1', topic: { _id: 'topic-arrays', topicName: 'Arrays', slug: 'arrays' }, title: 'Two Sum', description: 'Find two numbers.', difficulty: 'Easy', solution: 'Use a hash map.', problemLink: '', tags: ['hashing'], status: 'Not Started', bookmarked: false },
  { _id: 'q2', topic: { _id: 'topic-arrays', topicName: 'Arrays', slug: 'arrays' }, title: 'Max Subarray', description: 'Kadane.', difficulty: 'Medium', solution: 'Kadane algorithm.', problemLink: '', tags: [], status: 'Attempted', bookmarked: true },
]

const setup = () => {
  seedSession('student')
  return renderPage(<DSATopic />, { path: '/student/dsa/:slug', route: '/student/dsa/arrays' })
}

beforeEach(() => {
  vi.clearAllMocks()
  getTopics.mockResolvedValue([topic])
  getQuestions.mockResolvedValue({ items: questions, meta: { total: 2, page: 1, limit: 10 } })
  updateProgress.mockResolvedValue({ questionId: 'q1', status: 'Solved' })
  toggleBookmark.mockResolvedValue({ bookmarked: true, bookmark: { _id: 'b1' } })
})

describe('DSA topic page', () => {
  it('loads questions for the topic id resolved from the slug', async () => {
    setup()
    expect(await screen.findByText('Two Sum')).toBeInTheDocument()
    expect(getQuestions).toHaveBeenCalledWith({ topic: 'topic-arrays', q: '', difficulty: '', status: '', bookmarked: '', page: 1, limit: 10 })
  })

  it('searches (debounced) and filters by difficulty, status and bookmarks', async () => {
    const user = userEvent.setup()
    setup()
    await screen.findByText('Two Sum')
    await user.type(screen.getByRole('searchbox', { name: /search questions/i }), 'sum')
    await waitFor(() => expect(getQuestions).toHaveBeenLastCalledWith(expect.objectContaining({ topic: 'topic-arrays', q: 'sum', page: 1 })))
    await user.selectOptions(screen.getByLabelText('Difficulty'), 'Hard')
    await waitFor(() => expect(getQuestions).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'sum', difficulty: 'Hard' })))
    await user.selectOptions(screen.getByLabelText('Status'), 'Solved')
    await waitFor(() => expect(getQuestions).toHaveBeenLastCalledWith(expect.objectContaining({ difficulty: 'Hard', status: 'Solved' })))
    await user.click(screen.getByRole('checkbox', { name: /bookmarked only/i }))
    await waitFor(() => expect(getQuestions).toHaveBeenLastCalledWith(expect.objectContaining({ bookmarked: 'true' })))
  })

  it('updates the status of a question', async () => {
    const user = userEvent.setup()
    setup()
    await screen.findByText('Two Sum')
    await user.selectOptions(screen.getByLabelText('Status for Two Sum'), 'Solved')
    expect(updateProgress).toHaveBeenCalledWith('q1', 'Solved')
    const card = screen.getByText('Two Sum').closest('article')
    await waitFor(() => expect(within(card).getAllByText('Solved').length).toBeGreaterThan(0))
    // topic progress updates (0 → 1 solved)
    expect(await screen.findByText('1 of 2 solved')).toBeInTheDocument()
  })

  it('toggles a bookmark with the dsa resource type', async () => {
    const user = userEvent.setup()
    setup()
    await screen.findByText('Two Sum')
    const btn = screen.getByRole('button', { name: 'Bookmark: Two Sum' })
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    await user.click(btn)
    expect(toggleBookmark).toHaveBeenCalledWith('dsa', 'q1')
    expect(await screen.findByRole('button', { name: 'Remove bookmark: Two Sum' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('expands a question and reveals its solution', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: 'Two Sum' }))
    expect(screen.getByText('Find two numbers.')).toBeInTheDocument()
    expect(screen.queryByText('Use a hash map.')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /show solution/i }))
    expect(screen.getByText('Use a hash map.')).toBeInTheDocument()
  })

  it('shows an empty state when nothing matches', async () => {
    getQuestions.mockResolvedValue({ items: [], meta: { total: 0, page: 1, limit: 10 } })
    setup()
    expect(await screen.findByText('No questions match')).toBeInTheDocument()
  })
})
