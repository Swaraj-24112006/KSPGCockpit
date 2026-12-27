# Phase 9: connect the frontend

- Move the prototype's screens into `src/modules/five-s/` with `api/`, `components/`, `hooks/`, `types/`
  and `FiveSModule.tsx`. Split files over 500 lines.
- The module imports only from itself, `src/ui/` and `src/lib/`. Copy Cockpit's `src/ui/` if available;
  otherwise make minimal components with the same names and semantic color tokens.
- `src/lib/auth.ts` provides `getAccessToken()`, `getUser()` and `logout()`, using `sessionStorage`.
- Put the login page and app shell in `src/dev/`, outside the module. Use HashRouter and route `#/five-s`.
- Replace all browser storage and seed data with API calls. Handle loading, empty, error, 401 and 403 states.
- Load checklist questions from the API. Upload photos before submitting, and send a `client_request_id`.
- Show actions according to role, while the server remains the authority.
- Remove the user dropdown and the demo camera mode. Scores shown before submit are previews only.
- Style: semantic tokens, sentence case, no gradients, hex colors or all-caps labels.
- Phone cameras need HTTPS when opened from another device. Document how to test this.

Done when: `npx tsc --noEmit` and `npm run build` pass, and two different users can complete
audit, ticket, closure and approval in the browser.
