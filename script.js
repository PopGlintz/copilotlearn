/*
  Classic Snake - script.js
  Comments added for explanation of each section and function.
*/

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');

// Grid settings (tile size and number of columns/rows)
const tile = 20;           // pixels per tile
const cols = 24;           // grid width (number of tiles horizontally)
const rows = 18;           // grid height (number of tiles vertically)

// Set canvas pixel size based on grid
canvas.width = cols * tile;
canvas.height = rows * tile;

// Game state variables
let snake = [{ x: Math.floor(cols / 2), y: Math.floor(rows / 2) }]; // snake body as array of {x,y}, head at index 0
let dir = { x: 1, y: 0 }; // current movement direction (initially right)
let nextDir = { ...dir }; // queued direction to avoid reversing instantly
let food = null;          // current food position {x,y}
let score = 0;            // player score
let speed = 8;            // game ticks per second
let running = true;       // whether game updates are active
let gameOver = false;     // game over flag
let isPaused = false;     // pause state flag

// Obstacles
let obstacles = [];       // array of {x,y}
let baseObstacleCount = 6; // initial number of obstacles

// Return a random grid-aligned position
function randPos() {
  return { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
}

// Place obstacles randomly, avoiding snake, food and duplicates
function placeObstacles(count) {
  obstacles = [];
  const centerStart = { x: Math.floor(cols/2), y: Math.floor(rows/2) };
  let attemptsLimit = 500;
  while (obstacles.length < count) {
    let pos;
    let attempts = 0;
    do {
      pos = randPos();
      attempts++;
      if (attempts > attemptsLimit) break;
    } while (
      snake.some(s => s.x === pos.x && s.y === pos.y) ||
      (food && pos.x === food.x && pos.y === food.y) ||
      obstacles.some(o => o.x === pos.x && o.y === pos.y) ||
      (pos.x === centerStart.x && pos.y === centerStart.y) // avoid starting cell
    );
    if (attempts <= attemptsLimit) obstacles.push(pos);
    else break;
  }
}

// Place food at a random empty tile (not overlapping the snake or obstacles)
function placeFood() {
  let pos;
  let attempts = 0;
  do {
    pos = randPos();
    attempts++;
    if (attempts > 1000) break;
  } while (
    snake.some(s => s.x === pos.x && s.y === pos.y) ||
    obstacles.some(o => o.x === pos.x && o.y === pos.y)
  );
  food = pos;
}

// Reset game to initial state (used on restart)
function reset() {
  snake = [{ x: Math.floor(cols / 2), y: Math.floor(rows / 2) }];
  dir = { x: 1, y: 0 };
  nextDir = { ...dir };
  score = 0;
  speed = 8;
  gameOver = false;
  running = true;
  isPaused = false;
  // place obstacles first so food avoids them
  placeObstacles(baseObstacleCount);
  placeFood();
  scoreEl.textContent = score;

  // ensure the game loop timing restarts cleanly, redraw and ensure loop is running
  last = 0;
  draw();
  requestAnimationFrame(gameLoop);
}

// Update game state: move snake, handle collisions and eating
function update() {
  if (!running || isPaused) return;

  dir = nextDir;

  // compute new head position with wrapping
  const head = { 
    // Wrap around edges using modulo
    x: ((snake[0].x + dir.x) + cols) % cols,
    y: ((snake[0].y + dir.y) + rows) % rows 
  };

  // Only check for self collision and obstacles
  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    gameOver = true;
    running = false;
    return;
  }

  // Collision: obstacle
  if (obstacles.some(o => o.x === head.x && o.y === head.y)) {
    gameOver = true;
    running = false;
    return;
  }

  // Add new head to front of snake
  snake.unshift(head);

  // If we ate food, increase score and place new food; otherwise remove tail
  if (food && head.x === food.x && head.y === food.y) {
    score += 1;
    scoreEl.textContent = score;
    speed = Math.min(20, 8 + Math.floor(score / 4));
    if (score % 5 === 0) {
      baseObstacleCount = Math.min((cols * rows) - snake.length - 1, baseObstacleCount + 1);
      placeObstacles(baseObstacleCount);
    }
    placeFood();
  } else {
    snake.pop();
  }
}

// Draw the whole game (background, grid, food, snake, obstacles and game over overlay)
function draw() {
  // Clear background
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Optional: subtle grid lines for visual reference
  ctx.strokeStyle = '#080808';
  ctx.lineWidth = 1;
  for (let i = 0; i <= cols; i++) {
    ctx.beginPath();
    ctx.moveTo(i * tile, 0);
    ctx.lineTo(i * tile, canvas.height);
    ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    ctx.beginPath();
    ctx.moveTo(0, j * tile);
    ctx.lineTo(canvas.width, j * tile);
    ctx.stroke();
  }

  // Draw obstacles
  ctx.fillStyle = '#6c757d';
  for (const o of obstacles) {
    roundRect(ctx, o.x * tile + 2, o.y * tile + 2, tile - 4, tile - 4, 3);
  }

  // Draw food as a small rounded square
  if (food) {
    ctx.fillStyle = '#e63946';
    roundRect(ctx, food.x * tile + 2, food.y * tile + 2, tile - 4, tile - 4, 4);
  }

  // Draw snake: head a different color
  for (let i = 0; i < snake.length; i++) {
    const s = snake[i];
    ctx.fillStyle = i === 0 ? '#2ec4b6' : '#57cc99';
    roundRect(ctx, s.x * tile + 1, s.y * tile + 1, tile - 2, tile - 2, 4);
  }

  // Add pause overlay before game over check
  if (isPaused && !gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', canvas.width / 2, canvas.height / 2 - 10);
    ctx.font = '16px sans-serif';
    ctx.fillText('Press Space to resume', canvas.width / 2, canvas.height / 2 + 18);
  }

  // If game over, draw overlay and instructions
  if (gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2 - 10);
    ctx.font = '16px sans-serif';
    ctx.fillText('Press Enter to restart', canvas.width / 2, canvas.height / 2 + 18);
  }
}

// Helper to draw filled rounded rectangles
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

// Keyboard input handling (arrow keys + WASD)
// Prevent reversing direction directly by checking current dir
window.addEventListener('keydown', e => {
  const key = e.key;

  if (key === 'ArrowUp' || key === 'w' || key === 'W') {
    if (!(dir.y === 1 && dir.x === 0)) nextDir = { x: 0, y: -1 };
  } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
    if (!(dir.y === -1 && dir.x === 0)) nextDir = { x: 0, y: 1 };
  } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
    if (!(dir.x === 1 && dir.y === 0)) nextDir = { x: -1, y: 0 };
  } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
    if (!(dir.x === -1 && dir.y === 0)) nextDir = { x: 1, y: 0 };
  } else if (key === 'Enter' || e.code === 'NumpadEnter') {
    // Restart when game over
    if (gameOver) {
      e.preventDefault();
      reset();
    }
  } else if (key === ' ' || e.code === 'Space') {
    e.preventDefault();
    if (gameOver) {
      reset();
    } else {
      isPaused = !isPaused;
      draw(); // Redraw immediately to show/hide pause overlay
    }
  }
});

// Main loop using requestAnimationFrame but driven by a tick rate (speed)
let last = 0;
function gameLoop(ts) {
  requestAnimationFrame(gameLoop);
  if (!last) last = ts;
  const delta = ts - last;
  const interval = 1000 / speed; // ms per tick
  if (delta >= interval) {
    last = ts - (delta % interval); // preserve remainder for smooth timing
    update();
    draw();
  }
}

// Initialize and start loop
placeObstacles(baseObstacleCount);
placeFood();
draw();
requestAnimationFrame(gameLoop);