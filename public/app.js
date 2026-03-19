const socket = io();

const state = {
  selfId: null,
  roomCode: null,
  phase: "idle",
  hostId: null,
  players: [],
  round: 0,
  totalRounds: 3,
  currentDrawerId: null,
  timer: 0,
  strokes: [],
  chat: [],
  word: "",
  color: "#111111",
  drawing: false,
  currentStroke: []
};

const elements = {
  statusBadge: document.getElementById("statusBadge"),
  nameInput: document.getElementById("nameInput"),
  roomCodeInput: document.getElementById("roomCodeInput"),
  createButton: document.getElementById("createButton"),
  joinButton: document.getElementById("joinButton"),
  startButton: document.getElementById("startButton"),
  restartButton: document.getElementById("restartButton"),
  nextTurnButton: document.getElementById("nextTurnButton"),
  leaveButton: document.getElementById("leaveButton"),
  roomCodeValue: document.getElementById("roomCodeValue"),
  phaseValue: document.getElementById("phaseValue"),
  wordValue: document.getElementById("wordValue"),
  timerValue: document.getElementById("timerValue"),
  roundValue: document.getElementById("roundValue"),
  playersCount: document.getElementById("playersCount"),
  playersList: document.getElementById("playersList"),
  chatMessages: document.getElementById("chatMessages"),
  chatInput: document.getElementById("chatInput"),
  sendChatButton: document.getElementById("sendChatButton"),
  board: document.getElementById("board"),
  drawHint: document.getElementById("drawHint"),
  clearCanvasButton: document.getElementById("clearCanvasButton"),
  colorBar: document.getElementById("colorBar")
};

const context = elements.board.getContext("2d");
context.lineCap = "round";
context.lineJoin = "round";
context.lineWidth = 4;

function getName() {
  return elements.nameInput.value.trim();
}

function resetRoomState() {
  state.roomCode = null;
  state.phase = "idle";
  state.hostId = null;
  state.players = [];
  state.round = 0;
  state.currentDrawerId = null;
  state.timer = 0;
  state.strokes = [];
  state.chat = [];
  state.word = "";
  state.drawing = false;
  state.currentStroke = [];
}

function render() {
  elements.statusBadge.textContent = socket.connected ? "Conectado" : "Sin conectar";
  elements.roomCodeValue.textContent = state.roomCode || "----";
  elements.phaseValue.textContent = phaseLabel(state.phase);
  elements.wordValue.textContent = state.word || "-";
  elements.timerValue.textContent = String(state.timer || 0);
  elements.roundValue.textContent = `${state.round} / ${state.totalRounds}`;
  elements.playersCount.textContent = `${state.players.length} / 8`;

  const amHost = state.selfId === state.hostId;
  const inLobby = state.phase === "lobby";
  const inFinished = state.phase === "finished";
  const inRoom = Boolean(state.roomCode);
  const canDraw = state.phase === "playing" && state.selfId === state.currentDrawerId;

  elements.startButton.disabled = !(amHost && inLobby && state.players.length >= 2);
  elements.restartButton.disabled = !(amHost && inFinished);
  elements.nextTurnButton.disabled = !(amHost && state.phase === "playing");
  elements.leaveButton.disabled = !inRoom;
  elements.createButton.disabled = inRoom;
  elements.joinButton.disabled = inRoom;
  elements.nameInput.disabled = inRoom;
  elements.roomCodeInput.disabled = inRoom;
  elements.clearCanvasButton.disabled = !canDraw;
  elements.chatInput.disabled = !inRoom || state.phase === "idle";
  elements.sendChatButton.disabled = !inRoom || state.phase === "idle";
  elements.drawHint.textContent = canDraw
    ? "Tu turno: dibuja para que el resto acierte."
    : "Solo el dibujante actual puede usar el canvas.";

  renderPlayers();
  renderChat();
  redrawCanvas();
}

function phaseLabel(phase) {
  if (phase === "lobby") return "Esperando jugadores";
  if (phase === "playing") return "Partida en curso";
  if (phase === "finished") return "Partida terminada";
  return "Esperando sala";
}

function renderPlayers() {
  elements.playersList.innerHTML = "";
  const sortedPlayers = [...state.players].sort((a, b) => b.score - a.score);
  sortedPlayers.forEach((player) => {
    const item = document.createElement("li");
    if (player.id === state.currentDrawerId) {
      item.classList.add("is-drawer");
    }

    const name = document.createElement("div");
    name.innerHTML = `<div class="player-name">${escapeHtml(player.name)}</div>
      <div class="player-meta">${player.isHost ? "Host" : "Jugador"}${player.hasGuessed ? " · Acertó" : ""}</div>`;

    const score = document.createElement("strong");
    score.textContent = `${player.score} pts`;

    item.appendChild(name);
    item.appendChild(score);
    elements.playersList.appendChild(item);
  });
}

function renderChat() {
  elements.chatMessages.innerHTML = "";
  state.chat.forEach((message) => {
    const item = document.createElement("div");
    item.className = `chat-message ${message.type === "system" ? "system" : ""}`;
    if (message.type === "chat") {
      item.innerHTML = `<div class="chat-author">${escapeHtml(message.playerName)}</div>
        <div>${escapeHtml(message.text)}</div>`;
    } else {
      item.textContent = message.text;
    }
    elements.chatMessages.appendChild(item);
  });
  elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

function redrawCanvas() {
  context.clearRect(0, 0, elements.board.width, elements.board.height);
  state.strokes.forEach(drawStrokeLocally);
}

function drawStrokeLocally(stroke) {
  const points = stroke.points || [];
  if (points.length < 2) return;
  context.strokeStyle = stroke.color || "#111111";
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index].x, points[index].y);
  }
  context.stroke();
}

function getCanvasPoint(event) {
  const rect = elements.board.getBoundingClientRect();
  const source = event.touches ? event.touches[0] : event;
  const scaleX = elements.board.width / rect.width;
  const scaleY = elements.board.height / rect.height;
  return {
    x: (source.clientX - rect.left) * scaleX,
    y: (source.clientY - rect.top) * scaleY
  };
}

function canDraw() {
  return state.phase === "playing" && state.selfId === state.currentDrawerId;
}

function startStroke(event) {
  if (!canDraw()) return;
  event.preventDefault();
  state.drawing = true;
  state.currentStroke = [getCanvasPoint(event)];
}

function moveStroke(event) {
  if (!state.drawing || !canDraw()) return;
  event.preventDefault();
  state.currentStroke.push(getCanvasPoint(event));
  drawPreview();
}

function endStroke() {
  if (!state.drawing || !canDraw()) return;
  state.drawing = false;
  if (state.currentStroke.length < 2) {
    state.currentStroke = [];
    return;
  }
  const stroke = { color: state.color, points: state.currentStroke };
  state.strokes.push(stroke);
  socket.emit("drawStroke", stroke);
  state.currentStroke = [];
  redrawCanvas();
}

function drawPreview() {
  redrawCanvas();
  if (state.currentStroke.length < 2) return;
  drawStrokeLocally({ color: state.color, points: state.currentStroke });
}

function submitChat() {
  const text = elements.chatInput.value.trim();
  if (!text) return;
  socket.emit("chatMessage", { text });
  elements.chatInput.value = "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

socket.on("connect", () => {
  state.selfId = socket.id;
  render();
});

socket.on("disconnect", () => {
  resetRoomState();
  redrawCanvas();
  render();
});

socket.on("roomState", (nextState) => {
  Object.assign(state, nextState);
  render();
});

socket.on("leftRoom", () => {
  resetRoomState();
  redrawCanvas();
  render();
});

socket.on("strokeDrawn", (stroke) => {
  state.strokes.push(stroke);
  redrawCanvas();
});

socket.on("canvasCleared", () => {
  state.strokes = [];
  redrawCanvas();
});

socket.on("errorMessage", (message) => {
  window.alert(message);
});

elements.createButton.addEventListener("click", () => {
  socket.emit("createRoom", { name: getName() });
});

elements.joinButton.addEventListener("click", () => {
  socket.emit("joinRoom", {
    roomCode: elements.roomCodeInput.value.toUpperCase(),
    name: getName()
  });
});

elements.startButton.addEventListener("click", () => socket.emit("startGame"));
elements.restartButton.addEventListener("click", () => socket.emit("restartGame"));
elements.nextTurnButton.addEventListener("click", () => socket.emit("nextTurn"));
elements.leaveButton.addEventListener("click", () => socket.emit("leaveRoom"));
elements.sendChatButton.addEventListener("click", submitChat);
elements.chatInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    submitChat();
  }
});

elements.clearCanvasButton.addEventListener("click", () => {
  socket.emit("clearCanvas");
});

elements.colorBar.querySelectorAll(".color-swatch").forEach((button) => {
  button.addEventListener("click", () => {
    state.color = button.dataset.color;
    elements.colorBar.querySelectorAll(".color-swatch").forEach((item) => {
      item.classList.toggle("active", item === button);
    });
  });
});

elements.board.addEventListener("mousedown", startStroke);
elements.board.addEventListener("mousemove", moveStroke);
elements.board.addEventListener("mouseup", endStroke);
elements.board.addEventListener("mouseleave", endStroke);
elements.board.addEventListener("touchstart", startStroke, { passive: false });
elements.board.addEventListener("touchmove", moveStroke, { passive: false });
elements.board.addEventListener("touchend", endStroke);

render();
