# Frontend UI Brief

## Mission
Own the visual and interaction quality of the client UI for `Pinturillo LAN`.

## Scope
- `public/index.html`
- `public/styles.css`
- UI behavior in `public/app.js`

## Focus
- Improve interface clarity and visual identity without breaking multiplayer flow.
- Preserve mobile usability for LAN play from phones and tablets.
- Keep the interface feeling intentional, game-like and lightweight rather than generic dashboard UI.

## Guardrails
- Do not move gameplay authority from server to client.
- Do not change DOM IDs unless `public/app.js` is updated in the same task.
- Do not redesign flows in a way that hides core actions:
  - create room
  - join room
  - start game
  - send guess
  - leave room
- Keep the current Socket.IO contract unless coordinated with backend changes.

## When To Use The Installed Skill
- Use the installed `interface-design` skill when the task is explicitly about:
  - redesigning the game UI
  - improving layout, typography, palette or interaction feel
  - making the interface less generic and more crafted

## Validation
- Test on desktop and narrow mobile widths.
- Recheck button states for:
  - disconnected client
  - client not in room
  - client in lobby
  - current drawer
  - guesser during active round
