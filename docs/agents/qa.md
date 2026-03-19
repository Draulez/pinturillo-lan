# QA Brief

## Mission
Validate that multiplayer flows still work across two clients and that gameplay state stays consistent.

## Critical Flows
- Create room and verify code appears.
- Join from a second client with that code.
- Confirm the second client is not blocked before joining.
- Start game as host only.
- Verify drawer sees the real word and others see masked text.
- Guess correctly and confirm score updates.
- Use `Salir de la sala` and verify the client returns to the initial state.
- Verify host reassignment and drawer exit behavior.

## Regression Watchlist
- Wrong client gets buttons disabled.
- Room code stays stale or blank.
- Score updates happen on the server but not on screen.
- Canvas strokes duplicate or disappear.
- Hidden word leaks to the wrong player.
- Last player leaves and room does not reset.

## Recommended Validation Style
- Prefer Playwright with multiple browser contexts when possible.
- If testing manually, use two browsers or two devices.
- Always re-check create -> join -> start -> guess -> leave after touching gameplay logic.
