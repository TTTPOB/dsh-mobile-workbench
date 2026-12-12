import { useEffect, useState, type ReactElement } from 'react'
import { Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import { loadCredits, quotaSources, type Credits } from './credits.ts'

interface Props extends PropsLocale<'mobileWorkbench'> {
  provider: string | undefined
  close: () => void
}

const percent = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })
function localTime(ms: number): string {
  return new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

/** Mounted only after a tap. The host Modal owns focus, Escape and backdrop dismissal. */
export function CreditsDialog({ provider, t, close }: Props): ReactElement {
  const [credits, setCredits] = useState<Credits>({ state: 'creditLoading' })
  useEffect(() => loadCredits(setCredits), [])
  const windows = new Map([['monthly', t('creditMonthly')], ['weekly', t('creditWeekly')],
    ['daily', t('creditDaily')], ['rolling', t('creditRolling')]])
  return <Modal open title={t('credits')} closeLabel={t('close')} onClose={close} className="mobile-workbench-credits">
    <div data-workbench-credits aria-live="polite">
      {credits.state !== 'ready' ? <p role="status">{t(credits.state)}</p> : quotaSources(credits, provider).map(view =>
        <section key={view.id}>
          <h3>{view.name}{view.current && <small>{t('creditCurrent')}</small>}</h3>
          {view.stale && <p>{t('creditStale')}</p>}
          {view.unavailable && <p>{t('creditUnavailable')}</p>}
          {view.failure ? <p>{t(view.failure)}</p> : !view.rows.length && !view.unavailable && <p>{t('creditEmpty')}</p>}
          {view.rows.map((row, index) => <div key={index} data-credit-row>
            {row.kind === 'balance' ? <>
              <div><span>{t('creditBalance')}</span><strong>{row.total} {row.currency}</strong></div>
              {row.granted !== undefined && <small>{t('creditGranted')} {row.granted} {row.currency}</small>}
              {row.toppedUp !== undefined && <small>{t('creditTopUp')} {row.toppedUp} {row.currency}</small>}
            </> : <>
              {row.kind === 'usage' ? <>
                <div><span>{windows.get(row.window) ?? row.window}</span>
                  {row.percent !== undefined && <strong>{t('creditUsed')} {percent.format(row.percent)}%</strong>}
                </div>
                {row.percent !== undefined && <>
                  <progress value={row.percent} max={100} aria-label={t('creditUsed')} />
                  <small>{t('creditRemaining')} {percent.format(100 - row.percent)}%</small>
                </>}
              </> : <div><span>{row.label || t('creditMetric')}</span>
                <strong>{row.value ?? '—'}{row.total !== undefined && ' / ' + row.total} {row.unit}</strong>
              </div>}
              {row.resetsAt !== undefined && <small>{t('creditResets')} {localTime(row.resetsAt)}</small>}
            </>}
          </div>)}
          {view.fetchedAt !== undefined && <small>{t('creditUpdated')} {localTime(view.fetchedAt)}</small>}
        </section>)}
    </div>
  </Modal>
}
