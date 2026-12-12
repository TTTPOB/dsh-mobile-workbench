const H = 'html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] [data-phase] header[data-mobile-workbench-header]'

export const WORKBENCH_HEADER_CSS = `@media (max-width: 1023px) and (pointer: coarse) {
  ${H} {
    position: relative !important;
    display: block !important;
    padding: 8px 12px !important;
    width: 100% !important;
    min-height: 108px !important;
    box-sizing: border-box !important;
    flex-shrink: 0;
  }
  ${H} [data-mobile-nav="toggle"],
  ${H} [data-conversation-header-leading],
  ${H} [data-conversation-header-corner],
  ${H}[data-workbench-tabs-owned] [data-conversation-tabs],
  ${H} nav[class*="_crumbs"],
  ${H} [data-slot="conversation.session.header.actions"] > span[title],
  ${H} [data-slot="conversation.session.header.utilities"] > :has([data-open-target]) { display: none !important; }
  ${H} [class*="_titleRow"], ${H} [class*="_titleCluster"], ${H} [class*="_headerActions"] {
    width: 100% !important;
    max-width: none !important;
    min-width: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    overflow: visible !important;
  }
  ${H} [class*="_titleRow"], ${H} [class*="_titleCluster"] { display: block !important; }
  /* The desktop title fade also masked the end of the second mobile row. */
  ${H} [class*="_titleCluster"] { mask-image: none; }
  /* Host nodes and the plugin nodes are siblings under the display:contents slot,
     so the actions row is a grid: row one keeps the title and the reserve for the
     absolutely positioned native utilities, row two holds the view tabs, the
     background-job chip and the downstream directory. */
  ${H} [class*="_headerActions"] {
    display: grid !important;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: 44px 44px;
    grid-template-areas:
      "main main main"
      "views tasks agents";
    column-gap: 4px;
    row-gap: 4px;
    align-items: center;
  }
  /* Keep measuring the native strip without letting it occupy the mobile header grid. */
  ${H}[data-workbench-tabs-owned] :has(> [data-conversation-tabs]) {
    position: absolute !important;
    inset-inline: 12px;
    visibility: hidden;
    pointer-events: none;
  }
  /* Leave the native launcher mounted for selection of a folded view. */
  ${H} [data-conversation-tabs] + span > button[aria-haspopup="menu"]:has(> svg[data-icon="dsw-icon-ellipsis-outline-regular"]) {
    display: none !important;
  }
  ${H} [data-workbench-header-main] {
    grid-area: main;
    display: flex;
    align-items: center;
    min-width: 0;
    height: 44px;
    padding-right: 88px;
  }
  /* The plugin owns this wrapper, so it can dissolve into the grid without
     touching either host node or the plugin controls inside it. */
  ${H} [data-workbench-header-secondary] { display: contents !important; }
  ${H} button[data-workbench-context-control] {
    appearance: none;
    box-sizing: border-box;
    display: inline-flex !important;
    align-items: center;
    justify-content: center;
    flex: none;
    height: 44px !important;
    min-height: 44px !important;
    min-width: 44px !important;
    padding: 0 4px !important;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--dsw-alias-label-secondary);
    font: inherit;
    font-size: 12px;
    line-height: 16px;
    touch-action: manipulation;
  }
  ${H} button[data-workbench-context-control]:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
  ${H} button[data-workbench-context-control] > svg { width: 20px; height: 20px; flex: none; }
  ${H} button[data-workbench-title-info] {
    flex: 1 1 0;
    min-width: 0 !important;
    justify-content: flex-start;
    text-align: left;
    color: var(--dsw-alias-label-primary);
    font-size: 15px;
    line-height: 20px;
    font-weight: 600;
  }
  ${H} [data-workbench-title-info] span {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    word-break: normal;
    overflow-wrap: anywhere;
  }
  ${H} button[data-mobile-workbench="parent"] { width: 44px; }
  ${H} button[data-mobile-workbench="stats"] { width: 56px; min-width: 56px !important; gap: 3px; font-size: 11px; }
  ${H} button[data-mobile-workbench="stats"] > svg { width: 16px; height: 16px; }
  ${H} button[data-mobile-workbench="credits"] { width: 44px; }
  ${H} button[data-mobile-workbench="credits"] > svg { width: 17px; height: 17px; }
  .mobile-workbench-credits { max-width: calc(100vw - 24px) !important; }
  [data-workbench-credits] {
    max-height: min(65dvh, 560px);
    overflow-y: auto;
    overscroll-behavior: contain;
    overflow-wrap: anywhere;
    font-size: 14px;
    font-variant-numeric: tabular-nums;
    color: var(--dsw-alias-label-primary);
  }
  [data-workbench-credits] section { padding: 12px 0; }
  [data-workbench-credits] section + section { border-top: 1px solid var(--dsw-alias-border-l2); }
  [data-workbench-credits] h3, [data-credit-row] > div {
    display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  }
  [data-workbench-credits] h3 { font-size: 15px; margin: 0; }
  [data-workbench-credits] small { display: block; color: var(--dsw-alias-label-secondary); margin-top: 4px; }
  [data-workbench-credits] h3 small { color: var(--dsw-alias-state-business-primary); }
  [data-credit-row] { padding: 8px 0; }
  [data-credit-row] progress { width: 100%; height: 8px; accent-color: var(--dsw-static-deepseek-500); }
  ${H} [data-mobile-workbench="views"] { grid-area: views; display: flex; flex: none; }
  ${H} [data-workbench-view] { position: relative; border-radius: 0 !important; padding: 0 8px !important; }
  ${H} [data-workbench-view][aria-selected="true"] { color: var(--dsw-alias-label-primary); font-weight: 600; }
  ${H} [data-workbench-view][aria-selected="true"]::after {
    content: "";
    position: absolute;
    bottom: 0;
    left: 4px;
    right: 4px;
    height: 2px;
    background: var(--dsw-static-deepseek-500);
  }
  ${H} [data-workbench-mode] { flex: 1 1 0; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 11px; color: var(--dsw-alias-label-secondary); }
  ${H} [data-mobile-workbench="agents"] { grid-area: agents; justify-self: end; gap: 4px; white-space: nowrap; }
  ${H} [data-workbench-job-count] { grid-area: tasks; justify-self: start; gap: 4px; white-space: nowrap; }
  ${H} button[data-workbench-job-count]::after {
    content: attr(data-workbench-job-count) / "";
    font-size: 11px;
    line-height: 16px;
    white-space: nowrap;
  }
  ${H} button[data-workbench-job-count]:not([data-workbench-job-count^="0/"])::after {
    color: var(--dsw-alias-state-business-primary);
  }
  ${H} [data-workbench-count] { background: transparent; font-size: 11px; padding: 0; margin: 0; }
  ${H} button[data-mobile-workbench="agents"] > svg { width: 16px; height: 16px; }
  /* Touch feedback remains visible without permanently filling every control. */
  ${H} :is(button[data-workbench-context-control], [class*="_headerUtilities"] button[aria-haspopup="menu"])[aria-expanded="true"]:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
  @media (hover: hover) {
    ${H} :is(button[data-workbench-context-control], [class*="_headerUtilities"] button[aria-haspopup="menu"]):hover:not(:disabled) {
      background: var(--dsw-alias-interactive-bg-hover);
      color: var(--dsw-alias-label-primary);
    }
  }
  ${H} :is(button[data-workbench-context-control], [class*="_headerUtilities"] button[aria-haspopup="menu"]):active:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-active);
    color: var(--dsw-alias-label-primary);
  }
  ${H} [class*="_headerUtilities"] button[aria-haspopup="menu"]:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
  ${H} [class*="_headerUtilities"] { display: flex !important; position: absolute !important; top: 8px !important; right: 12px !important; width: auto !important; gap: 0 !important; height: 44px !important; padding: 0 !important; margin: 0 !important; }
  /* Keep the Session panel reachable without expanding its desktop activity summary over the title. */
  ${H} [data-session-panel-toggle] { width: 44px !important; height: 44px !important; padding: 0 !important; overflow: hidden; }
  ${H} [data-session-panel-toggle] [class*="_part"] { display: none; }
  ${H} [data-session-panel-toggle] [class*="_glyph"] { grid-template-columns: 1fr; }
  ${H} [data-session-panel-toggle] [class*="_glyph"] > * { visibility: visible; opacity: 1; }
  ${H} [class*="_headerUtilities"] button[aria-haspopup="menu"] { display: flex !important; align-items: center; justify-content: center; width: 44px !important; min-width: 44px !important; height: 44px !important; min-height: 44px !important; padding: 0 !important; }
  /* MenuSurface paints its material as an absolute inset:0 child, so the surface
   * itself must never scroll: scrolling it would carry the material away and
   * leave later rows on a transparent background. Scroll an inner layer instead. */
  [data-workbench-stats-panel] {
    position: fixed;
    top: calc(anchor(bottom) + 4px);
    right: 12px;
    z-index: 100;
    width: min(336px, calc(100vw - 24px));
    max-height: 60dvh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-sizing: border-box;
    border-radius: var(--dsw-radius-lg);
    border: 1px solid var(--dsw-alias-border-l1);
    box-shadow: var(--dsw-elevation-prominent);
    color: var(--dsw-alias-label-primary);
  }
  [data-workbench-stats-scroll] { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior-y: contain; padding: 12px; }
  [data-workbench-stats-panel] h2 { display: flex; justify-content: space-between; font-size: 14px; margin: 8px 0; }
  [data-workbench-stats-panel] dl { margin: 0 0 12px; font-size: 13px; }
  [data-workbench-stats-panel] dl > div { display: flex; justify-content: space-between; gap: 12px; padding: 4px 0; }
  [data-workbench-stats-panel] dt { color: var(--dsw-alias-label-secondary); min-width: 0; }
  [data-workbench-stats-panel] dd { margin: 0; flex: none; text-align: right; white-space: nowrap; }
  .mobile-workbench-session-info { overflow-wrap: anywhere; }
  .mobile-workbench-session-info-content > :has(> h2) { padding-block: 12px 4px; }
  .mobile-workbench-session-info-content > :has(> h2) > button { min-width: 44px; min-height: 44px; }
  .mobile-workbench-session-info-content > :has(> [data-workbench-info-details]) { margin-top: 0; }
  [data-workbench-info-details] { display: grid; gap: 4px; font-size: 14px; line-height: 22px; }
  [data-workbench-info-details] > p { margin: 0; color: var(--dsw-alias-label-primary); }
  [data-workbench-info-details] > p + p { color: var(--dsw-alias-label-secondary); }
  [data-mobile-agent-panel] { max-height: 70dvh; overflow-y: auto; overscroll-behavior: contain; }
  [data-mobile-agent-panel] [data-team-panel] { display: grid; gap: 8px; margin-top: 12px; }
  [data-mobile-agent-panel] summary { cursor: pointer; min-height: 36px; overflow-wrap: anywhere; }
  [data-agent-cards] { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
  [data-agent-cards="nested"] { grid-column: 1 / -1; margin-inline-start: 12px; padding-inline-start: 8px; border-inline-start: 1px solid var(--dsw-alias-border-l2); }
  [data-agent-card] { position: relative; min-width: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-interactive-bg-hover); }
  [data-agent-card-open], [data-agent-card-branch] { border: 0; background: transparent; color: inherit; font: inherit; }
  [data-agent-card-open] { width: 100%; min-height: 44px; padding: 6px 8px; display: grid; gap: 1px; text-align: start; }
  [data-agent-card]:has(> [data-agent-card-branch]) [data-agent-card-open] { padding-inline-end: 44px; }
  [data-agent-card-branch] { position: absolute; inset: 0 0 auto auto; width: 44px; height: 44px; }
  [data-agent-card-branch][aria-expanded="true"] { rotate: 90deg; }
  [data-agent-card-name] { display: flex; align-items: center; gap: 6px; font-weight: 600; }
  [data-agent-card-detail], [data-agent-card-model] { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--dsw-alias-label-secondary); }
}
`
