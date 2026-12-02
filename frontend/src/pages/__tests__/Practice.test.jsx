import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import Practice from '../student/Practice'
import PracticeRunner from '../student/PracticeRunner'
import PracticeResult from '../student/PracticeResult'
import { renderWithProviders, seedSession } from '../../test/utils'

vi.mock('../../services/practiceService', () => ({
  getSets: vi.fn(),
  getSet: vi.fn(),
  submitAttempt: vi.fn(),
  getAttempts: vi.fn(),
  getAttempt: vi.fn(),
  getPracticeSummary: vi.fn(),
}))
import { getAttempt, getAttempts, getPracticeSummary, getSet, getSets, submitAttempt } from '../../services/practiceService'

const sets = [
  { _id: 's1', title: 'Percentages & Ratios', slug: 'percentages', category: 'aptitude', difficulty: 'Easy', durationMinutes: 15, description: 'Core arithmetic', order: 1, questionCount: 10, attempts: 2, bestPercent: 80 },
  { _id: 's2', title: 'Syllogisms', slug: 'syllogisms', category: 'reasoning', difficulty: 'Medium', durationMinutes: 20, description: 'Deductive logic', order: 1, questionCount: 10, attempts: 0, bestPercent: null },
]

const set = {
  ...sets[0],
  questions: [
    { _id: 'q1', question: 'What is 20% of 150?', options: ['20', '30', '35', '45'] },
    { _id: 'q2', question: 'Ratio of 2:3 scaled to a total of 25 gives?', options: ['10:15', '8:17', '12:13', '5:20'] },
  ],
}

const attempt = {
  _id: 'att1',
  set: { _id: 's1', title: 'Percentages & Ratios', slug: 'percentages', category: 'aptitude' },
  score: 1,
  total: 2,
  percent: 50,
  timeTakenSec: 95,
  createdAt: '2026-11-30T10:00:00Z',
  review: [
    { questionId: 'q1', question: 'What is 20% of 150?', options: ['20', '30', '35', '45'], selectedIndex: 1, answerIndex: 1, correct: true, explanation: '0.2 × 150 = 30.' },
    { questionId: 'q2', question: 'Ratio of 2:3 scaled to a total of 25 gives?', options: ['10:15', '8:17', '12:13', '5:20'], selectedIndex: 2, answerIndex: 0, correct: false, explanation: 'Each part is 5, so 10:15.' },
  ],
}

const renderAt = (route) =>
  renderWithProviders(
    <Routes>
      <Route path="/student/practice" element={<Practice />} />
      <Route path="/student/practice/attempts/:id" element={<PracticeResult />} />
      <Route path="/student/practice/:slug" element={<PracticeRunner />} />
    </Routes>,
    { route }
  )

beforeEach(() => {
  vi.clearAllMocks()
  seedSession('student')
  getSets.mockResolvedValue(sets)
  getPracticeSummary.mockResolvedValue({ totalSets: 8, setsAttempted: 3, attempts: 5, avgPercent: 64.4, bestPercent: 90, byCategory: [] })
  getAttempts.mockResolvedValue([{ ...attempt, review: undefined }])
  getSet.mockResolvedValue(set)
  getAttempt.mockResolvedValue(attempt)
})

describe('Practice hub', () => {
  it('renders summary stats, sets with start/retake actions and recent attempts', async () => {
    const user = userEvent.setup()
    renderAt('/student/practice')
    expect(await screen.findByRole('heading', { level: 1, name: 'Aptitude practice' })).toBeInTheDocument()
    expect(await screen.findByText('Percentages & Ratios', { selector: 'h3' })).toBeInTheDocument()
    expect(screen.getByText('3 / 8')).toBeInTheDocument()
    expect(screen.getByText('64%')).toBeInTheDocument()
    expect(screen.getByText('90%')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Retake: Percentages & Ratios' })).toHaveAttribute('href', '/student/practice/percentages')
    expect(screen.getByRole('link', { name: 'Start test: Syllogisms' })).toHaveAttribute('href', '/student/practice/syllogisms')
    expect(screen.getByText('Not attempted')).toBeInTheDocument()
    const recent = await screen.findByRole('region', { name: 'Recent attempts' })
    expect(within(recent).getByRole('link', { name: /percentages & ratios/i })).toHaveAttribute('href', '/student/practice/attempts/att1')

    await user.click(screen.getByRole('tab', { name: /reasoning/i }))
    expect(screen.queryByText('Percentages & Ratios', { selector: 'h3' })).not.toBeInTheDocument()
    expect(screen.getByText('Syllogisms', { selector: 'h3' })).toBeInTheDocument()
  })

  it('shows an error state with retry', async () => {
    getSets.mockRejectedValueOnce(new Error('Server unavailable')).mockResolvedValueOnce(sets)
    const user = userEvent.setup()
    renderAt('/student/practice')
    expect(await screen.findByText('Server unavailable')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByText('Syllogisms', { selector: 'h3' })).toBeInTheDocument()
  })
})

describe('Practice runner', () => {
  it('answers, leaves one unanswered, confirms and submits the exact payload', async () => {
    submitAttempt.mockResolvedValue(attempt)
    const user = userEvent.setup()
    renderAt('/student/practice/percentages')
    await user.click(await screen.findByRole('button', { name: 'Start test' }))

    expect(screen.getByRole('timer')).toHaveTextContent('15:00')
    expect(screen.getByRole('group', { name: 'What is 20% of 150?' })).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: /30/ }))
    expect(screen.getByRole('button', { name: /Question 1 \(answered/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /next/i }))
    await user.click(screen.getByRole('button', { name: 'Mark for review' }))
    expect(screen.getByRole('button', { name: /Question 2 \(not answered, marked for review, current\)/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Submit test' }))
    const dialog = screen.getByRole('dialog', { name: 'Submit your test?' })
    expect(within(dialog).getByText(/you have 1 unanswered question\./i)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Submit' }))

    await waitFor(() =>
      expect(submitAttempt).toHaveBeenCalledWith('percentages', {
        answers: [
          { questionId: 'q1', selectedIndex: 1 },
          { questionId: 'q2', selectedIndex: null },
        ],
        timeTakenSec: expect.any(Number),
      })
    )
    expect(submitAttempt).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/student/practice/attempts/att1'))
    // the result page uses the attempt passed in navigation state
    expect(await screen.findByRole('heading', { level: 1, name: 'Percentages & Ratios' })).toBeInTheDocument()
    expect(getAttempt).not.toHaveBeenCalled()
  })
})

describe('Practice result', () => {
  it('shows score, chosen vs correct answers and explanations', async () => {
    const user = userEvent.setup()
    renderAt('/student/practice/attempts/att1')
    expect(await screen.findByRole('heading', { level: 1, name: 'Percentages & Ratios' })).toBeInTheDocument()
    expect(getAttempt).toHaveBeenCalledWith('att1')
    expect(screen.getByRole('progressbar', { name: 'Score' })).toBeInTheDocument()
    expect(screen.getByText('1/2')).toBeInTheDocument()
    expect(screen.getByText('1m 35s')).toBeInTheDocument()

    const q2 = screen.getByRole('article', { name: /ratio of 2:3/i })
    expect(within(q2).getByText('Incorrect')).toBeInTheDocument()
    expect(within(q2).getByText('12:13').closest('li')).toHaveTextContent('Your answer')
    expect(within(q2).getByText('10:15').closest('li')).toHaveTextContent('Correct answer')
    expect(within(q2).getByText(/each part is 5/i)).toBeInTheDocument()

    expect(screen.getByRole('link', { name: /retake test/i })).toHaveAttribute('href', '/student/practice/percentages')
    screen.getAllByRole('link', { name: 'Back to practice' }).forEach((l) => expect(l).toHaveAttribute('href', '/student/practice'))

    await user.click(screen.getByRole('tab', { name: /incorrect/i }))
    expect(screen.queryByRole('article', { name: /20% of 150/i })).not.toBeInTheDocument()
  })
})
