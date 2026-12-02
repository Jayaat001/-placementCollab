import { describe, expect, it } from 'vitest'
import { buildRecruiterUpdate, recruiterTransitions, selectionSteps, studentActions, timelineActor } from '../applicationWorkflow'

const NOW = new Date('2026-12-02T10:00:00Z').getTime()
const rounds = ['Online assessment', 'Technical interview', 'HR interview']
const job = { _id: 'j1', rounds, deadline: new Date(NOW + 5 * 86400000).toISOString(), status: 'open' }
const app = (applicationStatus, extra = {}) => ({ _id: 'a1', applicationStatus, currentRound: null, job, timeline: [], ...extra })
const opts = (a) => recruiterTransitions(a).map((o) => (o.rounds ? `${o.status}[${o.rounds.join(',')}]` : o.status))

describe('recruiterTransitions (contract table)', () => {
  it('Applied → Shortlisted | Rejected', () => {
    expect(opts(app('Applied'))).toEqual(['Shortlisted', 'Rejected'])
  })
  it('Shortlisted → Interview(any round) | Rejected, plus back to Applied', () => {
    expect(opts(app('Shortlisted'))).toEqual(['Interview[0,1,2]', 'Rejected', 'Applied'])
    expect(recruiterTransitions(app('Shortlisted')).find((o) => o.status === 'Applied').correction).toBe(true)
  })
  it('Interview(r) → a later round | Selected | Rejected, plus one step back', () => {
    expect(opts(app('Interview', { currentRound: 0 }))).toEqual(['Interview[1,2]', 'Selected', 'Rejected', 'Shortlisted'])
    expect(opts(app('Interview', { currentRound: 1 }))).toEqual(['Interview[0,2]', 'Selected', 'Rejected'])
    // last round: only the previous round remains (a correction)
    const last = recruiterTransitions(app('Interview', { currentRound: 2 }))
    expect(last.map((o) => o.status)).toEqual(['Selected', 'Rejected', 'Interview'])
    expect(last[2]).toMatchObject({ rounds: [1], correction: true })
  })
  it('Selected → back to Interview(its round)', () => {
    expect(opts(app('Selected', { currentRound: 2 }))).toEqual(['Interview[2]'])
  })
  it('Rejected → the status it was rejected from', () => {
    const tl = (s) => [{ status: s, at: '2026-11-01' }, { status: 'Rejected', at: '2026-11-02' }]
    expect(opts(app('Rejected', { timeline: tl('Applied') }))).toEqual(['Applied'])
    expect(opts(app('Rejected', { timeline: tl('Shortlisted') }))).toEqual(['Shortlisted'])
    expect(opts(app('Rejected', { currentRound: 1, timeline: tl('Interview') }))).toEqual(['Interview[1]'])
    // unknown history → any of Applied/Shortlisted/Interview
    expect(opts(app('Rejected'))).toEqual(['Applied', 'Shortlisted', 'Interview[0,1,2]'])
  })
  it('never offers anything for Saved or Withdrawn, and never offers Saved/Withdrawn', () => {
    expect(recruiterTransitions(app('Saved'))).toEqual([])
    expect(recruiterTransitions(app('Withdrawn'))).toEqual([])
    for (const s of ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected']) {
      expect(recruiterTransitions(app(s, { currentRound: 1 })).map((o) => o.status)).not.toEqual(expect.arrayContaining(['Saved']))
      expect(recruiterTransitions(app(s, { currentRound: 1 })).map((o) => o.status)).not.toContain('Withdrawn')
    }
  })
  it('does not offer Interview when the job has no rounds', () => {
    const noRounds = { ...job, rounds: [] }
    expect(recruiterTransitions(app('Shortlisted', { job: noRounds })).map((o) => o.status)).toEqual(['Rejected', 'Applied'])
  })
})

describe('buildRecruiterUpdate', () => {
  it('requires a round for Interview and validates it', () => {
    expect(buildRecruiterUpdate(app('Shortlisted'), { status: 'Interview', round: '' }).errors.round).toBe('Choose the interview round')
    expect(buildRecruiterUpdate(app('Interview', { currentRound: 1 }), { status: 'Interview', round: '1' }).errors.round).toBe('Choose a valid round')
    expect(buildRecruiterUpdate(app('Shortlisted'), { status: 'Interview', round: '0', message: '  See you Friday  ' })).toEqual({
      body: { applicationStatus: 'Interview', round: 0, message: 'See you Friday' },
      errors: {},
    })
  })
  it('rejects invalid transitions and long messages', () => {
    expect(buildRecruiterUpdate(app('Applied'), { status: 'Selected' }).errors.status).toBeTruthy()
    expect(buildRecruiterUpdate(app('Applied'), { status: 'Shortlisted', message: 'x'.repeat(501) }).errors.message).toBeTruthy()
  })
  it('records the stopping round when rejecting from an interview and omits empty messages', () => {
    expect(buildRecruiterUpdate(app('Interview', { currentRound: 1 }), { status: 'Rejected', message: '   ' })).toEqual({ body: { applicationStatus: 'Rejected', round: 1 }, errors: {} })
    expect(buildRecruiterUpdate(app('Applied'), { status: 'Shortlisted' }).body).toEqual({ applicationStatus: 'Shortlisted' })
  })
})

describe('studentActions', () => {
  const closedJob = { ...job, deadline: new Date(NOW - 86400000).toISOString(), status: 'closed' }
  it.each([
    ['Saved', { canApply: true, canWithdraw: false, canRemove: true }],
    ['Applied', { canApply: false, canWithdraw: true, canRemove: false }],
    ['Shortlisted', { canApply: false, canWithdraw: true, canRemove: false }],
    ['Interview', { canApply: false, canWithdraw: true, canRemove: false }],
    ['Selected', { canApply: false, canWithdraw: false, canRemove: false }],
    ['Rejected', { canApply: false, canWithdraw: false, canRemove: false }],
    ['Withdrawn', { canApply: false, canWithdraw: false, canRemove: true }],
  ])('%s', (status, expected) => {
    expect(studentActions(app(status), NOW)).toMatchObject({ ...expected, applyDisabledReason: '' })
  })
  it('explains why Apply is disabled on a closed drive', () => {
    expect(studentActions(app('Saved', { job: closedJob }), NOW).applyDisabledReason).toBe('Applications for this drive are closed')
  })
})

describe('selectionSteps', () => {
  const states = (a) => selectionSteps(a).steps.map((s) => s.state)
  it('builds Applied → Shortlisted → rounds → Offer', () => {
    expect(selectionSteps(app('Applied')).steps.map((s) => s.label)).toEqual(['Applied', 'Shortlisted', ...rounds, 'Offer'])
  })
  it('highlights the current step and checks completed ones', () => {
    expect(states(app('Applied'))).toEqual(['current', 'upcoming', 'upcoming', 'upcoming', 'upcoming', 'upcoming'])
    expect(states(app('Interview', { currentRound: 1 }))).toEqual(['complete', 'complete', 'complete', 'current', 'upcoming', 'upcoming'])
    expect(states(app('Selected', { currentRound: 2 }))).toEqual(['complete', 'complete', 'complete', 'complete', 'complete', 'current'])
  })
  it('marks where a rejection stopped and greys out the rest', () => {
    expect(states(app('Rejected', { currentRound: 0 }))).toEqual(['complete', 'complete', 'stopped', 'muted', 'muted', 'muted'])
    expect(states(app('Rejected', { timeline: [{ status: 'Applied' }, { status: 'Rejected' }] }))).toEqual(['stopped', 'muted', 'muted', 'muted', 'muted', 'muted'])
  })
  it('greys everything out when withdrawn', () => {
    expect(selectionSteps(app('Withdrawn')).tone).toBe('withdrawn')
    expect(new Set(states(app('Withdrawn')))).toEqual(new Set(['muted']))
  })
})

describe('timelineActor', () => {
  it('uses `by`, falling back to the migration rule', () => {
    expect(timelineActor({ status: 'Applied', by: 'recruiter' })).toBe('recruiter')
    expect(timelineActor({ status: 'Applied' })).toBe('student')
    expect(timelineActor({ status: 'Withdrawn' })).toBe('student')
    expect(timelineActor({ status: 'Shortlisted' })).toBe('recruiter')
  })
})
