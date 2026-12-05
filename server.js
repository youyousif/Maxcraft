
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
    z: 0
  };

  socket.emit("welcome", socket.id);
  io.emit("players", Object.values(players));

  socket.on("join", (name) => {
    if (typeof name === "string") {
      players[socket.id].name = name.slice(0, 16);
      io.emit("players", Object.values(players));
    }
  });

  socket.on("move", (position) => {
    if (!position) return;

    const x = Number(position.x);
    const z = Number(position.z);

    if (!Number.isFinite(x) || !Number.isFinite(z)) return;

    players[socket.id].x = Math.max(-500, Math.min(500, x));
    players[socket.id].z = Math.max(-500, Math.min(500, z));

    socket.broadcast.emit("playerMoved", players[socket.id]);
  });

  socket.on("chat", (message) => {
    if (typeof message !== "string") return;
    io.emit("chat", {
      name: players[socket.id].name,
      message: message.slice(0, 200)
    });
  });

  socket.on("disconnect", () => {
    delete players[socket.id];
    io.emit("players", Object.values(players));
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
  console.log("GGMAXCRAFT is running on port " + PORT);
});
