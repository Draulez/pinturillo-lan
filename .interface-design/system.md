# Interface Design System

## Direction
- Product feel: mesa de juego local, cálida y ligera, no dashboard genérico.
- User context: personas que se unen rápido desde móvil o escritorio para jugar una partida corta en la misma red.
- Visual goal: que el lobby se entienda como punto de encuentro y control de partida, con el tablero como pieza central.

## Domain
- mesa compartida
- bloc de puntuación
- tarjetas de partida
- papel para dibujar
- fichas de jugadores
- panel de sala

## Color World
- pergamino claro
- tinta oscura
- terracota
- arena tostada
- verde mesa suave
- latón apagado

## Signature
- Lobby con tarjetas compactas y encuadradas, donde el acceso y el código de sala se leen como piezas de una mesa de partida, no como un formulario administrativo.

## Rejecting Defaults
- Formulario plano de login -> tarjetas de acceso separadas y con intención.
- Sidebar utilitaria genérica -> composición equilibrada entre lobby, tablero y panel lateral.
- Chat como caja neutra -> módulo integrado con el mismo lenguaje visual del resto del juego.

## Depth Strategy
- Superficies cálidas con contraste suave.
- Bordes de baja intensidad y sombras blandas.
- Tarjetas internas con elevación ligera sobre paneles principales.

## Spacing
- Base visual: 10-12px
- Radios generosos: 14-24px
- Separación entre bloques: 14-20px

## Component Patterns
- `lobby-intro`: bloque de bienvenida con chips de contexto rápido.
- `access-card`: tarjeta para acciones principales del lobby.
- `room-card`: tarjeta protagonista para código de sala y estado.
- `control-grid`: acciones de partida en cuadrícula compacta.
- `chat-panel`: panel alto y estable, con input claramente separado por línea superior.

## Guardrails
- Mantener los IDs de DOM mientras `public/app.js` dependa de ellos.
- No sacrificar claridad de acciones principales por una decisión visual.
- Priorizar legibilidad y flujo en móvil y tablet, no solo escritorio.
