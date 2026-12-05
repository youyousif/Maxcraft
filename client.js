
const chatBox = document.getElementById("chat");
const messageInput = document.getElementById("message");

function sendChat() {
  const message = messageInput.value.trim();

  if (!message) return;

  socket.emit("chat", message);
  messageInput.value = "";
}

socket.on("chat", (data) => {
  const line = document.createElement("div");
  line.textContent = data.name + ": " + data.message;
  chatBox.appendChild(line);
  chatBox.scrollTop = chatBox.scrollHeight;
});

socket.on("players", (list) => {
  document.getElementById("players").textContent =
    "Players: " + list.length;
});
