// server.js
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const players = {};

io.on("connection", (socket) => {
  players[socket.id] = {
    id: socket.id,
    name: "Player",
    x: 0,
    z: 0,
    health: 100,
    weapon: "Sword"
  };

  socket.emit("welcome", socket.id);
  socket.emit("players", Object.values(players));
  socket.broadcast.emit("players", Object.values(players));

  socket.on("join", (name) => {
    if (typeof name !== "string") return;
    players[socket.id].name =
      name.trim().slice(0, 16) || "Player";
    io.emit("players", Object.values(players));
  });

  socket.on("move", (position) => {
    if (!position) return;

    const x = Number(position.x);
    const z = Number(position.z);

    if (!Number.isFinite(x) || !Number.isFinite(z)) return;

    players[socket.id].x = Math.max(-100, Math.min(100, x));
    players[socket.id].z = Math.max(-100, Math.min(100, z));

    socket.broadcast.emit("playerMoved", players[socket.id]);
  });

  socket.on("weapon", (weapon) => {
    const allowed = [
      "Sword", "Axe", "Mace", "Spear",
      "Trident", "Bow", "Shield"
    ];

    if (allowed.includes(weapon)) {
      players[socket.id].weapon = weapon;
    }
  });

  socket.on("chat", (message) => {
    if (typeof message !== "string") return;

    const clean = message.trim().slice(0, 200);
    if (!clean) return;

    io.emit("chat", {
      name: players[socket.id].name,
      message: clean
    });
  });

  socket.on("attack", () => {
    const attacker = players[socket.id];
    if (!attacker) return;

    let target = null;
    let nearest = 3;

    for (const id in players) {
      if (id === socket.id) continue;

      const p = players[id];
      const distance = Math.hypot(
        p.x - attacker.x,
        p.z - attacker.z
      );

      if (distance < nearest) {
        nearest = distance;
        target = p;
      }
    }

    if (target) {
      target.health = Math.max(0, target.health - 10);

      io.emit("healthUpdate", {
        id: target.id,
        health: target.health
      });

      if (target.health === 0) {
        io.emit("playerDown", {
          name: target.name
        });
        target.health = 100;

        io.emit("healthUpdate", {
          id: target.id,
          health: 100
        });
      }
    }
  });

  socket.on("disconnect", () => {
    delete players[socket.id];
    io.emit("players", Object.values(players));
    io.emit("playerLeft", socket.id);
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log("GGMAXCRAFT running on port " + PORT);
});
