import { describe, expect, it } from 'vitest'
import { getNextSteps, prepActionsForRound, roundKind } from '../nextSteps'

const NOW = new Date('2026-12-02T10:00:00Z').getTime()
const inDays = (n) => new Date(NOW + n * 86400000).toISOString()
const rounds = ['Online assessment', 'Technical interview', 'HR interview']
const job = (extra = {}) => ({ _id: 'j1', company: 'Northwind Labs', title: 'SDE Intern', rounds, deadline: inDays(20), status: 'open', ...extra })
const app = (applicationStatus, extra = {}) => ({ _id: 'a1', applicationStatus, currentRound: null, ...extra })
const links = (r) => r.actions.filter((a) => a.to).map((a) => a.to)
const actions = (r) => r.actions.filter((a) => a.action).map((a) => a.action)

describe('roundKind', () => {
  it.each([
    ['Online assessment', 'assessment'],
    ['Aptitude test', 'assessment'],
    ['OA', 'assessment'],
    ['Coding round', 'technical'],
    ['Online coding assessment', 'technical'],
    ['Technical interview', 'technical'],
    ['System design', 'technical'],
    ['HR interview', 'hr'],
    ['Managerial round', 'hr'],
    ['Group discussion', 'gd'],
    ['Founder chat', 'general'],
  ])('%s → %s', (name, kind) => expect(roundKind(name)).toBe(kind))

  it('maps rounds to prep links', () => {
    expect(prepActionsForRound('Aptitude test')[0].to).toBe('/student/practice')
    expect(prepActionsForRound('Technical interview')[0].to).toBe('/student/dsa')
    expect(prepActionsForRound('HR interview').map((a) => a.to)).toEqual(['/student/interview'])
  })
})

describe('getNextSteps', () => {
  it('not tracked + open → apply or save', () => {
    const r = getNextSteps(null, job(), NOW)
    expect(r.tone).toBe('info')
    expect(r.title).toBe('Interested in this role?')
    expect(actions(r)).toEqual(['apply', 'save'])
  })

  it('not tracked + closing within 3 days → warning', () => {
    const r = getNextSteps(null, job({ deadline: inDays(2) }), NOW)
    expect(r.tone).toBe('warning')
    expect(r.title).toBe('Apply soon — closes in 2 days')
    expect(actions(r)).toEqual(['apply', 'save'])
  })

  it('not tracked + closed → browse open drives', () => {
    const r = getNextSteps(null, job({ deadline: inDays(-1), status: 'closed' }), NOW)
    expect(r.tone).toBe('neutral')
    expect(r.title).toBe('Applications are closed')
    expect(actions(r)).toEqual([])
    expect(links(r)).toEqual(['/student/jobs'])
  })

  it('Saved with a far deadline → apply', () => {
    const r = getNextSteps(app('Saved'), job(), NOW)
    expect(r.tone).toBe('info')
    expect(r.title).toBe("You haven't applied yet")
    expect(actions(r)).toEqual(['apply'])
  })

  it('Saved closing within 3 days → urgent apply', () => {
    const r = getNextSteps(app('Saved'), job({ deadline: inDays(3) }), NOW)
    expect(r.tone).toBe('warning')
    expect(r.title).toBe('Apply before it closes — closes in 3 days')
    expect(getNextSteps(app('Saved'), job({ deadline: inDays(1) }), NOW).title).toBe('Apply before it closes — closes in 1 day')
  })

  it('Saved but the drive closed → remove or browse', () => {
    const r = getNextSteps(app('Saved'), job({ deadline: inDays(-2), status: 'closed' }), NOW)
    expect(r.tone).toBe('neutral')
    expect(actions(r)).toEqual(['remove'])
    expect(links(r)).toEqual(['/student/jobs'])
  })

  it('Applied → awaiting shortlist, prep for the first round', () => {
    const r = getNextSteps(app('Applied'), job(), NOW)
    expect(r.title).toBe('Application submitted — awaiting shortlist')
    expect(r.description).toContain('Online assessment')
    expect(links(r)).toEqual(['/student/practice', '/student/dsa'])
    // a coding first round points at DSA
    expect(links(getNextSteps(app('Applied'), job({ rounds: ['Coding round'] }), NOW))[0]).toBe('/student/dsa')
    // no rounds published → generic practice + DSA
    expect(links(getNextSteps(app('Applied'), job({ rounds: [] }), NOW))).toEqual(['/student/practice', '/student/dsa'])
  })

  it('Shortlisted → prepare for rounds[0]', () => {
    const r = getNextSteps(app('Shortlisted'), job(), NOW)
    expect(r.tone).toBe('success')
    expect(r.title).toBe('You\'re shortlisted — prepare for Online assessment')
    expect(links(r)[0]).toBe('/student/practice')
    const hr = getNextSteps(app('Shortlisted'), job({ rounds: ['HR interview'] }), NOW)
    expect(links(hr)).toEqual(['/student/interview'])
  })

  it('Interview at round i → prepare for rounds[i] and mention what is next', () => {
    const r = getNextSteps(app('Interview', { currentRound: 1 }), job(), NOW)
    expect(r.title).toBe('Up next: Technical interview')
    expect(r.description).toContain('Round 2 of 3')
    expect(r.description).toContain('After this comes HR interview')
    expect(links(r)[0]).toBe('/student/dsa')
    const last = getNextSteps(app('Interview', { currentRound: 2 }), job(), NOW)
    expect(last.title).toBe('Up next: HR interview')
    expect(last.description).toContain('final round')
    expect(links(last)).toEqual(['/student/interview'])
  })

  it('Selected → congratulations with clearly-sample offer steps', () => {
    const r = getNextSteps(app('Selected', { currentRound: 2 }), job(), NOW)
    expect(r.tone).toBe('success')
    expect(r.title).toMatch(/congratulations/i)
    expect(r.description).toMatch(/sample/i)
  })

  it('Rejected → encouraging, links to other open jobs and names the stopping round', () => {
    const r = getNextSteps(app('Rejected', { currentRound: 1 }), job(), NOW)
    expect(r.tone).toBe('danger')
    expect(r.title).toBe('Not selected this time')
    expect(r.description).toContain('stopped at Technical interview')
    expect(links(r)).toEqual(['/student/jobs', '/student/dsa'])
    expect(links(getNextSteps(app('Rejected'), job(), NOW))).toEqual(['/student/jobs', '/student/practice'])
  })

  it('Withdrawn → remove or browse', () => {
    const r = getNextSteps(app('Withdrawn'), job(), NOW)
    expect(r.tone).toBe('neutral')
    expect(r.title).toBe('You withdrew this application')
    expect(actions(r)).toEqual(['remove'])
  })

  it('accepts the job embedded in the application and legacy resource rows', () => {
    expect(getNextSteps({ ...app('Applied'), job: job() }, null, NOW).title).toBe('Application submitted — awaiting shortlist')
    expect(getNextSteps({ ...app('Saved'), job: null, resource: { companyName: 'Acme' } }, null, NOW).title).toBe('Prep resource entry')
  })
})
