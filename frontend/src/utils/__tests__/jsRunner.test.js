import { describe, expect, it, vi } from 'vitest'
import { WORKER_SOURCE, formatValue, runJavaScript, workerMain } from '../jsRunner'
import { CODE_LANGUAGES, isRunnable, starterTemplate, toIdentifier } from '../codeTemplates'

/** In-process stand-in for a Worker: runs workerMain against a fake global scope. */
class FakeWorker {
  constructor() {
    this.terminated = false
    this.scope = {
      postMessage: (data) => {
        if (!this.terminated) this.onmessage?.({ data })
      },
      fetch: () => 'network!',
      XMLHttpRequest: function XHR() {},
      WebSocket: function WS() {},
      importScripts: () => {},
    }
    workerMain(this.scope, formatValue)
  }
  postMessage(data) {
    this.scope.onmessage({ data })
  }
  terminate() {
    this.terminated = true
  }
}

const run = (code, opts) => runJavaScript(code, { createWorker: () => new FakeWorker(), ...opts })

describe('formatValue', () => {
  it('formats primitives, collections and errors readably', () => {
    expect(formatValue('hi')).toBe('hi')
    expect(formatValue('hi', true)).toBe('"hi"')
    expect(formatValue([1, 'a', null, undefined])).toBe('[1, "a", null, undefined]')
    expect(formatValue({ a: 1, 'b-c': [true] })).toBe('{ a: 1, "b-c": [true] }')
    expect(formatValue(new Map([['k', 1]]))).toBe('Map(1) { "k" => 1 }')
    expect(formatValue(new Set([1, 2]))).toBe('Set(2) { 1, 2 }')
    expect(formatValue(10n)).toBe('10n')
    expect(formatValue(function add() {})).toBe('[Function: add]')
    expect(formatValue(new TypeError('bad'))).toBe('TypeError: bad')
  })
  it('survives cycles and deep nesting', () => {
    const o = { name: 'loop' }
    o.self = o
    expect(formatValue(o)).toBe('{ name: "loop", self: [Circular] }')
    expect(formatValue({ a: { b: { c: { d: { e: 1 } } } } })).toBe('{ a: { b: { c: { d: [Object] } } } }')
  })
})

describe('workerMain', () => {
  it('neutralises network access on the worker scope before running code', () => {
    const w = new FakeWorker()
    expect(() => w.scope.fetch('https://example.com')).toThrow(/disabled/)
    expect(() => new w.scope.XMLHttpRequest()).toThrow(/disabled/)
    expect(() => w.scope.importScripts('x.js')).toThrow(/disabled/)
    expect(() => w.scope.postMessage({ type: 'done', ok: true })).toThrow(/disabled/)
  })

  it('posts console output, then a done message with the return value', async () => {
    const posts = []
    const scope = { postMessage: (d) => posts.push(d) }
    workerMain(scope, formatValue)
    await scope.onmessage({ data: { code: 'console.log("sum", 1 + 2, { a: [1] }); console.warn("careful"); return [1, 2]' } })
    expect(posts[0]).toEqual({ type: 'log', level: 'log', text: 'sum 3 { a: [1] }' })
    expect(posts[1]).toEqual({ type: 'log', level: 'warn', text: 'careful' })
    expect(posts[2]).toMatchObject({ type: 'done', ok: true, hasResult: true, result: '[1, 2]' })
  })
})

describe('runJavaScript', () => {
  it('captures logs and the result', async () => {
    const res = await run('function twoSum(a, b) { return a + b }\nconsole.log(twoSum(2, 3))\nreturn "ok"')
    expect(res.logs).toEqual([{ level: 'log', text: '5' }])
    expect(res).toMatchObject({ hasResult: true, result: '"ok"', timedOut: false })
    expect(res.error).toBeUndefined()
  })

  it('awaits a returned promise', async () => {
    const res = await run('return Promise.resolve(42)')
    expect(res.result).toBe('42')
  })

  it('reports uncaught errors with the line number', async () => {
    const res = await run('const a = 1\nconsole.log(a)\nnull.boom')
    expect(res.logs).toHaveLength(1)
    expect(res.error).toMatchObject({ name: 'TypeError', line: 3 })
  })

  it('reports syntax errors', async () => {
    const res = await run('function (')
    expect(res.error.name).toBe('SyntaxError')
  })

  it('terminates the worker after the time limit', async () => {
    const terminate = vi.fn()
    const silent = { postMessage: () => {}, terminate, onmessage: null }
    const res = await runJavaScript('while (true) {}', { createWorker: () => silent, timeoutMs: 30 })
    expect(res.timedOut).toBe(true)
    expect(res.error.message).toMatch(/time limit exceeded/i)
    expect(terminate).toHaveBeenCalled()
  })

  it('fails gracefully when workers are unavailable', async () => {
    const res = await runJavaScript('1', {
      createWorker: () => {
        throw new Error('no workers')
      },
    })
    expect(res.error.message).toBe('no workers')
  })

  it('builds a self-contained worker script', () => {
    expect(WORKER_SOURCE).toContain('(self, formatValue)')
    // the generated source must parse
    expect(() => new Function(WORKER_SOURCE.replace('(self, formatValue)', '({ postMessage() {} }, formatValue)'))).not.toThrow()
  })
})

describe('codeTemplates', () => {
  it('only JavaScript is runnable', () => {
    expect(CODE_LANGUAGES.map((l) => l.value)).toEqual(['javascript', 'python', 'java', 'cpp'])
    expect(isRunnable('javascript')).toBe(true)
    expect(isRunnable('python')).toBe(false)
  })
  it('makes valid identifiers from titles', () => {
    expect(toIdentifier('Two Sum')).toBe('twoSum')
    expect(toIdentifier('3Sum Closest')).toBe('solve3sumClosest')
    expect(toIdentifier('')).toBe('solve')
  })
  it('puts the title in a comment and a function stub in each template', () => {
    expect(starterTemplate('javascript', 'Two Sum')).toMatch(/^\/\/ Two Sum\n[\s\S]*function twoSum\(nums\)/)
    expect(starterTemplate('python', 'Two Sum')).toMatch(/^# Two Sum\n[\s\S]*def two_sum\(nums\):/)
    expect(starterTemplate('java', 'Two Sum')).toContain('public int twoSum(int[] nums)')
    expect(starterTemplate('cpp', 'Two Sum')).toContain('int twoSum(vector<int>& nums)')
    // the JS template actually runs
    expect(() => new Function(starterTemplate('javascript', 'Two */ Sum'))).not.toThrow()
  })
})
