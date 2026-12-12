export const WORKBENCH_CSS = /* css */ `
/* Workbench contributes chrome, not a second conversation implementation. */
[data-mobile-workbench="navigation"] { display: none; }
@media (max-width: 1023px) and (pointer: coarse) {
  html[data-mobile-workbench-active="true"] [data-dshqb-dock],
  html[data-mobile-workbench-active="true"] .dshqb_host > .dshqb_cap { display: none !important; }
  html[data-mobile-workbench-active="true"] {
    --mobile-workbench-nav-size: calc(56px + env(safe-area-inset-bottom, 0px));
    --mobile-workbench-nav-height: max(0px, calc(var(--mobile-workbench-nav-size) - var(--mobile-compose-nav-release, 0px)));
  }
  html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] {
    padding-bottom: var(--mobile-workbench-nav-height) !important;
    box-sizing: border-box;
  }
  [data-mobile-workbench="navigation"] {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    position: fixed;
    inset: auto 0 0;
    height: var(--mobile-workbench-nav-size);
    padding: 4px 8px calc(4px + env(safe-area-inset-bottom, 0px));
    box-sizing: border-box;
    background: var(--dsw-alias-bg-base);
    color: var(--dsw-alias-label-secondary);
    border-top: 1px solid var(--dsw-alias-border-l2);
    z-index: 45;
    pointer-events: auto;
  }
  [data-mobile-workbench="navigation"] button {
    appearance: none;
    border: 0;
    background: transparent;
    color: inherit;
    border-radius: 12px;
    min-width: 0;
    min-height: 44px;
    padding: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    font: inherit;
    font-size: 11px;
    line-height: 14px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }
  [data-mobile-workbench="navigation"] svg { width: 21px; height: 21px; }
  [data-workbench-count] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 15px;
    height: 15px;
    margin-left: 2px;
    padding: 0 2px;
    border-radius: 8px;
    background: var(--dsw-alias-interactive-bg-hover);
    font-size: 9px;
    line-height: 1;
  }
  [data-workbench-count][data-workbench-running="true"]::before {
    content: "";
    width: 3px;
    height: 3px;
    margin-right: 2px;
    border-radius: 50%;
    background: var(--dsw-static-deepseek-500);
    flex: none;
  }
  [data-mobile-workbench="navigation"] button > span { white-space: nowrap; font-size: 12px; line-height: 16px; }
  [data-mobile-workbench="navigation"] button[aria-current="page"] {
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-alias-interactive-bg-hover);
    font-weight: 600;
  }
  [data-mobile-workbench="navigation"] button:disabled { opacity: .42; cursor: default; }
  [data-mobile-workbench="navigation"] button:focus-visible {
    outline: 2px solid var(--dsw-static-deepseek-500);
    outline-offset: -2px;
  }
  /* Keep the workspace list as the only mobile scroller, with a bounded cqh container. */
  html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] > [class*="_sidebarCol"] > [data-slot="sidebar"] > [class*="_root"]:has(> [class*="_scrollRegion"] > [data-sidebar-scrollport] > [class*="_regionArea"]) {
    position: relative;
    width: 100% !important;
  }
  html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] > [class*="_sidebarCol"] > [data-slot="sidebar"] > [class*="_root"] > [class*="_scrollRegion"] {
    margin-top: 10px;
  }
  html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] > [class*="_sidebarCol"] > [data-slot="sidebar"] > [class*="_root"] > [class*="_scrollRegion"] > [data-sidebar-scrollport] {
    display: flex;
    flex-direction: column;
    margin: 0;
    overflow: visible;
    container-type: normal;
  }
  html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] > [class*="_sidebarCol"] > [data-slot="sidebar"] > [class*="_root"] > [class*="_scrollRegion"] > [data-sidebar-scrollport]::before,
  html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] > [class*="_sidebarCol"] > [data-slot="sidebar"] > [class*="_root"] > [class*="_scrollRegion"] > [data-sidebar-scrollport]::after { content: none; }
  html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] > [class*="_sidebarCol"] > [data-slot="sidebar"] > [class*="_root"] > [class*="_scrollRegion"] > [class*="_scrollFade"] { display: none; }
  html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] > [class*="_sidebarCol"] > [data-slot="sidebar"] > [class*="_root"] > [class*="_scrollRegion"] > [data-sidebar-scrollport] > [class*="_regionArea"] { flex: 1; }
  html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] > [class*="_sidebarCol"] > [data-slot="sidebar"] > [class*="_root"] > [class*="_footArea"] { align-self: end; width: 50%; }
  html[data-mobile-workbench-active="true"] [data-mobile-nav="frame"] > [class*="_sidebarCol"] > [data-slot="sidebar"] > [class*="_root"] [class*="_wide"] { animation: none !important; }
  /* Native lateral slides stay off; only content fades when its page enters. */
  html[data-mobile-workbench-active="true"] [data-sidebar-right-toggle] { display: none !important; }
  html[data-mobile-workbench-active="true"][data-mobile-workbench-page="sessions"] [data-mobile-nav="frame"] > [class*="_sidebarCol"],
  html[data-mobile-workbench-active="true"][data-mobile-workbench-page="session"] [data-mobile-nav="frame"] [data-phase]:has(> [data-slot="conversation.header"]),
  html[data-mobile-workbench-active="true"][data-mobile-workbench-page="files"] [data-sidebar-right-panel][data-sidebar-right-open]:not([data-sidebar-right-open="false"]) {
    animation: mobile-workbench-page-enter var(--ds-transition-duration, 0.16s) var(--ds-ease-in-out, ease) !important;
  }
  @keyframes mobile-workbench-page-enter { from { opacity: 0; } to { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) {
    html[data-mobile-workbench-active="true"][data-mobile-workbench-page="sessions"] [data-mobile-nav="frame"] > [class*="_sidebarCol"],
    html[data-mobile-workbench-active="true"][data-mobile-workbench-page="session"] [data-mobile-nav="frame"] [data-phase]:has(> [data-slot="conversation.header"]),
    html[data-mobile-workbench-active="true"][data-mobile-workbench-page="files"] [data-sidebar-right-panel] { animation: none !important; }
  }
  html[data-mobile-workbench-active="true"] [data-sidebar-right-panel] :is([data-dockkit-host="dock"], [data-dockkit-empty], [data-dockkit-divider]) { transition: none !important; }
  /* Keyboard visibility never changes layout clearance in a discrete step. */
  html[data-mobile-compose-expanded="true"],
  html[data-mobile-workbench-keyboard="true"]:has([aria-modal="true"]) {
    --mobile-workbench-nav-height: 0px !important;
  }
  html:has([aria-modal="true"]) [data-mobile-workbench="navigation"],
  html[data-mobile-workbench-keyboard="true"] [data-mobile-workbench="navigation"],
  html[data-mobile-compose-expanded="true"] [data-mobile-workbench="navigation"] {
    display: none !important;
  }
  /* Normal editing uses the same visual viewport as the composer budget.
     Do not translate after the browser has already panned to the caret. */
  html[data-mobile-workbench-active="true"]:not([data-mobile-compose-expanded="true"]):not(:has([aria-modal="true"])) [data-mobile-nav="frame"]:has([data-mobile-workbench-composer="true"]) {
    max-height: min(100%, var(--mobile-compose-frame-max, 100%)) !important;
  }
  /* Only a coarse keyboard return gets a short theme motion; live viewport frames do not. */
  html[data-mobile-workbench-active="true"][data-mobile-compose-returning="true"]:not([data-mobile-compose-expanded="true"]):not(:has([aria-modal="true"])) [data-mobile-nav="frame"]:has([data-mobile-workbench-composer="true"]) {
    transition: max-height var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease), padding-bottom var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease) !important;
  }
  @media (prefers-reduced-motion: reduce) {
    html[data-mobile-compose-returning="true"] [data-mobile-nav="frame"] { transition: none !important; }
  }
  /* The native absolute panel already inherits the shortened rightbar column.
     Anchor to the viewport so navigation clearance is subtracted only once. */
  html[data-mobile-workbench-active="true"] [data-sidebar-right-panel="fullscreen"] {
    position: fixed !important;
    /* Fixed positioning contains the dock children; keep their native overlay band. */
    z-index: var(--dsh-dockkit-dock-layer) !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: var(--mobile-workbench-nav-height) !important;
    height: auto !important;
    max-height: none !important;
    padding-top: env(safe-area-inset-top, 0px) !important;
    box-sizing: border-box;
  }
}
@media (min-width: 1024px), (pointer: fine), (pointer: none) {
  [data-mobile-workbench="navigation"] { display: none !important; }
}
`
