/** Only display fields from the optional Credits cache reach the mobile view. */
type Row = {
    kind: 'balance';
    currency: string;
    total: number;
    granted?: number;
    toppedUp?: number;
} | {
    kind: 'usage';
    window: string;
    percent?: number;
    resetsAt?: number;
} | {
    kind: 'metric';
    label: string;
    value?: number;
    total?: number;
    unit: string;
    resetsAt?: number;
};
export interface QuotaView {
    id: string;
    name: string;
    rows: Row[];
    stale: boolean;
    unavailable: boolean;
    fetchedAt?: number;
    failure?: 'creditSignIn' | 'creditMissing' | 'creditTimeout' | 'creditFailed';
}
export type Credits = {
    state: 'ready';
    views: QuotaView[];
    bindings: Map<string, string>;
} | {
    state: 'creditLoading' | 'creditAbsent' | 'creditAccess' | 'creditEmpty' | 'creditFailed';
};
/** Top-level ok describes only the default adapter; other sources can still be healthy. */
export declare function parseCredits(payload: unknown): Credits;
/** Order the current provider first only when Credits explicitly maps it. */
export declare function quotaSources(credits: Extract<Credits, {
    state: 'ready';
}>, provider?: string): (QuotaView & {
    current: boolean;
})[];
/** One same-origin cache read per opening; never ask the service to refresh a provider. */
export declare function loadCredits(publish: (credits: Credits) => void, request?: typeof fetch): () => void;
export {};
//# sourceMappingURL=credits.d.ts.map