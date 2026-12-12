import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-context-menu/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import { installMobileEffect } from '../effects/phone-chrome.ts'
import { WORKBENCH_NS } from './locales.ts'

/** Contribute to the captured session's native header menu while touch mode is active. */
export function installWorkbenchSessionMenu(ctx: ClientContext, resolvePreset: (id: string | undefined) => Promise<string>): void {
  ctx.inject(['contextMenus'], owner => {
    const t = owner.locale.bind(WORKBENCH_NS)
    installMobileEffect(owner, 'dsh-web-mobile: session menu', () => owner.contextMenus.register({
      id: 'mobile-workbench.session', target: 'sessionHeader', order: 110,
      observe: () => [owner.locale],
      async resolve({ sessionId }, signal) {
        const preset = owner.sessions.list.getSnapshot().byId[sessionId]?.projectionValues?.agentPreset
        const name = await resolvePreset(typeof preset === 'string' ? preset : undefined)
        if (signal.aborted) return []
        return [
          { id: 'copy-id', label: t('copySessionId'), failureLabel: t('copySessionIdFailure'),
            async run() {
              await navigator.clipboard.writeText(sessionId)
              owner.contextMenus.notify(t('copySessionIdSuccess'), true)
            } },
          { id: 'preset', label: t('presetReadOnly', { name }), disabled: true },
        ]
      },
    }))
  })
}
