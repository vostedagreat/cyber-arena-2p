// Cyber Arena 2P Game Engine
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Sound Engine using Web Audio API
class SoundEngine {
  constructor() {
    this.ctx = null;
  }
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }
  playLaser() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.12);
  }
  playExplosion() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.3);
  }
  playPowerup() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }
}
const sound = new SoundEngine();

// Key Listener
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code)) {
    e.preventDefault();
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

// Game State
let gameState = 'START'; // START, PLAYING, GAMEOVER
let p1Score = 0;
let p2Score = 0;
let bullets = [];
let particles = [];
let powerups = [];
let obstacles = [];

// Player Class
class Player {
  constructor(x, y, color, glowColor, id) {
    this.id = id;
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.radius = 18;
    this.color = color;
    this.glowColor = glowColor;
    this.angle = id === 1 ? 0 : Math.PI;
    this.health = 100;
    this.speed = 4.5;
    this.lastShot = 0;
    this.weapon = 'NORMAL'; // NORMAL, TRIPLE, RAPID
    this.weaponTimer = 0;
    this.shield = false;
    this.shieldTimer = 0;
  }

  reset() {
    this.x = this.startX;
    this.y = this.startY;
    this.health = 100;
    this.angle = this.id === 1 ? 0 : Math.PI;
    this.weapon = 'NORMAL';
    this.weaponTimer = 0;
    this.shield = false;
    this.shieldTimer = 0;
  }

  update() {
    if (this.weaponTimer > 0) {
      this.weaponTimer--;
      if (this.weaponTimer <= 0) this.weapon = 'NORMAL';
    }
    if (this.shieldTimer > 0) {
      this.shieldTimer--;
      if (this.shieldTimer <= 0) this.shield = false;
    }

    // Controls
    let dx = 0;
    let dy = 0;
    let shootPressed = false;

    if (this.id === 1) {
      if (keys['KeyW']) dy -= 1;
      if (keys['KeyS']) dy += 1;
      if (keys['KeyA']) dx -= 1;
      if (keys['KeyD']) dx += 1;
      if (keys['Space']) shootPressed = true;
    } else {
      if (keys['ArrowUp']) dy -= 1;
      if (keys['ArrowDown']) dy += 1;
      if (keys['ArrowLeft']) dx -= 1;
      if (keys['ArrowRight']) dx += 1;
      if (keys['Enter'] || keys['Numpad0']) shootPressed = true;
    }

    // Movement & Orientation
    if (dx !== 0 || dy !== 0) {
      this.angle = Math.atan2(dy, dx);
      let nextX = this.x + dx * this.speed;
      let nextY = this.y + dy * this.speed;

      // Wall collision
      nextX = Math.max(this.radius, Math.min(canvas.width - this.radius, nextX));
      nextY = Math.max(this.radius, Math.min(canvas.height - this.radius, nextY));

      // Obstacle collision
      let collide = false;
      obstacles.forEach(obs => {
        if (obs.hp > 0 && nextX + this.radius > obs.x && nextX - this.radius < obs.x + obs.w &&
            nextY + this.radius > obs.y && nextY - this.radius < obs.y + obs.h) {
          collide = true;
        }
      });

      if (!collide) {
        this.x = nextX;
        this.y = nextY;
      }
    }

    // Shooting
    const now = Date.now();
    const cooldown = this.weapon === 'RAPID' ? 120 : 250;
    if (shootPressed && now - this.lastShot > cooldown) {
      this.shoot();
      this.lastShot = now;
    }
  }

  shoot() {
    sound.playLaser();
    const tipX = this.x + Math.cos(this.angle) * (this.radius + 5);
    const tipY = this.y + Math.sin(this.angle) * (this.radius + 5);

    if (this.weapon === 'TRIPLE') {
      [-0.25, 0, 0.25].forEach(offset => {
        bullets.push(new Bullet(tipX, tipY, this.angle + offset, this.color, this.id));
      });
    } else {
      bullets.push(new Bullet(tipX, tipY, this.angle, this.color, this.id));
    }
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Shield Draw
    if (this.shield) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#06b6d4';
      ctx.shadowBlur = 15;
      ctx.stroke();
    }

    // Ship Body
    ctx.rotate(this.angle);
    ctx.beginPath();
    ctx.moveTo(this.radius + 4, 0);
    ctx.lineTo(-this.radius, -this.radius + 4);
    ctx.lineTo(-this.radius + 6, 0);
    ctx.lineTo(-this.radius, this.radius - 4);
    ctx.closePath();

    ctx.fillStyle = this.color;
    ctx.shadowColor = this.glowColor;
    ctx.shadowBlur = 18;
    ctx.fill();

    ctx.restore();
  }
}

// Bullet Class
class Bullet {
  constructor(x, y, angle, color, ownerId) {
    this.x = x;
    this.y = y;
    this.speed = 10;
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
    this.color = color;
    this.ownerId = ownerId;
    this.radius = 4;
    this.active = true;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
      this.active = false;
    }
  }

  draw() {
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.restore();
  }
}

// Particle Class
class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    const speed = Math.random() * 5 + 1;
    const angle = Math.random() * Math.PI * 2;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.alpha = 1;
    this.decay = Math.random() * 0.04 + 0.02;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= this.decay;
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.beginPath();
    ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.restore();
  }
}

// Powerup Class
class Powerup {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type; // TRIPLE, RAPID, SHIELD, HEALTH
    this.radius = 14;
    this.active = true;
  }

  draw() {
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    let col = '#f59e0b';
    if (this.type === 'TRIPLE') col = '#a855f7';
    if (this.type === 'RAPID') col = '#f43f5e';
    if (this.type === 'SHIELD') col = '#06b6d4';
    if (this.type === 'HEALTH') col = '#10b981';

    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 15;
    ctx.fill();

    ctx.fillStyle = '#000';
    ctx.font = 'bold 10px Orbitron';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.type[0], this.x, this.y);
    ctx.restore();
  }
}

// Initialize Arena Map
function initArena() {
  obstacles = [
    { x: 200, y: 150, w: 60, h: 140, hp: 50 },
    { x: 740, y: 150, w: 60, h: 140, hp: 50 },
    { x: 460, y: 220, w: 80, h: 80, hp: 80 },
    { x: 200, y: 390, w: 60, h: 140, hp: 50 },
    { x: 740, y: 390, w: 60, h: 140, hp: 50 }
  ];
}

const p1 = new Player(100, 300, '#10b981', 'rgba(16,185,129,0.8)', 1);
const p2 = new Player(900, 300, '#06b6d4', 'rgba(6,182,212,0.8)', 2);

function createExplosion(x, y, color, count = 16) {
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(x, y, color));
  }
}

function spawnPowerup() {
  if (powerups.length < 2 && Math.random() < 0.003) {
    const types = ['TRIPLE', 'RAPID', 'SHIELD', 'HEALTH'];
    const type = types[Math.floor(Math.random() * types.length)];
    const x = Math.random() * (canvas.width - 200) + 100;
    const y = Math.random() * (canvas.height - 200) + 100;
    powerups.push(new Powerup(x, y, type));
  }
}

// Game Loop
function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (gameState === 'PLAYING') {
    p1.update();
    p2.update();
    spawnPowerup();

    // Update Bullets
    bullets.forEach(b => b.update());

    // Collisions: Bullets vs Players & Obstacles
    bullets.forEach(b => {
      if (!b.active) return;

      // Obstacle collision
      obstacles.forEach(obs => {
        if (obs.hp > 0 && b.x > obs.x && b.x < obs.x + obs.w && b.y > obs.y && b.y < obs.y + obs.h) {
          b.active = false;
          obs.hp -= 10;
          createExplosion(b.x, b.y, '#94a3b8', 6);
        }
      });

      // Player 1 hit
      if (b.ownerId !== 1 && Math.hypot(b.x - p1.x, b.y - p1.y) < p1.radius + b.radius) {
        b.active = false;
        if (!p1.shield) p1.health -= 12;
        createExplosion(b.x, b.y, p1.color);
        sound.playExplosion();
      }

      // Player 2 hit
      if (b.ownerId !== 2 && Math.hypot(b.x - p2.x, b.y - p2.y) < p2.radius + b.radius) {
        b.active = false;
        if (!p2.shield) p2.health -= 12;
        createExplosion(b.x, b.y, p2.color);
        sound.playExplosion();
      }
    });

    bullets = bullets.filter(b => b.active);

    // Powerup Pickups
    powerups.forEach(p => {
      [p1, p2].forEach(player => {
        if (Math.hypot(p.x - player.x, p.y - player.y) < player.radius + p.radius) {
          p.active = false;
          sound.playPowerup();
          if (p.type === 'HEALTH') {
            player.health = Math.min(100, player.health + 35);
          } else if (p.type === 'SHIELD') {
            player.shield = true;
            player.shieldTimer = 300; // 5 seconds
          } else {
            player.weapon = p.type;
            player.weaponTimer = 400;
          }
        }
      });
    });
    powerups = powerups.filter(p => p.active);

    // Update Particles
    particles.forEach(pt => pt.update());
    particles = particles.filter(pt => pt.alpha > 0);

    // Check Win / Lose
    if (p1.health <= 0 || p2.health <= 0) {
      gameState = 'GAMEOVER';
      sound.playExplosion();
      if (p1.health > 0) p1Score++;
      else if (p2.health > 0) p2Score++;

      document.getElementById('p1-score').innerText = `SCORE: ${p1Score}`;
      document.getElementById('p2-score').innerText = `SCORE: ${p2Score}`;

      const winnerText = p1.health > 0 ? 'PLAYER 1 VICTORY!' : 'PLAYER 2 VICTORY!';
      document.getElementById('overlay-title').innerText = winnerText;
      document.getElementById('overlay-subtitle').innerText = 'Press button for Rematch!';
      document.getElementById('start-btn').innerText = 'REMATCH';
      document.getElementById('overlay').style.display = 'flex';
    }

    // Update HUD bars
    document.getElementById('p1-health').style.width = `${Math.max(0, p1.health)}%`;
    document.getElementById('p2-health').style.width = `${Math.max(0, p2.health)}%`;
    document.getElementById('p1-powerup').innerText = `WEAPON: ${p1.weapon}${p1.shield ? ' (SHIELD)' : ''}`;
    document.getElementById('p2-powerup').innerText = `WEAPON: ${p2.weapon}${p2.shield ? ' (SHIELD)' : ''}`;
  }

  // Draw Arena Obstacles
  obstacles.forEach(obs => {
    if (obs.hp > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 2;
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
      ctx.restore();
    }
  });

  // Draw entities
  if (gameState === 'PLAYING') {
    p1.draw();
    p2.draw();
    bullets.forEach(b => b.draw());
    powerups.forEach(p => p.draw());
    particles.forEach(pt => pt.draw());
  }

  requestAnimationFrame(gameLoop);
}

// Start / Rematch Button Listener
document.getElementById('start-btn').addEventListener('click', () => {
  sound.init();
  initArena();
  p1.reset();
  p2.reset();
  bullets = [];
  particles = [];
  powerups = [];
  document.getElementById('p1-health').style.width = '100%';
  document.getElementById('p2-health').style.width = '100%';
  document.getElementById('overlay').style.display = 'none';
  gameState = 'PLAYING';
});

// Start loop
requestAnimationFrame(gameLoop);
