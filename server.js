const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_req, res) => res.json({ ok: true, game: "LIGHT WAR" }));

const rooms = new Map();

function publicPlayers(room) {
  return [...room.players.values()].map(p => ({
    id: p.id, name: p.name, hp: p.hp, alive: p.alive, score: p.score
  }));
}
function broadcastState(code) {
  const room = rooms.get(code);
  if (room) io.to(code).emit("state", {
    players: publicPlayers(room),
    started: room.players.size === 2
  });
}
function cleanRoom(code) {
  const room = rooms.get(code);
  if (room && room.players.size === 0) rooms.delete(code);
}

io.on("connection", socket => {
  socket.on("join-room", ({ code, name }) => {
    code = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    name = String(name || "Jogador").trim().slice(0, 18) || "Jogador";
    if (!code) return socket.emit("join-error", "Digite um código de sala.");
    let room = rooms.get(code);
    if (!room) {
      room = { players: new Map() };
      rooms.set(code, room);
    }
    if (room.players.size >= 2) return socket.emit("join-error", "Essa sala já está cheia.");
    if ([...room.players.values()].some(p => p.name.toLowerCase() === name.toLowerCase()))
      name = name + " 2";

    room.players.set(socket.id, { id: socket.id, name, hp: 100, alive: true, score: 0 });
    socket.join(code);
    socket.data.room = code;
    socket.emit("joined", { code, id: socket.id });
    broadcastState(code);

    socket.to(code).emit("peer-joined", { id: socket.id });
  });

  socket.on("signal", ({ to, data }) => {
    if (to && data) io.to(to).emit("signal", { from: socket.id, data });
  });

  socket.on("shoot", ({ targetId }) => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room || !room.players.has(socket.id) || !room.players.has(targetId)) return;
    const shooter = room.players.get(socket.id);
    const target = room.players.get(targetId);
    if (!shooter.alive || !target.alive || shooter.id === target.id) return;

    target.hp = Math.max(0, target.hp - 34);
    const eliminated = target.hp === 0;
    if (eliminated) {
      target.alive = false;
      shooter.score += 1;
      io.to(code).emit("elimination", {
        victimId: target.id, killerId: shooter.id,
        victimName: target.name, killerName: shooter.name
      });
      setTimeout(() => {
        const current = rooms.get(code);
        const player = current && current.players.get(target.id);
        if (player) {
          player.hp = 100;
          player.alive = true;
          io.to(code).emit("respawn", { playerId: player.id });
          broadcastState(code);
        }
      }, 5000);
    } else {
      io.to(code).emit("hit", { victimId: target.id, hp: target.hp });
    }
    broadcastState(code);
  });

  socket.on("disconnect", () => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room) return;
    room.players.delete(socket.id);
    socket.to(code).emit("peer-left");
    broadcastState(code);
    cleanRoom(code);
  });
});

server.listen(PORT, () => console.log(`LIGHT WAR running on ${PORT}`));