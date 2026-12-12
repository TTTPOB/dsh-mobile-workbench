import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Context } from '@deepseek-ai/cordis'
import type { MenuContribution } from '@deepseek-ai/dsh-client-ui-context-menu/client'
import { installWorkbenchSessionMenu } from '../src/client/workbench/session-menu.ts'

test('native header contribution follows the captured child, cancellation, clipboard failures and breakpoint disposal', async t => {
  let entry: MenuContribution<'sessionHeader'> | undefined
  let dispose!: () => void
  let resize!: () => void
  const copied: string[] = []
  const notices: string[] = []
  const media = { matches: false, addEventListener(_name: string, cb: () => void) { resize = cb }, removeEventListener() {} }
  const clipboard = { async writeText(value: string) { copied.push(value) } }
  for (const [key, value] of Object.entries({ window: { matchMedia: () => media }, navigator: { clipboard } })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => { if (previous) Object.defineProperty(globalThis, key, previous); else Reflect.deleteProperty(globalThis, key) })
  }
  const ctx = {
    inject(_deps: string[], run: (ctx: Context) => void) { run(ctx) },
    effect(install: () => () => void) { dispose = install() },
    locale: { bind: () => (key: string, params?: { name: string }) => params?.name ?? key },
    sessions: { list: { getSnapshot: () => ({ byId: { child: { projectionValues: { agentPreset: 'child-mode' } } } }) } },
    contextMenus: {
      register(item: typeof entry) { entry = item; return () => { entry = undefined } },
      notify(text: string) { notices.push(text) },
    },
  } as Context
  installWorkbenchSessionMenu(ctx, async id => id ?? 'unavailable')
  const current = () => entry
  assert.equal(current(), undefined)
  media.matches = true
  resize()
  const menu = current()!
  const target = { sessionId: 'child' }
  const items = await menu.resolve(target, new AbortController().signal)
  assert.equal(items.find(item => item.disabled)?.label, 'child-mode')
  const copy = items.find(item => item.run)!
  await copy.run!()
  assert.deepEqual(copied, ['child'])
  assert.deepEqual(notices, ['copySessionIdSuccess'])
  clipboard.writeText = async () => { throw new Error('denied') }
  await assert.rejects(async () => copy.run!(), /denied/)
  assert.equal(notices.length, 1)
  assert.deepEqual(await menu.resolve(target, AbortSignal.abort()), [])
  media.matches = false
  resize()
  assert.equal(current(), undefined)
  media.matches = true
  resize()
  assert.ok(current())
  dispose()
  assert.equal(current(), undefined)
})
