import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import DSAManage from '../admin/DSAManage'
import LearningPath from '../shared/LearningPath'
import { renderPage, seedSession } from '../../test/utils'

vi.mock('../../services/adminService', () => {
  const crud = () => ({ list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() })
  return { dsaTopicsAdmin: crud(), dsaQuestionsAdmin: crud() }
})
vi.mock('../../services/dsaService', () => ({ getTopics: vi.fn() }))
vi.mock('../../services/learningService', () => ({ getPath: vi.fn(), updateProgress: vi.fn() }))
vi.mock('../../services/bookmarkService', () => ({ getBookmarks: vi.fn(), toggleBookmark: vi.fn() }))

import { dsaQuestionsAdmin } from '../../services/adminService'
import { getTopics } from '../../services/dsaService'
import { getPath, updateProgress } from '../../services/learningService'
import { getBookmarks, toggleBookmark } from '../../services/bookmarkService'

beforeEach(() => vi.clearAllMocks())

describe('Admin DSA management (generic CRUD)', () => {
  const question = { _id: 'q1', title: 'Two Sum', topic: { _id: 't1', topicName: 'Arrays' }, difficulty: 'Easy', description: '', solution: '', problemLink: '', tags: ['hash'] }

  beforeEach(() => {
    getTopics.mockResolvedValue([{ _id: 't1', topicName: 'Arrays', slug: 'arrays' }])
    dsaQuestionsAdmin.list.mockResolvedValue({ items: [question], meta: { total: 1, page: 1, limit: 10 } })
    dsaQuestionsAdmin.create.mockResolvedValue({ _id: 'q2' })
    dsaQuestionsAdmin.update.mockResolvedValue({})
    dsaQuestionsAdmin.remove.mockResolvedValue(null)
  })

  it('creates a question with topic id and tags array', async () => {
    const user = userEvent.setup()
    seedSession('admin')
    renderPage(<DSAManage />, { path: '/admin/dsa' })
    expect(await screen.findByText('Two Sum')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /add question/i }))
    const dialog = screen.getByRole('dialog', { name: 'Add question' })
    await user.click(within(dialog).getByRole('button', { name: /create question/i }))
    expect(within(dialog).getByText('Title is required')).toBeInTheDocument()
    await user.type(within(dialog).getByLabelText(/^title/i), 'Three Sum')
    await user.selectOptions(within(dialog).getByLabelText(/^topic/i), 't1')
    await user.selectOptions(within(dialog).getByLabelText(/^difficulty/i), 'Medium')
    await user.type(within(dialog).getByLabelText(/^tags/i), 'two pointers, sorting')
    await user.click(within(dialog).getByRole('button', { name: /create question/i }))
    await waitFor(() =>
      expect(dsaQuestionsAdmin.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Three Sum', topic: 't1', difficulty: 'Medium', tags: ['two pointers', 'sorting'] })
      )
    )
  })

  it('edits (pre-filling populated refs) and deletes with confirmation', async () => {
    const user = userEvent.setup()
    seedSession('admin')
    renderPage(<DSAManage />, { path: '/admin/dsa' })
    await user.click(await screen.findByRole('button', { name: 'Edit Two Sum' }))
    const dialog = screen.getByRole('dialog', { name: 'Edit question' })
    expect(within(dialog).getByLabelText(/^topic/i)).toHaveValue('t1')
    expect(within(dialog).getByLabelText(/^tags/i)).toHaveValue('hash')
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(dsaQuestionsAdmin.update).toHaveBeenCalledWith('q1', expect.objectContaining({ topic: 't1', tags: ['hash'] })))

    await user.click(screen.getByRole('button', { name: 'Delete Two Sum' }))
    await user.click(within(screen.getByRole('dialog', { name: /delete question/i })).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(dsaQuestionsAdmin.remove).toHaveBeenCalledWith('q1'))
  })
})

describe('Learning path', () => {
  it('marks a topic complete and updates progress', async () => {
    getPath.mockResolvedValue({
      _id: 'p1', language: 'Python', slug: 'python', overview: 'Learn Python', roadmap: ['Basics', 'Functions'], totalTopics: 2, completedTopics: 0,
      topics: [
        { _id: 'lt1', path: 'p1', title: 'Variables', notes: 'Names bound to values.', exercises: ['Swap two variables'], order: 1, completed: false },
        { _id: 'lt2', path: 'p1', title: 'Loops', notes: 'for and while.', exercises: [], order: 2, completed: false },
      ],
    })
    getBookmarks.mockResolvedValue([])
    updateProgress.mockResolvedValue({ topicId: 'lt1', completed: true })
    toggleBookmark.mockResolvedValue({ bookmarked: true, bookmark: { _id: 'b1', resourceId: 'lt1' } })
    const user = userEvent.setup()
    seedSession('user')
    renderPage(<LearningPath />, { path: '/user/learning/:slug', route: '/user/learning/python' })
    expect(await screen.findByText('0 of 2 topics completed')).toBeInTheDocument()
    expect(screen.getByText('Swap two variables')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /mark complete/i }))
    expect(updateProgress).toHaveBeenCalledWith('lt1', true)
    expect(await screen.findByText('1 of 2 topics completed')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Bookmark: Variables' }))
    expect(toggleBookmark).toHaveBeenCalledWith('learning', 'lt1')
    // general users get "recently viewed" tracked locally
    const recent = JSON.parse(localStorage.getItem('user.recentlyViewed'))
    expect(recent[0]).toMatchObject({ key: 'learning:python', link: '/user/learning/python' })
  })
})
