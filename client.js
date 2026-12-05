const socket = io();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  500
);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

// Lighting
scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 1);
sunlight.position.set(10, 20, 10);
scene.add(sunlight);

// Ground
const ground = new THREE.Mesh(
  new THREE.BoxGeometry(100, 1, 100),
  new THREE.MeshStandardMaterial({ color: 0x398c36 })
);
ground.position.y = -0.6;
scene.add(ground);

// Block world
for (let x = -20; x <= 20; x += 4) {
  for (let z = -20; z <= 20; z += 4) {
    if ((x * z) % 5 !== 0) continue;

    const block = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.5, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x777777 })
    );

    block.position.set(x, 0.65, z);
    scene.add(block);
  }
}

// Local player
const player = new THREE.Mesh(
  new THREE.BoxGeometry(1, 2, 1),
  new THREE.MeshStandardMaterial({ color: 0x2040ff })
);
player.position.y = 0.5;
scene.add(player);

camera.position.set(0, 5, 8);
camera.lookAt(player.position);

const others = {};
const keys = {};

let health = 100;
let selectedWeapon = "Sword";
let moveTimer = 0;

const playerName =
  prompt("Enter your GGMAXCRAFT name") || "Player";

socket.emit("join", playerName);

// Other players
function updatePlayers(list) {
  document.getElementById("players").textContent =
    "Players: " + list.length;

  const seen = new Set();

  list.forEach((data) => {
    if (data.id === socket.id) return;

    seen.add(data.id);

    if (!others[data.id]) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1, 2, 1),
        new THREE.MeshStandardMaterial({ color: 0xff3333 })
      );

      scene.add(mesh);
      others[data.id] = mesh;
    }

    others[data.id].position.set(data.x, 0.5, data.z);
  });

  Object.keys(others).forEach((id) => {
    if (!seen.has(id)) {
      scene.remove(others[id]);
      delete others[id];
    }
  });
}

socket.on("players", updatePlayers);

socket.on("playerMoved", (data) => {
  if (!others[data.id]) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 2, 1),
      new THREE.MeshStandardMaterial({ color: 0xff3333 })
    );

    scene.add(mesh);
    others[data.id] = mesh;
  }

  others[data.id].position.set(data.x, 0.5, data.z);
});

socket.on("playerLeft", (id) => {
  if (others[id]) {
    scene.remove(others[id]);
    delete others[id];
  }
});

// Keyboard controls
window.addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
});

window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

// Mobile controls
function bindButton(id, key) {
  const button = document.getElementById(id);

  button.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    keys[key] = true;
  });

  ["pointerup", "pointerleave", "pointercancel"].forEach(event => {
    button.addEventListener(event, () => {
      keys[key] = false;
    });
  });
}

bindButton("up", "w");
bindButton("down", "s");
bindButton("left", "a");
bindButton("right", "d");

// Weapon selection
function selectWeapon(weapon) {
  selectedWeapon = weapon;

  document.getElementById("weaponName").textContent =
    "Weapon: " + weapon;

  socket.emit("weapon", weapon);
}

// Basic test attack
function attack() {
  if (selectedWeapon === "Shield") {
    alert("Shield selected!");
    return;
  }

  socket.emit("attack");
}

socket.on("healthUpdate", (data) => {
  if (data.id === socket.id) {
    health = data.health;
    document.getElementById("health").textContent =
      "Health: " + health;
  }
});

socket.on("playerDown", (data) => {
  alert(data.name + " was defeated!");
});

// Chat
function sendChat() {
  const input = document.getElementById("message");
  const message = input.value.trim();

  if (!message) return;

  socket.emit("chat", message);
  input.value = "";
}

document.getElementById("message")
  .addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendChat();
  });

socket.on("chat", (data) => {
  const line = document.createElement("div");
  line.textContent = data.name + ": " + data.message;

  const chat = document.getElementById("chat");
  chat.appendChild(line);
  chat.scrollTop = chat.scrollHeight;
});

// Game loop
function animate() {
  requestAnimationFrame(animate);

  if (keys["w"] || keys["arrowup"]) player.position.z -= 0.09;
  if (keys["s"] || keys["arrowdown"]) player.position.z += 0.09;
  if (keys["a"] || keys["arrowleft"]) player.position.x -= 0.09;
  if (keys["d"] || keys["arrowright"]) player.position.x += 0.09;

  player.position.x = Math.max(-100, Math.min(100, player.position.x));
  player.position.z = Math.max(-100, Math.min(100, player.position.z));

  camera.position.x = player.position.x;
  camera.position.z = player.position.z + 8;
  camera.position.y = 5;
  camera.lookAt(player.position);

  moveTimer++;

  if (moveTimer >= 3) {
    socket.emit("move", {
      x: player.position.x,
      z: player.position.z
    });

    moveTimer = 0;
  }

  renderer.render(scene, camera);
}

animate();

// Resize
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
});
