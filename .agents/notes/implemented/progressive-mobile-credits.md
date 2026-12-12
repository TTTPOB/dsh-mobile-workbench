# Mobile credits read the service cache on demand

The session header owns the button and renders the host Modal only on mobile. The same overlay selection controls stats, credits, session details and descendants, so two panels cannot be opened together. Desktop keeps its own Credits controls.

A plain same-origin GET of /query-credits reads Credits' existing provider cache. POST and forced queries trigger upstream work and are not used. The component neither subscribes to private client state nor starts a second poller. An effect cleanup aborts pending reads; an immediate React StrictMode remount cancels the first microtask before it sends a request.

Only known display fields cross into React state. A missing provider binding cannot identify the current account, a failed default adapter cannot mask a healthy one, and absent amounts are not zeroes. Error text from the service is not displayed. Validate with mock responses, not live provider queries.
