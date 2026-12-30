// ===== 1. Ambil elemen HTML =====
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const scoreText = document.getElementById("score");
const levelText = document.getElementById("level");
const bestText = document.getElementById("best");
const livesBox = document.getElementById("lives");
const panel = document.getElementById("panel");
const panelTitle = document.getElementById("panel-title");
const panelText = document.getElementById("panel-text");
const startBtn = document.getElementById("start-btn");

// ===== 2. Tetapan game (cuba ubah nilai di sini) =====
const MAX_LIVES = 3;
const ITEM_SIZE = 60;
const BASKET_SPEED = 600;     // piksel sesaat
const BOMB_CHANCE = 0.2;      // 0.2 = 20%
const POINTS_PER_LEVEL = 100;

const FRUITS = [
  { name: "epal", points: 10 },
  { name: "oren", points: 10 },
  { name: "pisang", points: 15 },
  { name: "tembikai", points: 20 }
];

// ===== 3. Muatkan gambar =====
const images = {};
for (const name of ["latar", "bakul", "bom", "epal", "oren", "pisang", "tembikai"]) {
  images[name] = new Image();
  images[name].src = "images/" + name + ".png";
}

// ===== 4. Keadaan game =====
const basket = { x: 340, y: 405, width: 120, height: 80 };
const keys = { left: false, right: false };
let items = [];
let score = 0;
let level = 1;
let lives = MAX_LIVES;
let best = Number(localStorage.getItem("tangkapBuahBest")) || 0;
let playing = false;
let spawnTimer = 0;
let lastTime = 0;

// ===== 5. Fungsi utama =====
function startGame() {
  items = [];
  score = 0;
  level = 1;
  lives = MAX_LIVES;
  spawnTimer = 0;
  basket.x = (canvas.width - basket.width) / 2;
  playing = true;
  panel.hidden = true;
  updateInfo();
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function gameLoop(time) {
  if (!playing) return;

  // Masa sejak bingkai terakhir (saat), supaya laju sama di semua komputer
  const seconds = Math.min(Math.max(time - lastTime, 0) / 1000, 0.05);
  lastTime = time;

  moveBasket(seconds);
  spawnItems(seconds);
  moveItems(seconds);
  draw();

  requestAnimationFrame(gameLoop);
}

function moveBasket(seconds) {
  if (keys.left) basket.x -= BASKET_SPEED * seconds;
  if (keys.right) basket.x += BASKET_SPEED * seconds;
  keepBasketInside();
}

function keepBasketInside() {
  basket.x = Math.max(0, Math.min(canvas.width - basket.width, basket.x));
}

function spawnItems(seconds) {
  spawnTimer -= seconds;
  if (spawnTimer > 0) return;

  const isBomb = Math.random() < BOMB_CHANCE;
  const fruit = FRUITS[Math.floor(Math.random() * FRUITS.length)];

  items.push({
    name: isBomb ? "bom" : fruit.name,
    points: isBomb ? 0 : fruit.points,
    isBomb: isBomb,
    x: Math.random() * (canvas.width - ITEM_SIZE),
    y: -ITEM_SIZE,
    speed: 130 + level * 25 + Math.random() * 50
  });

  // Makin tinggi tahap, makin kerap item jatuh
  spawnTimer = Math.max(0.45, 1.2 - level * 0.1);
}

function moveItems(seconds) {
  for (const item of items) {
    item.y += item.speed * seconds;

    if (isCaught(item)) {
      item.done = true;
      if (item.isBomb) {
        loseLife();
      } else {
        addScore(item.points);
      }
    } else if (item.y > canvas.height) {
      item.done = true;
      if (!item.isBomb) loseLife();
    }
  }

  // Buang item yang sudah ditangkap atau jatuh ke tanah
  items = items.filter(function (item) {
    return !item.done;
  });
}

// Semak pelanggaran: tengah item berada di mulut bakul
function isCaught(item) {
  const centerX = item.x + ITEM_SIZE / 2;
  const bottom = item.y + ITEM_SIZE;
  return (
    centerX > basket.x &&
    centerX < basket.x + basket.width &&
    bottom > basket.y + 30 &&
    item.y < basket.y + 30
  );
}

function addScore(points) {
  score += points;
  level = Math.floor(score / POINTS_PER_LEVEL) + 1;
  updateInfo();
}

function loseLife() {
  if (lives === 0) return;
  lives--;
  updateInfo();
  if (lives === 0) endGame();
}

function endGame() {
  playing = false;
  const newRecord = score > best;
  if (newRecord) {
    best = score;
    localStorage.setItem("tangkapBuahBest", best);
  }
  updateInfo();
  panelTitle.textContent = newRecord ? "Rekod baharu!" : "Game tamat";
  panelText.textContent = "Skor anda " + score + ", sampai tahap " + level + ".";
  startBtn.textContent = "Main lagi";
  panel.hidden = false;
  startBtn.focus();
}

// ===== 6. Paparan =====
function draw() {
  ctx.drawImage(images.latar, 0, 0, canvas.width, canvas.height);
  for (const item of items) {
    ctx.drawImage(images[item.name], item.x, item.y, ITEM_SIZE, ITEM_SIZE);
  }
  ctx.drawImage(images.bakul, basket.x, basket.y, basket.width, basket.height);
}

function updateInfo() {
  scoreText.textContent = score;
  levelText.textContent = level;
  bestText.textContent = best;
  livesBox.setAttribute("aria-label", lives + " nyawa");
  livesBox.innerHTML = "";
  for (let i = 0; i < MAX_LIVES; i++) {
    const heart = document.createElement("img");
    heart.src = "images/nyawa.png";
    heart.alt = "";
    if (i >= lives) heart.className = "lost";
    livesBox.appendChild(heart);
  }
}

// ===== 7. Kawalan =====
document.addEventListener("keydown", function (event) {
  if (event.key === "ArrowLeft") keys.left = true;
  if (event.key === "ArrowRight") keys.right = true;
});

document.addEventListener("keyup", function (event) {
  if (event.key === "ArrowLeft") keys.left = false;
  if (event.key === "ArrowRight") keys.right = false;
});

// "pointer" meliputi tetikus dan sentuhan jari
function followPointer(event) {
  const box = canvas.getBoundingClientRect();
  const scale = canvas.width / box.width;
  basket.x = (event.clientX - box.left) * scale - basket.width / 2;
  keepBasketInside();
}

canvas.addEventListener("pointermove", followPointer);
canvas.addEventListener("pointerdown", followPointer);
startBtn.addEventListener("click", startGame);

// ===== 8. Paparan awal =====
updateInfo();
window.addEventListener("load", draw);
