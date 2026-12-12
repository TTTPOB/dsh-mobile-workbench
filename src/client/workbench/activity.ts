import type { TeamProjection, TeamTaskView } from '@deepseek-ai/dsh-agent-team/client'
import { SESSION_PANEL_TOGGLE } from './dom-observation.ts'

/** No row means no chip; completed rows remain available for output review. */
export function jobRatio(rows: readonly { status: string }[] | undefined): string | undefined {
  if (!rows?.length) return undefined
  return rows.filter(job => job.status === 'running').length + '/' + rows.length
}

/** The public projection retains deleted tasks for history. */
export function visibleTasks(team: TeamProjection | undefined): TeamTaskView[] {
  return team?.enabled ? team.tasks.filter(task => task.status !== 'deleted') : []
}

/** Chat owns the Session panel. Its toggle is disabled while another view owns the body. */
export function openJobPanel(header: Element, showChat: () => void): number {
  const toggle = (): HTMLButtonElement | null => header.querySelector(SESSION_PANEL_TOGGLE)
  if (toggle()?.getAttribute('aria-disabled') === 'true') showChat()
  return requestAnimationFrame(() => {
    const button = toggle()
    if (!button || button.getAttribute('aria-disabled') === 'true') return
    if (button.getAttribute('aria-expanded') !== 'true') button.click()
    queueMicrotask(() => {
      const id = button.getAttribute('aria-controls')
      const section = id && header.ownerDocument.getElementById(id)?.querySelector<HTMLElement>('[data-session-panel-section="background-jobs"]')
      if (!section) return
      section.querySelector<HTMLButtonElement>('[data-section-collapse][aria-expanded="false"]')?.click()
      section.scrollIntoView({ block: 'nearest' })
    })
  })
}
