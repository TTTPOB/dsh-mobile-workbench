import type {} from '@deepseek-ai/dsh-agent-team/client'
import { openJobPanel, visibleTasks, jobRatio } from './activity.ts'
import { CreditsDialog } from './CreditsDialog.tsx'
import { AgentCards, type AgentCardLabel, type OpenAgentCard } from './AgentCards.tsx'
import type { IJobs } from '@deepseek-ai/dsh-api-job-controller/client'
import { useEffect, useId, useRef, useState, type ReactElement } from 'react'
import { createPortal } from 'react-dom'
import { IconLayersOutlineRegular, MenuSurface, Modal, StateDot } from '@deepseek-ai/dsh-client-ui-primitives'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import { contextPercent, pressureLabel } from './stats.ts'
import { WorkbenchStatsDetails } from './WorkbenchStatsDetails.tsx'
import type { StatsTranslate } from './stats-locales.ts'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { destinationAvailable, resolveDestination, type NavigationEvidence, type WorkbenchDestination, type WorkbenchView } from './navigation.ts'

export interface WorkbenchSnapshot extends NavigationEvidence {
  mobile: boolean
}
export interface WorkbenchInjected {
  tStats: StatsTranslate
  resolvePreset: (id: string | undefined) => Promise<string>
  hooks: {
    jobs: Pick<IJobs['state'], 'getSnapshot' | 'subscribe'>
    workbench: {
      getSnapshot: () => WorkbenchSnapshot
      subscribe: (listener: () => void) => () => void
    }
  }
  activate: (destination: WorkbenchDestination) => void
  selectView: (view: WorkbenchView) => void
  returnParent: () => void
  openAgentCard: OpenAgentCard
  teamLabel: (key: string) => string
  agentCardLabel: AgentCardLabel
}
type Props = PropsRuntime<'shell.overlay'> & InjectFace<WorkbenchInjected> & PropsLocale<'mobileWorkbench'>
type AgentProps = PropsRuntime<'conversation.session.header.actions'> & InjectFace<WorkbenchInjected> & PropsLocale<'mobileWorkbench'>
const destinations: readonly WorkbenchDestination[] = ['sessions', 'session', 'files']
const views: readonly WorkbenchView[] = ['chat', 'trajectory']
const paths: Record<WorkbenchDestination, string> = {
  sessions: 'M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1',
  session: 'M4 4h16v12H9l-5 4V4Z',
  files: 'M3 6h7l2 2h9v12H3V6Z',
}

/** Render page navigation without owning the native page trees. */
export function WorkbenchNav({ useWorkbench, activate, t }: Props): ReactElement | null {
  const state = useWorkbench(value => value)
  if (!state.mobile) return null
  const selected = resolveDestination(state)
  return (
    <nav data-mobile-workbench="navigation" aria-label={t('navigation')}>
      {destinations.map(destination => {
        const available = destinationAvailable(destination, state)
        const label = t(destination)
        return (
          <button key={destination} type="button" data-workbench-destination={destination}
            aria-current={!state.managementOpen && selected === destination ? 'page' : undefined}
            aria-label={available ? label : label + ' · ' + t('unavailable')}
            title={available ? label : t('unavailable')} disabled={!available}
            onClick={() => { activate(destination) }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={paths[destination]} />
            </svg>
            <span>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}

/** Header content uses public session summaries and session-bound projections. */
export function WorkbenchAgents({ useWorkbench, useJobs, useSessions, useProjection, sessionId, selectView, returnParent, openAgentCard, agentCardLabel, teamLabel, resolvePreset, t, tStats }: AgentProps): ReactElement | null {
  const state = useWorkbench(value => value)
  const jobCount = useJobs(snapshot => jobRatio(snapshot.rows[sessionId]))
  const [overlay, setOverlay] = useState<'info' | 'stats' | 'agents' | 'credits' | null>(null)
  const agentList = useSessions(value => overlay === 'agents' ? value : undefined)
  const team = agentList?.projectionsBySession[sessionId]?.values.agentTeam
  const tasks = visibleTasks(team)
  const agentTree = useRef<HTMLDivElement>(null)
  const jobsFrame = useRef<number | undefined>(undefined)
  useEffect(() => () => {
    if (jobsFrame.current !== undefined) cancelAnimationFrame(jobsFrame.current)
  }, [sessionId, state.mobile])
  const summary = useSessions(value => sessionId ? value.byId[sessionId] : undefined)
  const parent = useSessions(value => summary?.parentId ? value.byId[summary.parentId] : undefined)
  const selection = useProjection('modelSelection')
  const pressure = useProjection('contextPressure')
  const breakdown = useProjection('contextBreakdown')
  const activity = useProjection('sessionStats')
  const usage = useProjection('tokenUsage')
  const title = summary?.displayTitle ?? sessionId ?? ''
  const preset = (summary?.projectionValues as { agentPreset?: string } | undefined)?.agentPreset
  const unavailable = t('modeUnavailable')
  const [resolvedMode, setResolvedMode] = useState<{ session: typeof sessionId; preset: typeof preset; locale: string; name: string }>()
  const mode = resolvedMode?.session === sessionId && resolvedMode?.preset === preset && resolvedMode?.locale === unavailable ? resolvedMode.name : unavailable
  useEffect(() => {
    if (overlay !== 'info') return
    let active = true
    void resolvePreset(preset).then(name => { if (active) setResolvedMode({ session: sessionId, preset, locale: unavailable, name }) })
    return () => { active = false }
  }, [overlay, sessionId, preset, unavailable, resolvePreset])
  const statsRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const statsOpen = overlay === 'stats' && state.mobile
  const anchorName = `--mobile-workbench-stats-${panelId.replaceAll(':', '')}`
  const closeStats = (): void => { setOverlay(null); statsRef.current?.focus({ preventScroll: true }) }
  useEffect(() => { setOverlay(null) }, [sessionId, state.mobile])
  useEffect(() => {
    if (overlay !== 'agents') return
    const frame = requestAnimationFrame(() => agentTree.current?.querySelector<HTMLElement>('[data-agent-card]:not([aria-disabled="true"])')?.focus())
    return () => cancelAnimationFrame(frame)
  }, [overlay])
  useEffect(() => {
    if (!statsOpen) return
    const outside = (event: PointerEvent): void => {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target) && !statsRef.current?.contains(event.target)) { event.preventDefault(); closeStats() }
    }
    const escape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); closeStats() }
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('keydown', escape, true)
    }
  }, [statsOpen])
  if (!state.mobile) return null
  const counts = state.agentCountsState === 'ready'
    ? state.agentActiveCount + '/' + state.agentTotalCount
    : t(state.agentCountsState === 'unavailable' ? 'unavailable' : 'loading')
  const percent = contextPercent(pressure)
  return <>
    <div data-workbench-header-main>
      {summary?.parentId && <button type="button" data-mobile-workbench="parent" data-workbench-context-control
        aria-label={t('parentSession') + ' · ' + (parent?.displayTitle ?? summary.parentId)} onClick={returnParent}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m10 5-7 7 7 7M3 12h18" /></svg>
      </button>}
      <button type="button" data-workbench-title-info data-workbench-context-control
        aria-label={title + ' · ' + t('viewSessionInfo')} aria-haspopup="dialog" aria-expanded={overlay === 'info'}
        onClick={event => { event.currentTarget.focus({ preventScroll: true }); setOverlay('info') }}><span>{title}</span></button>
      <button ref={statsRef} type="button" data-mobile-workbench="stats" data-workbench-context-control style={{ anchorName }}
        aria-label={t('statistics') + ' · ' + pressureLabel(pressure)} aria-haspopup="dialog" aria-expanded={statsOpen} aria-controls={statsOpen ? panelId : undefined}
        onClick={() => { if (statsOpen) closeStats(); else { setOverlay('stats') } }}>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" opacity=".2" strokeWidth="2" />
          {percent !== undefined && <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" pathLength="100" strokeDasharray={Math.min(100, Math.max(0, percent)) + ' 100'} transform="rotate(-90 12 12)" />}</svg>
        <span>{pressureLabel(pressure)}</span>
      </button>
      <button type="button" data-mobile-workbench="credits" data-workbench-context-control
        aria-label={t('credits')} title={t('credits')} aria-haspopup="dialog" aria-expanded={overlay === 'credits'}
        onClick={event => { event.currentTarget.focus({ preventScroll: true }); setOverlay('credits') }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="M21 10h-6a2 2 0 0 0 0 4h6M6 8h4" strokeLinecap="round" />
        </svg>
      </button>
    </div>
    {overlay === 'credits' && <CreditsDialog t={t} provider={selection?.next?.provider ?? selection?.lastUsed?.provider} close={() => setOverlay(null)} />}
    <div data-workbench-header-secondary>
      <div data-mobile-workbench="views" role="tablist" aria-label={t('sessionView')}>
        {views.map(view => <button key={view} type="button" role="tab" data-workbench-context-control data-workbench-view={view}
          aria-selected={state.selectedView === view} disabled={view === 'chat' ? !state.hasChat : !state.hasTrajectory}
          onClick={() => { selectView(view) }}>{t(view)}</button>)}
      </div>
      {jobCount && <button type="button" data-workbench-context-control data-workbench-job-count={jobCount}
        aria-label={t('jobs') + ' · ' + jobCount} onClick={event => {
          const header = event.currentTarget.closest('header')
          if (!header) return
          if (jobsFrame.current !== undefined) cancelAnimationFrame(jobsFrame.current)
          jobsFrame.current = openJobPanel(header, () => selectView('chat'))
        }}>
        {jobCount.startsWith('0/') ? <IconLayersOutlineRegular size={16} /> : <StateDot state="ongoing" />}
      </button>}
      <button type="button" data-mobile-workbench="agents" data-workbench-context-control
        aria-label={t('agentCatalog') + ' · ' + counts} title={state.agentTotalCount === 0 ? t('emptyAgents') : t('agentCatalog')}
        aria-haspopup="dialog" aria-expanded={overlay === 'agents'}
        onKeyDown={event => {
          if (event.key === 'ArrowDown') { event.preventDefault(); setOverlay('agents') }
        }}
        onClick={event => { event.currentTarget.focus({ preventScroll: true }); setOverlay('agents') }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <rect x="3" y="17" width="6" height="4" rx="1" />
          <rect x="15" y="17" width="6" height="4" rx="1" />
          <path d="M12 7v6M5 17v-4h14v4" />
        </svg>
        <small data-workbench-count>{counts}</small>
      </button>
    </div>
    <Modal open={overlay === 'agents'} title={t('agentCatalog')} closeLabel={t('close')} onClose={() => setOverlay(null)}>
      <div data-mobile-agent-panel data-subagent-panel>
        <div role="tree" aria-label={t('agentCatalog')} ref={agentTree}>
          {agentList && <AgentCards list={agentList} root={sessionId} open={address => {
            setOverlay(null)
            openAgentCard(address)
          }} t={agentCardLabel} />}
        </div>
        {!agentList?.projectionsBySession[sessionId]?.values.subagentCatalog?.length &&
          <p>{state.agentCountsState === 'ready' ? t('emptyAgents') : counts}</p>}
        {team?.enabled && (team.failure || tasks.length > 0) && <section data-team-panel>
          <h3>{t('tasks')}</h3>
          {team?.failure && <p role="alert">{team.failure}</p>}
          {tasks.map(task => <details key={task.id}>
            <summary><StateDot state={task.status === 'completed' ? 'done' : task.status === 'in_progress' ? 'ongoing' : 'idle'} /> {task.subject}</summary>
            <p>{task.ownerName ?? task.ownerId ?? teamLabel('unowned')} · {teamLabel(task.status === 'pending' && !task.ready ? 'blocked' : 'status.' + task.status)}</p>
            <p>{task.description}</p>
          </details>)}
        </section>}
      </div>
    </Modal>
    <Modal open={overlay === 'info'} title={t('sessionInfo')} closeLabel={t('close')}
      className="mobile-workbench-session-info" contentClassName="mobile-workbench-session-info-content"
      onClose={() => { setOverlay(null) }}>
      <div data-workbench-info-details>
        <p>{title}</p>
        <p>{t('presetReadOnly', { name: mode })}</p>
      </div>
    </Modal>
    {statsOpen && createPortal(<MenuSurface ref={panelRef} id={panelId} role="dialog" aria-label={t('statistics')}
      data-workbench-stats-panel style={{ positionAnchor: anchorName }}>
      <div data-workbench-stats-scroll>
        <WorkbenchStatsDetails pressure={pressure} breakdown={breakdown} activity={activity} usage={usage} t={tStats} />
      </div>
    </MenuSurface>, document.body)}
  </>
}
