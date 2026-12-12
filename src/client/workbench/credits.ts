/** Only display fields from the optional Credits cache reach the mobile view. */
type Row =
  | { kind: 'balance'; currency: string; total: number; granted?: number; toppedUp?: number }
  | { kind: 'usage'; window: string; percent?: number; resetsAt?: number }
  | { kind: 'metric'; label: string; value?: number; total?: number; unit: string; resetsAt?: number }

export interface QuotaView {
  id: string
  name: string
  rows: Row[]
  stale: boolean
  unavailable: boolean
  fetchedAt?: number
  failure?: 'creditSignIn' | 'creditMissing' | 'creditTimeout' | 'creditFailed'
}

export type Credits = { state: 'ready'; views: QuotaView[]; bindings: Map<string, string> }
  | { state: 'creditLoading' | 'creditAbsent' | 'creditAccess' | 'creditEmpty' | 'creditFailed' }

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}
function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}
function timestamp(value: unknown): { resetsAt?: number } {
  const time = Date.parse(text(value))
  return Number.isFinite(time) ? { resetsAt: time } : {}
}

function rowsOf(view: Record<string, unknown>): Row[] {
  const rows: Row[] = []
  if (view.kind === 'balance' && Array.isArray(view.balances)) {
    for (const wallet of view.balances) {
      if (!record(wallet) || !finite(wallet.total)) continue
      rows.push({ kind: 'balance', currency: text(wallet.currency), total: wallet.total,
        ...finite(wallet.granted) ? { granted: wallet.granted } : {},
        ...finite(wallet.toppedUp) ? { toppedUp: wallet.toppedUp } : {} })
    }
  } else if (view.kind === 'usage' && record(view.usage)) {
    for (const [window, item] of Object.entries(view.usage)) {
      if (!record(item)) continue
      const reset = timestamp(item.resetsAt)
      const percent = item.percent
      if (finite(percent) && percent >= 0 && percent <= 100) rows.push({ kind: 'usage', window, percent, ...reset })
      else if (reset.resetsAt !== undefined) rows.push({ kind: 'usage', window, ...reset })
    }
  } else if (view.kind === 'metric' && Array.isArray(view.metrics)) {
    for (const item of view.metrics) {
      if (!record(item)) continue
      const reset = timestamp(item.resetsAt)
      if (!finite(item.value) && !finite(item.total) && reset.resetsAt === undefined) continue
      rows.push({ kind: 'metric', label: text(item.label) || text(item.key), unit: text(item.unit), ...reset,
        ...finite(item.value) ? { value: item.value } : {}, ...finite(item.total) ? { total: item.total } : {} })
    }
  }
  return rows
}

function failureOf(view: Record<string, unknown>): NonNullable<QuotaView['failure']> {
  if (view.error === 'deepseek-account-signed-out') return 'creditSignIn'
  if (view.errorKind === 'api-key-missing' || view.errorKind === 'quota-credential-missing') return 'creditMissing'
  if (view.errorKind === 'quota-timeout') return 'creditTimeout'
  return 'creditFailed'
}

/** Top-level ok describes only the default adapter; other sources can still be healthy. */
export function parseCredits(payload: unknown): Credits {
  if (!record(payload) || !record(payload.views)) return { state: 'creditEmpty' }
  const bindings = new Map<string, string>()
  if (record(payload.providerQuotaMap)) {
    for (const [provider, id] of Object.entries(payload.providerQuotaMap)) {
      if (text(id)) bindings.set(provider.trim().toLowerCase(), text(id))
    }
  }
  const views: QuotaView[] = []
  for (const [id, view] of Object.entries(payload.views)) {
    if (!record(view) || typeof view.ok !== 'boolean') continue
    views.push({ id, name: text(view.name) || id, stale: view.stale === true, unavailable: view.isAvailable === false,
      rows: view.ok ? rowsOf(view) : [], ...view.ok ? {} : { failure: failureOf(view) },
      ...finite(view.fetchedAt) && view.fetchedAt > 0 ? { fetchedAt: view.fetchedAt } : {} })
  }
  return views.length ? { state: 'ready', views, bindings } : { state: 'creditEmpty' }
}

/** Order the current provider first only when Credits explicitly maps it. */
export function quotaSources(credits: Extract<Credits, { state: 'ready' }>, provider?: string): (QuotaView & { current: boolean })[] {
  const selected = provider ? credits.bindings.get(provider.trim().toLowerCase()) : undefined
  return credits.views.map(view => ({ ...view, current: view.id === selected }))
    .sort((a, b) => Number(b.current) - Number(a.current))
}

/** One same-origin cache read per opening; never ask the service to refresh a provider. */
export function loadCredits(publish: (credits: Credits) => void, request: typeof fetch = fetch): () => void {
  const controller = new AbortController()
  const { signal } = controller
  // A React development remount disposes the first effect before this microtask.
  queueMicrotask(async () => {
    if (signal.aborted) return
    let result: Credits
    try {
      const response = await request('/query-credits', {
        signal, credentials: 'same-origin', cache: 'no-store', redirect: 'manual', headers: { accept: 'application/json' },
      })
      if (response.status === 401 || response.status === 403 || response.type === 'opaqueredirect') result = { state: 'creditAccess' }
      else if (response.status === 404) result = { state: 'creditAbsent' }
      else if (!response.ok) result = { state: 'creditFailed' }
      else if (!response.headers.get('content-type')?.includes('application/json')) result = { state: 'creditAbsent' }
      else result = parseCredits(await response.json())
    } catch {
      // Network and parse errors may contain sensitive response text.
      result = { state: 'creditFailed' }
    }
    if (!signal.aborted) publish(result)
  })
  return () => controller.abort()
}
