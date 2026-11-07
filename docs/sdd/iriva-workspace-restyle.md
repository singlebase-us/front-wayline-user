# IRIVA workspace visual refresh

The user-requested IRIVA style supersedes the previous Axiom dark terminal appearance.
Reference: local `/Users/code/iriva/docs/frontend-design.md` and workspace CSS.
The previously referenced `../DESIGN.md` was absent from this checkout.

- Bay-blue (#12658a) outer frame with a 40px top bar carrying the wordmark, tinted
  workspace navigation, and white content surfaces. No separate global navigation
  rail: Wayline has a single workspace, so the sidebar is the only navigation.
- No breadcrumb in the top bar: top-level pages are named by their H1, nested pages
  carry their own back link.
- Graph diff colors come from `--diff-added` / `--diff-removed`; edge colors in
  `task-graph-editor-canvas.tsx` mirror them.
- Lato 400/700/900 from the `@fontsource/lato` package with Chinese system font fallbacks.
- Shared semantic color tokens cover authentication, requests, settings, approvals,
  dialogs, and React Flow. Status colors retain text and icons as non-color cues.
- Narrow screens use the existing navigation drawer; reduced-motion preferences
  suppress animation. Existing translated navigation labels are reused.
- API services, session isolation, organization permissions, and read-only execution
  boundaries remain unchanged. No demo data or authentication bypass was added.

Layout refinements live in `src/css/workspace.css`; shared component and page rules
remain in `src/css/globals.css`. Both are loaded by the application entry point.

## Global loading screen

`GlobalLoadingScreen` (`src/components/wayline/global-loading-screen.tsx`) is mounted once
at the root and driven by `src/stores/global-loading-store.ts`:

- First load: shown immediately on refresh and dismissed by `BootLoadingSignal` once the
  session (and, when signed in, the organizations) are known; at least ~1.25s.
- App-wide changes go through `runGlobalTransition(change)`: language and organization
  switches. The screen fully covers the page before `change` runs, then uncovers.
- No blur anywhere in the loading or language-switch motion; reduced motion skips waits.
- The loading wordmark uses inline SVG outlines from the bundled DM Sans 700 font
  (see `public/fonts/DM-Sans-LICENSE.txt`). It has no font or image request dependency,
  so delayed fonts cannot change its lettering or dimensions during the transition.

## Restraint rules

Following the `frontend-design` skill (claude-plugins-official):

- No eyebrow labels above headings, no `→` appended to buttons or links, no all-caps
  labels or tracked-out text, no zero-padded numbers, no "label + sentence" notes.
- One type family (Lato) at 400/700; headings 32 / 20 / 16, body 15, secondary 13.
- Numbered markers only for real sequences (Skills setup steps, FAQ confirmation flow).
- Decorative icons removed from card headings; icons stay where they label an action.
- Copy is plain and specific: say what a thing is or does, once.

## Help page

Help (`/faq`) holds two tabs: plan confirmation FAQ and the Wayline Skills guide
(`src/components/wayline/skills-guide.tsx`). `/faq?tab=skills` opens the second tab;
the old `/skills` route redirects there. Skills is no longer a separate nav item, and
the top bar no longer repeats a "Help center" link.

Settings cards put their submit button in `.wl-settings-card__footer`: right-aligned,
separated from the fields by a divider and 24px of space.

## Top bar and review graph

The white in-page top bar is gone. The blue workspace bar carries the menu button
(mobile only), the wordmark, the sample-data label and the language switcher.

On the review page the graph preview is guided, not free-roaming:

- The canvas cannot be dragged, scrolled, pinched or double-click zoomed; the wheel
  scrolls the page. It opens on the whole plan.
- The panel beside it is a navigator only: "Whole plan", then every task as a tree
  rooted at the final goal (`src/domain/task-graph-tree.ts`); a task feeding several
  successors is listed once, under the nearest one.
- Selecting a task in the tree or on the graph animates the canvas onto that card at
  a readable zoom (1–1.4×); "Whole plan" or a click on empty canvas zooms back out.
  Changed values are already highlighted on the cards, so there is no detail panel.
- The request detail "Task plan" tab works the same way. Its side column is the same
  tree (`TaskGraphTreeNav`) followed by the focused task's delivery-team updates, the
  only information a card cannot show. Switching published/snapshot drops a focus
  that no longer exists.
- `TaskGraphViewerCanvas` takes `guided`; the plan editor keeps free pan/zoom.
  Diff markers are flat: no glow on legend swatches or node outlines.

## Focus states

Form fields signal focus once: the border turns primary. No outline ring, offset or
halo on inputs, textareas and selects. Buttons and links keep a 2px outline (offset
2px) for keyboard users.

## Scrolling and stable heights

On desktop the white content card is the scroll area (`.wl-main`), inside the fixed
blue frame, so the frame and the card's rounded corners never move; the page itself
does not scroll. A route change resets the card to the top. Below 820px the document
scrolls as usual.

On the request detail page the graph area is 620px in every state (graph, loading,
empty, error) and the tab panels share a 620px floor, so switching tabs or between
published/in-plan never shifts the scroll position. The empty state carries the only
"Edit task plan" action and spans the full width. Tab bars scroll sideways on phones.

## Organization settings

Three tabs at the top, in this order: Billing (service time, the default), Members
(members and invitations) and Details (name, status and access). `?tab=members` /
`?tab=info` open the other tabs directly.

## Loading states

One rule: app-level changes use the global loading screen; switching inside the app
uses skeletons only when that resource has no cached result (`src/components/wayline/skeletons.tsx`). No spinners, bars or bare
"Loading…" text.

- Global screen: first load, session and organization checks in route guards
  (`HoldGlobalLoading`), OAuth completion, entering the workspace after sign-in /
  sign-up / accepting an invitation, sign-out, creating an organization, switching
  organization or language. Requests that can fail on the form (wrong password) run
  first with the button's own pending state; only the move into the workspace is covered.
- Skeletons: lazy page chunks (`Loadable`), page data (request detail, review,
  editor), graph canvases, comment threads, member and invitation lists, service time,
  invitation and device-code checks. "Load more" keeps its inline button text.

The profile has no nav item: the avatar chip at the bottom of the sidebar opens it.
On the review page the decision bar stays fixed with 32px side gutters and a 16px
bottom inset inside the content card (16px sides and 12px bottom on phones). The
preview canvas and task navigator remain flush, including the "Whole plan" row.

## Cached reads and quiet refreshes

- Read snapshots live in memory for this browser refresh only. Keys include the
  environment, account, organization, resource and active filter. Sign-out clears
  them and invalidates pending writes; switching organizations restores only that
  organization's data. No response data is persisted to browser storage.
- Revisiting a page/tab renders its last successful result immediately and requests
  fresh data in the background. Empty arrays count as successful results. Unchanged
  JSON data retains its references and does not animate.
- Service balances and paginated history, request data, graph layouts, comments,
  members and review diffs retain their snapshots. A history refresh re-reads all
  previously loaded pages before replacing the visible list, preserving pagination.
- Changed read-only regions use a short 150ms, 2px reveal with no blur. It preserves
  the region's flex/grid layout and respects reduced motion. Transient failures keep
  the last result; cached query responses are discarded on 401/403/404.
- Executions are keyed by request and review diffs by request/change, so identical
  node references and moving between reviews cannot display a different result.
- Editing permission is always checked live. Background updates never reinstall a
  version over a dirty graph draft. Invitations, device authorization and write
  commands are not treated as reusable read snapshots.
