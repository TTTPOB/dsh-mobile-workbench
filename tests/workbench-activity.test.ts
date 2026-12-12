import assert from 'node:assert/strict'
import { test } from 'node:test'
import { jobRatio, openJobPanel, visibleTasks } from '../src/client/workbench/activity.ts'

test('job counts retain completed rows, and shared tasks exclude deleted entries', () => {
  assert.equal(jobRatio([]), undefined)
  assert.equal(jobRatio([{ status: 'running' }, { status: 'completed' }]), '1/2')
  assert.equal(jobRatio([{ status: 'failed' }]), '0/1')
  const tasks = [{ status: 'completed' }, { status: 'deleted' }, { status: 'pending' }]
  assert.deepEqual(visibleTasks({ enabled: false, tasks }), [])
  assert.deepEqual(visibleTasks({ enabled: true, tasks }), [tasks[0], tasks[2]])
})

test('job action returns to Chat before opening the owned session panel and revealing collapsed jobs', async t => {
  const calls: string[] = []
  const attrs = new Map([['aria-disabled', 'true']])
  const button = { getAttribute: (key: string) => attrs.get(key), click() {
    calls.push('open')
    attrs.set('aria-expanded', 'true')
    attrs.set('aria-controls', 'panel')
  } }
  let collapsed = true
  const section = {
    querySelector: () => collapsed && { click() { calls.push('expand'); collapsed = false } } || null,
    scrollIntoView() { calls.push('scroll') },
  }
  const header = { querySelector: () => button, ownerDocument: { getElementById: (id: string) => id === 'panel'
    ? { querySelector: (selector: string) => selector.includes('background-jobs') ? section : null } : null } }
  let frame!: () => void
  Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, value: (run: () => void) => { frame = run; return 1 } })
  t.after(() => { Reflect.deleteProperty(globalThis, 'requestAnimationFrame') })
  for (let i = 0; i < 2; i++) {
    openJobPanel(header as Element, () => { calls.push('chat'); attrs.delete('aria-disabled') })
    frame()
    await Promise.resolve()
  }
  assert.deepEqual(calls, ['chat', 'open', 'expand', 'scroll', 'scroll'])
})
