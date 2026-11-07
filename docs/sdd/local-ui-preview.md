# Local UI preview

Explicitly requested for visual review without a working backend. Enable with
`VITE_UI_PREVIEW=true` in ignored `.env.development.local`, then run the dev server.
Click Sign in with empty fields to enter; Sign out returns to the login screen.

The development entry dynamically selects an isolated preview provider. It does
not mount the authenticated API provider, issue credentials, change the auth store,
or weaken server authorization. Only a preview-session boolean is stored in the
current tab's session storage. All direct API calls use an offline adapter; unknown
reads and all writes fail locally. Existing fixtures populate the UI, and the top
bar labels them as sample data. Graph edits can be inspected but cannot be saved.

Production uses the real provider regardless of the preview flag. Remove the local
flag or set it to false to restore real local login. This preview does not verify
backend integration or data persistence.
