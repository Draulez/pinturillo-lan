# Pinturillo LAN

MVP de Pinturillo para una red local con una sola sala por instancia, hasta 8 jugadores y despliegue con Docker Compose.

## Qué incluye

- Una sala por instancia con código corto de 4 letras
- Hasta 8 jugadores conectados en la misma LAN
- Turnos automáticos, palabra oculta y puntuación básica
- Canvas compartido en tiempo real con limpieza de pizarra
- Chat para adivinar
- Reinicio de partida desde la misma sala
- Flujo de salida de sala sin recargar la página

## Requisitos

- Docker
- Docker Compose
- Alternativamente: Node.js 20+

## Arranque

### Con Docker

```bash
docker compose up --build
```

Abre `http://IP_LOCAL:3000` desde cualquier dispositivo de la LAN.

### En local

```bash
npm install
npm start
```

La aplicación arranca por defecto en `http://127.0.0.1:3000`.

## Configuración

- `PORT` - puerto HTTP/WebSocket, por defecto `3000`
- `HOST` - host de escucha, por defecto `0.0.0.0`
- `MAX_PLAYERS` - aforo máximo, por defecto `8`
- `TURN_SECONDS` - duración del turno, por defecto `75`
- `TOTAL_ROUNDS` - rondas totales, por defecto `3`

## Flujo

1. Un jugador crea la sala e inicia la partida.
2. El resto entra con el código de 4 letras.
3. El dibujante recibe la palabra real.
4. Los demás adivinan por chat.
5. Al final se puede reiniciar la partida desde la misma sala.

## Estructura

- `server.js` - servidor Express + Socket.IO y lógica autoritativa de partida
- `public/index.html` - estructura principal de la interfaz
- `public/styles.css` - estilos y layout responsive
- `public/app.js` - cliente Socket.IO, renderizado y canvas
- `docker-compose.yml` - arranque LAN con Docker
- `AGENTS.md` - contexto persistente del proyecto para Codex

## Verificaciones rápidas

```bash
node --check server.js
node --check public/app.js
```

Si el servidor está levantado:

```bash
curl -s http://127.0.0.1:3000/health
```

## Estado actual

- Sin autenticación
- Sin persistencia de datos
- Sin reconexión de sesión
- Sin tests automáticos todavía
- Diseño orientado a juego de sobremesa ligero, manteniendo una base simple y fácil de iterar
