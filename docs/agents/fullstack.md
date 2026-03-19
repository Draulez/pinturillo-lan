# Full-Stack Brief

## Mission
Implement changes safely in a small Node + Socket.IO + vanilla frontend codebase.

## Technical Context
- Server authority lives in `server.js`.
- Client rendering and UI event handling live in `public/app.js`.
- Static UI shell lives in `public/index.html`.
- Styling lives in `public/styles.css`.
- Deployment is Docker-based with `docker-compose.yml`.

## High-Risk Areas
- `advanceTurn()`
- `buildStateFor()`
- `chatMessage` scoring flow
- `removePlayer()`
- button disabled states inside `render()`

## Working Style
- Prefer small patches over refactors.
- Keep socket payloads validated and sanitized on the server.
- Keep DOM IDs stable unless client JS is updated in the same change.
- Do not add persistence or multi-room behavior unless explicitly requested.

## Minimum Checks
- `node --check server.js`
- `node --check public/app.js`
- Manual 2-client flow when gameplay logic changes
