import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import DSAWorkspace from '../student/DSAWorkspace'
import { renderPage, seedSession } from '../../test/utils'

// Board/drawer renders are heavy under a full parallel run
vi.setConfig({ testTimeout: 20000 })

// CodeMirror needs real layout; the page logic is tested against a textarea stand-in.
vi.mock('../../components/dsa/CodeEditor', () => ({
  default: ({ value, onChange, ariaLabel }) => <textarea aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} />,
}))
vi.mock('../../services/dsaService', () => ({
  getQuestion: vi.fn(),
  getQuestions: vi.fn(),
  getCode: vi.fn(),
  saveCode: vi.fn(),
  deleteCode: vi.fn(),
  updateProgress: vi.fn(),
}))
vi.mock('../../services/bookmarkService', () => ({ toggleBookmark: vi.fn() }))
vi.mock('../../utils/jsRunner', () => ({ runJavaScript: vi.fn() }))
import { deleteCode, getCode, getQuestion, getQuestions, saveCode, updateProgress } from '../../services/dsaService'
import { toggleBookmark } from '../../services/bookmarkService'
import { runJavaScript } from '../../utils/jsRunner'

const topic = { _id: 't1', topicName: 'Arrays', slug: 'arrays' }
const q1 = { _id: 'q1', topic, title: 'Two Sum', description: 'Find two numbers that add up to target.', difficulty: 'Easy', solution: 'Use a hash map.', problemLink: 'https://leetcode.com/problems/two-sum/', tags: ['hashing'], status: 'Not Started', bookmarked: false, hasCode: false }
const q2 = { ...q1, _id: 'q2', title: 'Max Subarray', status: 'Solved' }
const q0 = { ...q1, _id: 'q0', title: 'Reverse Array' }

const setup = (props = {}) => {
  seedSession('student')
  return renderPage(<DSAWorkspace autosaveDelay={60} {...props} />, { path: '/student/dsa/:slug/:questionId', route: '/student/dsa/arrays/q1' })
}
const editor = (lang = 'JavaScript') => screen.findByRole('textbox', { name: `${lang} code editor` })

beforeEach(() => {
  vi.clearAllMocks()
  getQuestion.mockResolvedValue(q1)
  getQuestions.mockResolvedValue({ items: [q0, q1, q2], meta: { total: 3, page: 1, limit: 100 } })
  getCode.mockResolvedValue([])
  saveCode.mockImplementation(async (id, { language, code }) => ({ language, code, updatedAt: new Date().toISOString() }))
  deleteCode.mockResolvedValue(null)
  updateProgress.mockResolvedValue({ questionId: 'q1', status: 'Solved' })
  toggleBookmark.mockResolvedValue({ bookmarked: true })
  runJavaScript.mockResolvedValue({ logs: [{ level: 'log', text: '[0, 1]' }], hasResult: false, timedOut: false, durationMs: 4 })
})

describe('DSA code workspace', () => {
  it('shows the problem panel with links, solution toggle and prev/next', async () => {
    const user = userEvent.setup()
    setup()
    expect(await screen.findByRole('heading', { level: 1, name: 'Two Sum' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open on leetcode/i })).toHaveAttribute('href', q1.problemLink)
    expect(screen.queryByText('Use a hash map.')).toBeNull()
    await user.click(screen.getByRole('button', { name: /show solution/i }))
    expect(screen.getByText('Use a hash map.')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Previous question: Reverse Array' })).toHaveAttribute('href', '/student/dsa/arrays/q0')
    expect(screen.getByRole('link', { name: 'Next question: Max Subarray' })).toHaveAttribute('href', '/student/dsa/arrays/q2')
    expect(getQuestions).toHaveBeenCalledWith({ topic: 't1', limit: 100 })
    expect(screen.getByText("Code is saved to your account. It isn't graded against hidden tests.", { exact: false })).toBeInTheDocument()
  })

  it('starts from a template with the problem title when there is no draft', async () => {
    setup()
    const box = await editor()
    expect(box.value).toMatch(/^\/\/ Two Sum/)
    expect(box.value).toContain('function twoSum(nums)')
    expect(screen.getByText('Starter template')).toBeInTheDocument()
  })

  it('loads the saved draft (most recent language first)', async () => {
    getCode.mockResolvedValue([
      { language: 'javascript', code: '// old js', updatedAt: '2026-11-01T10:00:00Z' },
      { language: 'python', code: 'print("draft")', updatedAt: '2026-11-20T10:00:00Z' },
    ])
    setup()
    const box = await editor('Python')
    expect(box.value).toBe('print("draft")')
    expect(screen.getByLabelText('Language')).toHaveValue('python')
    expect(screen.getByText(/Saved ·/)).toBeInTheDocument()
  })

  it('autosaves with { language, code } and flips Not Started → Attempted', async () => {
    setup({ autosaveDelay: 150 })
    const box = await editor()
    expect(screen.getByText('Not Started')).toBeInTheDocument()
    fireEvent.change(box, { target: { value: 'console.log' } })
    fireEvent.change(box, { target: { value: 'console.log(1)' } })
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
    expect(saveCode).not.toHaveBeenCalled() // debounced
    await waitFor(() => expect(saveCode).toHaveBeenCalledTimes(1))
    expect(saveCode).toHaveBeenLastCalledWith('q1', { language: 'javascript', code: 'console.log(1)' })
    expect(await screen.findByText(/Saved · just now/)).toBeInTheDocument()
    expect(screen.getAllByText('Attempted').length).toBeGreaterThan(0)
    expect(screen.queryByText('Not Started')).toBeNull()
  })

  it('saves immediately with Ctrl+S and shows a retry on failure', async () => {
    saveCode.mockRejectedValueOnce(new Error('Network down'))
    setup({ autosaveDelay: 60000 })
    const box = await editor()
    fireEvent.change(box, { target: { value: 'let x = 1' } })
    fireEvent.keyDown(document, { key: 's', ctrlKey: true })
    expect(saveCode).toHaveBeenCalledWith('q1', { language: 'javascript', code: 'let x = 1' })
    expect(await screen.findByText("Couldn't save")).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText(/Saved · just now/)).toBeInTheDocument()
    expect(saveCode).toHaveBeenCalledTimes(2)
  })

  it('switching language keeps each language draft and flushes pending changes', async () => {
    const user = userEvent.setup()
    setup({ autosaveDelay: 60000 })
    const box = await editor()
    fireEvent.change(box, { target: { value: 'const js = 1' } })
    await user.selectOptions(screen.getByLabelText('Language'), 'python')
    expect(saveCode).toHaveBeenCalledWith('q1', { language: 'javascript', code: 'const js = 1' })
    const py = await editor('Python')
    expect(py.value).toMatch(/^# Two Sum/)
    fireEvent.change(py, { target: { value: 'x = 2' } })
    await user.selectOptions(screen.getByLabelText('Language'), 'javascript')
    expect((await editor()).value).toBe('const js = 1')
    await user.selectOptions(screen.getByLabelText('Language'), 'python')
    expect((await editor('Python')).value).toBe('x = 2')
    expect(localStorage.getItem('ui.dsaLanguage')).toBe('"python"')
  })

  it('Run is enabled for JavaScript only and prints the console output', async () => {
    const user = userEvent.setup()
    setup()
    await editor()
    const runBtn = screen.getByRole('button', { name: 'Run code (console)' })
    expect(runBtn).toBeEnabled()
    await user.click(runBtn)
    expect(runJavaScript).toHaveBeenCalledWith(expect.stringContaining('function twoSum'))
    const out = screen.getByRole('log', { name: 'Program output' })
    expect(await within(out).findByText('[0, 1]')).toBeInTheDocument()
    expect(screen.getByText('4 ms')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Language'), 'java')
    await editor('Java')
    const disabled = screen.getByRole('button', { name: 'Run code (console)' })
    expect(disabled).toBeDisabled()
    expect(disabled.parentElement).toHaveAttribute('title', "Running Java isn't supported in the browser — your code is saved")
  })

  it('resets to the template after confirmation (DELETE the draft)', async () => {
    getCode.mockResolvedValue([{ language: 'javascript', code: 'my solution', updatedAt: '2026-11-20T10:00:00Z' }])
    const user = userEvent.setup()
    setup()
    expect((await editor()).value).toBe('my solution')
    await user.click(screen.getByRole('button', { name: /reset to template/i }))
    const dialog = screen.getByRole('dialog', { name: 'Reset your JavaScript code?' })
    await user.click(within(dialog).getByRole('button', { name: 'Reset code' }))
    await waitFor(() => expect(deleteCode).toHaveBeenCalledWith('q1', 'javascript'))
    await waitFor(async () => expect((await editor()).value).toMatch(/^\/\/ Two Sum/))
    expect(screen.getByText('Starter template')).toBeInTheDocument()
  })

  it('marks the question solved and bookmarks it', async () => {
    const user = userEvent.setup()
    setup()
    await screen.findByRole('heading', { level: 1, name: 'Two Sum' })
    await user.click(screen.getByRole('button', { name: /mark solved/i }))
    expect(updateProgress).toHaveBeenCalledWith('q1', 'Solved')
    expect(await screen.findByRole('button', { name: 'Solved' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Bookmark: Two Sum' }))
    expect(toggleBookmark).toHaveBeenCalledWith('dsa', 'q1')
  })

  it('shows a not-found state', async () => {
    const err = Object.assign(new Error('Question not found'), { status: 404 })
    getQuestion.mockRejectedValue(err)
    setup()
    expect(await screen.findByText('Question not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the topic' })).toHaveAttribute('href', '/student/dsa/arrays')
  })
})
