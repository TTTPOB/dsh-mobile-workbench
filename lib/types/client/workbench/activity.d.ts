import type { TeamProjection, TeamTaskView } from '@deepseek-ai/dsh-agent-team/client';
/** No row means no chip; completed rows remain available for output review. */
export declare function jobRatio(rows: readonly {
    status: string;
}[] | undefined): string | undefined;
/** The public projection retains deleted tasks for history. */
export declare function visibleTasks(team: TeamProjection | undefined): TeamTaskView[];
/** Chat owns the Session panel. Its toggle is disabled while another view owns the body. */
export declare function openJobPanel(header: Element, showChat: () => void): number;
//# sourceMappingURL=activity.d.ts.map