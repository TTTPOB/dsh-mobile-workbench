import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as nextTurn } from 'node:timers/promises'
import { loadCredits, parseCredits, quotaSources, type Credits } from '../src/client/workbench/credits.ts'

test('provider bindings choose the current source without treating the failing default as authoritative', () => {
  const reset = '2027-01-02T03:04:05Z'
  const snapshot = parseCredits({
    ok: false, provider: 'default', providerQuotaMap: { ' Vendor ': 'limits' },
    views: {
      default: { ok: false, error: 'private diagnostic', errorKind: 'quota-timeout' },
      limits: { ok: true, name: 'Plan A', kind: 'usage', stale: true, error: 'private diagnostic', usage: {
        monthly: { percent: 0, resetsAt: reset }, weekly: { percent: null }, daily: { percent: 61.5, resetsAt: 'invalid' },
      } },
    },
  })
  assert.equal(snapshot.state, 'ready')
  const [plan, failed] = quotaSources(snapshot, 'VENDOR')
  assert.ok(plan.current && plan.stale)
  assert.deepEqual(plan.rows, [
    { kind: 'usage', window: 'monthly', percent: 0, resetsAt: Date.parse(reset) },
    { kind: 'usage', window: 'daily', percent: 61.5 },
  ])
  assert.equal(failed.failure, 'creditTimeout')
  assert.equal(onlyCurrent('other'), undefined)
  assert.doesNotMatch(JSON.stringify(snapshot), /private diagnostic/)
  function onlyCurrent(provider: string) { return quotaSources(snapshot, provider).find(view => view.current) }
})

test('balances preserve currency and real zeroes while metrics retain original units and missing amounts', () => {
  const snapshot = parseCredits({ views: {
    wallet: { ok: true, kind: 'balance', balances: [{ total: null }, { total: 0, currency: 'USD', granted: 0 }, { total: 12, currency: 'CNY' }] },
    calls: { ok: true, kind: 'metric', metrics: [{ label: 'Daily', unit: 'requests', value: 7, total: 20 }, { unit: 'GB', total: 4 }] },
  } })
  assert.equal(snapshot.state, 'ready')
  assert.deepEqual(snapshot.views[0].rows, [{ kind: 'balance', total: 0, currency: 'USD', granted: 0 }, { kind: 'balance', total: 12, currency: 'CNY' }])
  assert.deepEqual(snapshot.views[1].rows, [{ kind: 'metric', label: 'Daily', unit: 'requests', value: 7, total: 20 }, { kind: 'metric', label: '', unit: 'GB', total: 4 }])
})

test('an immediate remount reads the cache once and passes no refresh or credential parameters', async () => {
  const calls: Request[] = []
  const mock: typeof fetch = async (url, init) => {
    calls.push(new Request(new URL(String(url), 'https://workbench.test'), init))
    return Response.json({ views: {} })
  }
  const received: Credits[] = []
  loadCredits(result => received.push(result), mock)()
  const stop = loadCredits(result => received.push(result), mock)
  await nextTurn()
  stop()
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://workbench.test/query-credits')
  assert.equal(calls[0].method, 'GET')
  assert.equal(calls[0].headers.has('authorization'), false)
  assert.deepEqual(received, [{ state: 'creditEmpty' }])
})

test('closing aborts a pending read and suppresses a late completion even if fetch ignores abort', async () => {
  const pending = Promise.withResolvers<Response>()
  let signal: AbortSignal | undefined
  const received: Credits[] = []
  const close = loadCredits(value => received.push(value), async (_, init) => {
    signal = init?.signal ?? undefined
    return pending.promise
  })
  await nextTurn()
  close()
  assert.equal(signal?.aborted, true)
  pending.resolve(Response.json({ views: {} }))
  await nextTurn()
  assert.deepEqual(received, [])
})

test('absent, unauthorized and failed endpoints never expose server diagnostics', async () => {
  for (const [response, expected] of [
    [new Response('', { status: 404 }), 'creditAbsent'],
    [new Response('<html>shell</html>'), 'creditAbsent'],
    [new Response('', { status: 403 }), 'creditAccess'],
    [new Response('private diagnostic', { status: 500 }), 'creditFailed'],
    [new Response('invalid', { headers: { 'content-type': 'application/json' } }), 'creditFailed'],
  ] as const) {
    const value = await new Promise<Credits>(resolve => loadCredits(resolve, async () => response))
    assert.deepEqual(value, { state: expected })
  }
})
