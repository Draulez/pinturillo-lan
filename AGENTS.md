# AGENTS.md

## Project Summary
- Project: `Pinturillo LAN`
- Goal: lightweight LAN party drawing game inspired by Pinturillo, packaged to run locally with Docker and accessed from phones and desktops on the same local network.
- Product scope: one room per app instance, up to 8 players, no auth, no persistence, no session recovery, no internet/matchmaking.
- Current UX: one player creates the room, others join with a 4-letter code, host starts the game, one player draws, the rest guess through chat, scores update in real time.

## Product Rules
- Single room in memory per server instance.
- Host-only actions: start game, restart game, skip turn.
- Minimum 2 connected players to play.
- Default game config:
  - `MAX_PLAYERS=8`
  - `TURN_SECONDS=75`
  - `TOTAL_ROUNDS=3`
- Drawer sees the real word; guessers only see masked letters.
- Correct guesses award points to the guesser and a fixed bonus to the drawer.
- No persistence after server restart.

## Repo Map
- Server entrypoint: `server.js`
- Client logic: `public/app.js`
- UI shell: `public/index.html`
- Styles: `public/styles.css`
- Runtime metadata: `package.json`
- Docker/LAN run files: `Dockerfile`, `docker-compose.yml`

## Architecture Notes
- Stack:
  - Node.js
  - Express
  - Socket.IO
  - Vanilla HTML/CSS/JS
- `server.js` is the authoritative game engine and currently contains most domain logic.
- The room state is global in memory and includes players, host, phase, rounds, timer, current drawer, word, chat and canvas strokes.
- The client renders server state and emits events; it should not become the source of truth for game rules.
- `buildStateFor(socketId)` is security-sensitive because it decides who sees the actual word.
- `advanceTurn()` and `removePlayer()` are the highest-risk functions for regressions.

## Socket.IO Contract
- Client -> server:
  - `createRoom`
  - `joinRoom`
  - `startGame`
  - `restartGame`
  - `drawStroke`
  - `clearCanvas`
  - `chatMessage`
  - `nextTurn`
  - `leaveRoom`
- Server -> client:
  - `roomState`
  - `strokeDrawn`
  - `canvasCleared`
  - `leftRoom`
  - `errorMessage`

## Working Rules For Future Agents
- Keep server authority for gameplay decisions.
- Do not add multi-room support, persistence or authentication unless explicitly requested; they all require structural redesign.
- Preserve the current DOM IDs in `public/index.html` unless `public/app.js` is updated in the same change.
- If adding new game state, update all relevant places:
  - initial `room` shape
  - `resetMatchState()`
  - `buildStateFor()`
  - any leave/restart/turn transition flow
- If adding a new socket event:
  - validate payload on the server
  - sanitize user input
  - keep the event name documented here
- Avoid identity logic based on client IP for LAN/Docker behavior unless the user explicitly asks for it again.

## Role Guides

Detailed role briefs:
- `docs/agents/pm.md`
- `docs/agents/fullstack.md`
- `docs/agents/frontend-ui.md`
- `docs/agents/qa.md`

### PM Agent
- Focus on MVP discipline and player experience, not feature creep.
- Prioritize flows that make the game start quickly on a LAN: create room, join room, start game, draw, guess, score, leave cleanly.
- Keep decisions simple and explicit; prefer one good flow over multiple half-built options.
- When proposing scope changes, call out whether they affect:
  - room model
  - turn logic
  - socket contract
  - mobile usability

### Full-Stack Agent
- Default to small, direct changes over architectural churn.
- Before touching gameplay logic, inspect:
  - `advanceTurn()`
  - `buildStateFor()`
  - `chatMessage` handling
  - `removePlayer()`
- Before touching client UI flows, inspect:
  - button disabled states in `render()`
  - room-state handling in `socket.on("roomState", ...)`
  - leave-room behavior in `socket.on("leftRoom", ...)`
- Prefer changes that remain Docker-friendly and LAN-friendly.

### Frontend UI Agent
- Own only the client-side visual and interaction layer.
- Primary files:
  - `public/index.html`
  - `public/styles.css`
  - UI-specific parts of `public/app.js`
- Use the installed `interface-design` skill when the task is about redesign, layout quality, typography, palette, interaction polish or frontend presentation.
- Preserve the main room/game actions and mobile usability.

### QA Agent
- Critical manual flows:
  - client A creates a room and gets a visible code
  - client B can still join after client A is already in the room
  - host can start only with 2+ players
  - only drawer can draw
  - guesser sees masked word
  - correct guess updates scores
  - `Salir de la sala` restores the client to join/create state without reload
  - host reassignment works if host leaves
  - drawer leaving advances the turn safely
- Common regression zones:
  - buttons disabled on the wrong client
  - room code not updating
  - score updates missing from UI
  - duplicate or stale canvas state
  - hidden word leaking to non-drawer clients
  - room not resetting when last player leaves

## Useful Commands
- Install deps: `npm install`
- Run locally: `npm start`
- Run with Docker: `docker compose up --build`
- Health check: `curl -s http://127.0.0.1:3000/health`
- Syntax checks:
  - `node --check server.js`
  - `node --check public/app.js`

## Quick Validation Checklist
- Run the syntax checks before closing a task.
- When possible, validate with 2 browser contexts or 2 devices:
  - create room
  - join room
  - start game
  - guess correctly
  - leave room
- If using Playwright, prefer multiple browser contexts to simulate multiple players.
