import type { Context as ClientContext } from '@deepseek-ai/cordis';
/** Resolve the optional fork service at activation time, including after reload. */
export declare function pluginModalAction(ctx: ClientContext): (() => void) | undefined;
/** Open the optional native modal before the sidebar row changes the main panel. */
export declare function openPluginsModal(ctx: ClientContext, event: MouseEvent): boolean;
//# sourceMappingURL=plugin-modal.d.ts.map