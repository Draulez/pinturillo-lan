const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const MAX_PLAYERS = Number(process.env.MAX_PLAYERS || 8);
const TURN_SECONDS = Number(process.env.TURN_SECONDS || 75);
const TOTAL_ROUNDS = Number(process.env.TOTAL_ROUNDS || 3);

const WORDS = [
  "gato",
  "montana",
  "bicicleta",
  "castillo",
  "helado",
  "tortuga",
  "pelota",
  "astronauta",
  "manzana",
  "tren",
  "paraguas",
  "volcan",
  "barco",
  "robot",
  "cactus",
  "jirafa",
  "camara",
  "hamburguesa",
  "dinosaurio",
  "cohete"
];

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const room = createInitialRoom();

function createInitialRoom() {
  return {
    code: null,
    phase: "idle",
    hostId: null,
    players: [],
    round: 0,
    turnIndex: 0,
    currentDrawerId: null,
    currentWord: null,
    turnEndsAt: null,
    timer: TURN_SECONDS,
    strokes: [],
    chat: [],
    guessedPlayerIds: [],
    usedWords: [],
    turnTimeout: null,
    tickInterval: null
  };
}

function resetMatchState(keepPlayers = true) {
  clearTimers();
  const preservedPlayers = keepPlayers ? room.players : [];
  const preservedCode = keepPlayers ? room.code : null;
  const preservedHost = keepPlayers ? room.hostId : null;
  const fresh = createInitialRoom();
  Object.assign(room, fresh, {
    players: preservedPlayers.map((player) => ({
      ...player,
      score: 0,
      hasGuessed: false
    })),
    code: preservedCode,
    hostId: preservedHost
  });
}

function clearTimers() {
  if (room.turnTimeout) {
    clearTimeout(room.turnTimeout);
    room.turnTimeout = null;
  }
  if (room.tickInterval) {
    clearInterval(room.tickInterval);
    room.tickInterval = null;
  }
}

function makeRoomCode() {
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

function normalizeGuess(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function publicPlayer(player) {
  return {
    id: player.id,
    name: player.name,
    score: player.score,
    connected: player.connected,
    isHost: player.id === room.hostId,
    hasGuessed: Boolean(player.hasGuessed)
  };
}

function getMaskedWord() {
  if (!room.currentWord) {
    return "";
  }
  return room.currentWord
    .split("")
    .map((char) => (char === " " ? " " : "_"))
    .join(" ");
}

function buildStateFor(socketId) {
  const currentPlayer = room.players.find((player) => player.id === socketId);
  if (!currentPlayer) {
    return {
      roomCode: null,
      phase: "idle",
      hostId: null,
      players: [],
      round: 0,
      totalRounds: TOTAL_ROUNDS,
      turnIndex: 0,
      currentDrawerId: null,
      timer: TURN_SECONDS,
      maxPlayers: MAX_PLAYERS,
      turnSeconds: TURN_SECONDS,
      strokes: [],
      chat: [],
      word: ""
    };
  }

  return {
    roomCode: room.code,
    phase: room.phase,
    hostId: room.hostId,
    players: room.players.map(publicPlayer),
    round: room.round,
    totalRounds: TOTAL_ROUNDS,
    turnIndex: room.turnIndex,
    currentDrawerId: room.currentDrawerId,
    timer: room.timer,
    maxPlayers: MAX_PLAYERS,
    turnSeconds: TURN_SECONDS,
    strokes: room.strokes,
    chat: room.chat,
    word:
      room.currentDrawerId === socketId && room.currentWord
        ? room.currentWord
        : getMaskedWord()
  };
}

function emitState() {
  room.players.forEach((player) => {
    io.to(player.id).emit("roomState", buildStateFor(player.id));
  });
}

function systemMessage(text) {
  room.chat.push({
    id: `${Date.now()}-${Math.random()}`,
    type: "system",
    text
  });
  room.chat = room.chat.slice(-100);
}

function broadcastSystemMessage(text) {
  systemMessage(text);
  emitState();
}

function chooseWord() {
  const available = WORDS.filter((word) => !room.usedWords.includes(word));
  const pool = available.length > 0 ? available : WORDS;
  const selected = pool[Math.floor(Math.random() * pool.length)];
  room.usedWords.push(selected);
  return selected;
}

function getConnectedPlayers() {
  return room.players.filter((player) => player.connected);
}

function finishGame() {
  clearTimers();
  room.phase = "finished";
  room.currentWord = null;
  room.currentDrawerId = null;
  room.turnEndsAt = null;
  room.timer = 0;
  room.guessedPlayerIds = [];
  room.players.forEach((player) => {
    player.hasGuessed = false;
  });
  systemMessage("La partida ha terminado.");
  emitState();
}

function advanceTurn() {
  clearTimers();
  const connectedPlayers = getConnectedPlayers();
  if (connectedPlayers.length < 2) {
    room.phase = "lobby";
    room.currentDrawerId = null;
    room.currentWord = null;
    room.timer = TURN_SECONDS;
    broadcastSystemMessage("Se necesitan al menos 2 jugadores conectados para continuar.");
    return;
  }

  const drawerSequence = room.players.filter((player) => player.connected);
  if (room.round >= TOTAL_ROUNDS || drawerSequence.length === 0) {
    finishGame();
    return;
  }

  if (room.currentDrawerId) {
    room.turnIndex += 1;
    if (room.turnIndex >= drawerSequence.length) {
      room.turnIndex = 0;
      room.round += 1;
    }
  } else if (room.round === 0) {
    room.round = 1;
    room.turnIndex = 0;
  }

  if (room.round > TOTAL_ROUNDS) {
    finishGame();
    return;
  }

  const nextDrawer = drawerSequence[room.turnIndex];
  if (!nextDrawer) {
    finishGame();
    return;
  }

  room.phase = "playing";
  room.currentDrawerId = nextDrawer.id;
  room.currentWord = chooseWord();
  room.turnEndsAt = Date.now() + TURN_SECONDS * 1000;
  room.timer = TURN_SECONDS;
  room.strokes = [];
  room.guessedPlayerIds = [];
  room.players.forEach((player) => {
    player.hasGuessed = false;
  });
  systemMessage(`Turno de ${nextDrawer.name}.`);
  emitState();

  room.tickInterval = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((room.turnEndsAt - Date.now()) / 1000));
    room.timer = remaining;
    emitState();
  }, 1000);

  room.turnTimeout = setTimeout(() => {
    systemMessage(`Se acabó el tiempo. La palabra era "${room.currentWord}".`);
    advanceTurn();
  }, TURN_SECONDS * 1000);
}

function maybeEndTurnEarly() {
  const eligibleGuessers = room.players.filter(
    (player) => player.connected && player.id !== room.currentDrawerId
  );
  const guessedCount = eligibleGuessers.filter((player) => player.hasGuessed).length;
  if (eligibleGuessers.length > 0 && guessedCount >= eligibleGuessers.length) {
    systemMessage(`Todos han acertado. La palabra era "${room.currentWord}".`);
    advanceTurn();
  }
}

function ensureRoomExists(socket) {
  if (!room.code) {
    socket.emit("errorMessage", "Todavía no existe una sala. Crea una primero.");
    return false;
  }
  return true;
}

function attachPlayer(socket, name) {
  const player = {
    id: socket.id,
    name: name.trim().slice(0, 24),
    score: 0,
    connected: true,
    hasGuessed: false
  };
  room.players.push(player);
  return player;
}

function removePlayer(socket, options = {}) {
  const playerIndex = room.players.findIndex((entry) => entry.id === socket.id);
  if (playerIndex === -1) {
    return;
  }

  const [player] = room.players.splice(playerIndex, 1);
  const wasDrawer = player.id === room.currentDrawerId;
  const wasHost = player.id === room.hostId;
  const message = options.reasonMessage || `${player.name} se ha desconectado.`;

  socket.leave(room.code || undefined);

  if (room.players.length === 0) {
    resetMatchState(false);
    if (options.emitLeftRoom) {
      socket.emit("leftRoom");
    }
    return;
  }

  if (wasHost) {
    room.hostId = room.players[0].id;
    systemMessage(`${room.players[0].name} es ahora el host.`);
  }

  systemMessage(message);

  if (room.phase === "playing") {
    if (wasDrawer) {
      systemMessage("El dibujante ha salido. Pasando al siguiente turno.");
      if (options.emitLeftRoom) {
        socket.emit("leftRoom");
      }
      advanceTurn();
      return;
    }

    const connectedGuessers = room.players.filter(
      (entry) => entry.id !== room.currentDrawerId
    );
    if (connectedGuessers.length === 0) {
      if (options.emitLeftRoom) {
        socket.emit("leftRoom");
      }
      advanceTurn();
      return;
    }
  }

  emitState();
  if (options.emitLeftRoom) {
    socket.emit("leftRoom");
  }
}

io.on("connection", (socket) => {
  socket.emit("roomState", buildStateFor(socket.id));

  socket.on("createRoom", ({ name }) => {
    const cleanName = String(name || "").trim();
    if (!cleanName) {
      socket.emit("errorMessage", "Introduce un nombre válido.");
      return;
    }
    if (room.code && room.players.length > 0) {
      socket.emit("errorMessage", "Ya existe una sala activa en esta instancia.");
      return;
    }

    resetMatchState(false);
    room.code = makeRoomCode();
    room.phase = "lobby";
    room.hostId = socket.id;
    attachPlayer(socket, cleanName);
    socket.join(room.code);
    systemMessage(`${cleanName} ha creado la sala.`);
    emitState();
  });

  socket.on("joinRoom", ({ roomCode, name }) => {
    const cleanName = String(name || "").trim();
    const cleanCode = String(roomCode || "").trim().toUpperCase();
    if (!cleanName) {
      socket.emit("errorMessage", "Introduce un nombre válido.");
      return;
    }
    if (!ensureRoomExists(socket)) {
      return;
    }
    if (cleanCode !== room.code) {
      socket.emit("errorMessage", "Código de sala incorrecto.");
      return;
    }
    if (room.players.length >= MAX_PLAYERS) {
      socket.emit("errorMessage", "La sala está llena.");
      return;
    }
    if (room.phase !== "lobby") {
      socket.emit("errorMessage", "La partida ya está en curso.");
      return;
    }

    attachPlayer(socket, cleanName);
    socket.join(room.code);
    systemMessage(`${cleanName} se ha unido a la sala.`);
    emitState();
  });

  socket.on("startGame", () => {
    if (socket.id !== room.hostId) {
      socket.emit("errorMessage", "Solo el host puede iniciar la partida.");
      return;
    }
    if (room.players.filter((player) => player.connected).length < 2) {
      socket.emit("errorMessage", "Se necesitan al menos 2 jugadores.");
      return;
    }
    room.round = 0;
    room.turnIndex = 0;
    room.usedWords = [];
    room.chat = [];
    systemMessage("La partida comienza.");
    advanceTurn();
  });

  socket.on("restartGame", () => {
    if (socket.id !== room.hostId) {
      socket.emit("errorMessage", "Solo el host puede reiniciar la partida.");
      return;
    }
    resetMatchState(true);
    room.phase = "lobby";
    systemMessage("La sala está lista para una nueva partida.");
    emitState();
  });

  socket.on("drawStroke", (stroke) => {
    if (room.phase !== "playing" || socket.id !== room.currentDrawerId) {
      return;
    }
    const sanitized = {
      color: typeof stroke?.color === "string" ? stroke.color.slice(0, 16) : "#111111",
      points: Array.isArray(stroke?.points)
        ? stroke.points
            .filter(
              (point) =>
                point &&
                Number.isFinite(point.x) &&
                Number.isFinite(point.y)
            )
            .slice(0, 200)
        : []
    };
    if (sanitized.points.length < 2) {
      return;
    }
    room.strokes.push(sanitized);
    room.strokes = room.strokes.slice(-400);
    socket.to(room.code).emit("strokeDrawn", sanitized);
  });

  socket.on("clearCanvas", () => {
    if (room.phase !== "playing" || socket.id !== room.currentDrawerId) {
      return;
    }
    room.strokes = [];
    io.to(room.code).emit("canvasCleared");
    emitState();
  });

  socket.on("chatMessage", ({ text }) => {
    const player = room.players.find((entry) => entry.id === socket.id);
    const messageText = String(text || "").trim().slice(0, 120);
    if (!player || !messageText) {
      return;
    }

    if (room.phase === "playing" && socket.id !== room.currentDrawerId) {
      if (!player.hasGuessed && normalizeGuess(messageText) === normalizeGuess(room.currentWord)) {
        player.hasGuessed = true;
        room.guessedPlayerIds.push(player.id);
        const awardedGuessPoints = Math.max(15, room.timer);
        player.score += awardedGuessPoints;
        const drawer = room.players.find((entry) => entry.id === room.currentDrawerId);
        if (drawer) {
          drawer.score += 10;
        }
        systemMessage(`${player.name} ha acertado la palabra y suma ${awardedGuessPoints} puntos.`);
        emitState();
        maybeEndTurnEarly();
        return;
      }
    }

    room.chat.push({
      id: `${Date.now()}-${Math.random()}`,
      type: "chat",
      playerId: player.id,
      playerName: player.name,
      text: messageText
    });
    room.chat = room.chat.slice(-100);
    emitState();
  });

  socket.on("nextTurn", () => {
    if (socket.id !== room.hostId) {
      return;
    }
    if (room.phase === "playing") {
      systemMessage(`Turno saltado. La palabra era "${room.currentWord}".`);
      advanceTurn();
    }
  });

  socket.on("leaveRoom", () => {
    removePlayer(socket, {
      reasonMessage: `${room.players.find((entry) => entry.id === socket.id)?.name || "Un jugador"} ha salido de la sala.`,
      emitLeftRoom: true
    });
  });

  socket.on("disconnect", () => {
    removePlayer(socket);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Pinturillo LAN escuchando en ${HOST}:${PORT}`);
});
