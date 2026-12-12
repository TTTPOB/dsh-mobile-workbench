import { type ReactElement } from 'react';
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots';
interface Props extends PropsLocale<'mobileWorkbench'> {
    provider: string | undefined;
    close: () => void;
}
/** Mounted only after a tap. The host Modal owns focus, Escape and backdrop dismissal. */
export declare function CreditsDialog({ provider, t, close }: Props): ReactElement;
export {};
//# sourceMappingURL=CreditsDialog.d.ts.map