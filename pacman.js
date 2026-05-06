const CELL = 32;

const MAP = [
  "############################",
  "#............##............#",
  "#.####.#####.##.#####.####.#",
  "#o####.#####.##.#####.####o#",
  "#.####.#####.##.#####.####.#",
  "#..........................#",
  "#.####.##.########.##.####.#",
  "#.####.##.########.##.####.#",
  "#......##....##....##......#",
  "######.##### ## #####.######",
  "     #.##### ## #####.#     ",
  "     #.##          ##.#     ",
  "     #.## ###--### ##.#     ",
  "######.## #      # ##.######",
  "      .   #      #   .      ",
  "######.## #      # ##.######",
  "     #.## ######## ##.#     ",
  "     #.##          ##.#     ",
  "     #.## ######## ##.#     ",
  "######.## ######## ##.######",
  "#............##............#",
  "#.####.#####.##.#####.####.#",
  "#.####.#####.##.#####.####.#",
  "#o..##................##..o#",
  "###.##.##.########.##.##.###",
  "###.##.##.########.##.##.###",
  "#......##....##....##......#",
  "#.##########.##.##########.#",
  "#.##########.##.##########.#",
  "#..........................#",
  "############################",
];

const COLS = MAP[0].length;
const ROWS = MAP.length;
const W = COLS * CELL;
const H = ROWS * CELL + 40;

const GHOST_COLORS = [0xff0000, 0xffb8ff, 0x00ffff, 0xffb852];

// ─────────────────────────────────────────
//  SONIDOS — Web Audio API (sin archivos)
// ─────────────────────────────────────────
function playSound(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'chomp') {
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.setValueAtTime(200, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.1);

    } else if (type === 'death') {
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.8);
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.8);

    } else if (type === 'power') {
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);

    } else if (type === 'eat_ghost') {
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.setValueAtTime(600, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(900, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);

    } else if (type === 'win') {
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.setValueAtTime(600, ctx.currentTime + 0.15);
      osc.frequency.setValueAtTime(800, ctx.currentTime + 0.3);
      osc.frequency.setValueAtTime(1000, ctx.currentTime + 0.45);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.7);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.7);
    }
  } catch (e) {}
}

// ─────────────────────────────────────────
//  PANTALLA DE INICIO
// ─────────────────────────────────────────
class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    const cx = W / 2;
    const cy = ROWS * CELL / 2;

    this.add.text(cx, cy - 130, 'PAC-MAN', {
      fontSize: '64px', fontFamily: 'monospace', color: '#ffff00'
    }).setOrigin(0.5);

    const sub = this.add.text(cx, cy - 20, 'Presiona ENTER o ESPACIO\npara jugar', {
      fontSize: '22px', fontFamily: 'monospace', color: '#ffffff',
      align: 'center'
    }).setOrigin(0.5);

    this.tweens.add({
      targets: sub,
      alpha: 0,
      duration: 600,
      yoyo: true,
      repeat: -1
    });

    this.add.text(cx, cy + 70, 'Flechas o  W A S D  para moverse', {
      fontSize: '16px', fontFamily: 'monospace', color: '#aaaaaa'
    }).setOrigin(0.5);

    this.add.text(cx, cy + 110, '• Punto = 10     Power = 50     Fantasma = 200', {
      fontSize: '14px', fontFamily: 'monospace', color: '#aaaaaa'
    }).setOrigin(0.5);

    const gfx = this.add.graphics();
    const ghostColors = [0xff0000, 0xffb8ff, 0x00ffff, 0xffb852];
    ghostColors.forEach((color, i) => {
      const gx = cx - 60 + i * 40;
      const gy = cy - 70;
      const r = 12;
      gfx.fillStyle(color);
      gfx.fillCircle(gx, gy, r);
      gfx.fillRect(gx - r, gy, r * 2, r);
      for (let s = 0; s < 3; s++) {
        gfx.fillTriangle(
          gx - r + s * (r * 2 / 3), gy + r,
          gx - r + s * (r * 2 / 3) + (r / 3), gy + r - 4,
          gx - r + (s + 1) * (r * 2 / 3), gy + r
        );
      }
      gfx.fillStyle(0xffffff);
      gfx.fillCircle(gx - 4, gy - 2, 4);
      gfx.fillCircle(gx + 4, gy - 2, 4);
      gfx.fillStyle(0x000000);
      gfx.fillCircle(gx - 3, gy - 1, 2);
      gfx.fillCircle(gx + 5, gy - 1, 2);
    });

    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('Pacman'));
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('Pacman'));
  }
}

// ─────────────────────────────────────────
//  JUEGO
// ─────────────────────────────────────────
class PacmanScene extends Phaser.Scene {
  constructor() { super('Pacman'); }

  create() {
    this.score = 0;
    this.lives = 3;
    this.frightened = false;
    this.frightenTimer = null;
    this.gameRunning = true;

    this.grid = MAP.map(row => row.split(''));

    this.gfx = this.add.graphics();
    this.dotGfx = this.add.graphics();

    this.drawMaze();
    this.drawDots();

    this.pac = {
      x: 13.5, y: 23,
      dx: 0, dy: 0,
      nextDx: 0, nextDy: 0
    };

    this.pacGfx = this.add.graphics();
    this.mouthAngle = 0.25;
    this.mouthDir = 1;

    this.ghosts = [
      { x: 13.5, y: 11, dx: 1, dy: 0, color: GHOST_COLORS[0], frightened: false },
      { x: 13.5, y: 13, dx: -1, dy: 0, color: GHOST_COLORS[1], frightened: false },
      { x: 11.5, y: 13, dx: 0, dy: -1, color: GHOST_COLORS[2], frightened: false },
      { x: 15.5, y: 13, dx: 0, dy: 1,  color: GHOST_COLORS[3], frightened: false },
    ];
    this.ghostGfx = this.add.graphics();

    this.scoreText = this.add.text(10, ROWS * CELL + 8, 'Score: 0', {
      fontSize: '18px', fontFamily: 'monospace', color: '#ffffff'
    });
    this.livesText = this.add.text(W - 10, ROWS * CELL + 8, 'Vidas: 3', {
      fontSize: '18px', fontFamily: 'monospace', color: '#ffff00'
    }).setOrigin(1, 0);

    this.statusText = this.add.text(W / 2, ROWS * CELL / 2, '', {
      fontSize: '28px', fontFamily: 'monospace', color: '#ffff00'
    }).setOrigin(0.5).setDepth(10);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys('W,A,S,D');

    this.time.addEvent({ delay: 150, callback: this.update2, callbackScope: this, loop: true });
    this.time.addEvent({ delay: 200, callback: this.moveGhosts, callbackScope: this, loop: true });
  }

  drawMaze() {
    this.gfx.clear();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        if (cell === '#') {
          this.gfx.fillStyle(0x1a1aff);
          this.gfx.fillRect(c * CELL, r * CELL, CELL, CELL);
          this.gfx.lineStyle(1, 0x0000aa);
          this.gfx.strokeRect(c * CELL, r * CELL, CELL, CELL);
        } else if (cell === '-') {
          this.gfx.fillStyle(0xffaaaa);
          this.gfx.fillRect(c * CELL, r * CELL + CELL / 2 - 2, CELL, 4);
        }
      }
    }
  }

  drawDots() {
    this.dotGfx.clear();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        const cx = c * CELL + CELL / 2;
        const cy = r * CELL + CELL / 2;
        if (cell === '.') {
          this.dotGfx.fillStyle(0xffffff);
          this.dotGfx.fillCircle(cx, cy, 3);
        } else if (cell === 'o') {
          this.dotGfx.fillStyle(0xffffff);
          this.dotGfx.fillCircle(cx, cy, 7);
        }
      }
    }
  }

  isWall(x, y) {
    const c = Math.round(x);
    const r = Math.round(y);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
    return this.grid[r][c] === '#';
  }

  canMove(x, y, dx, dy) {
    return !this.isWall(x + dx, y + dy);
  }

  update2() {
    if (!this.gameRunning) return;

    if (this.cursors.left.isDown  || this.wasd.A.isDown) { this.pac.nextDx = -1; this.pac.nextDy = 0; }
    if (this.cursors.right.isDown || this.wasd.D.isDown) { this.pac.nextDx = 1;  this.pac.nextDy = 0; }
    if (this.cursors.up.isDown    || this.wasd.W.isDown) { this.pac.nextDx = 0;  this.pac.nextDy = -1; }
    if (this.cursors.down.isDown  || this.wasd.S.isDown) { this.pac.nextDx = 0;  this.pac.nextDy = 1; }

    if (this.canMove(this.pac.x, this.pac.y, this.pac.nextDx, this.pac.nextDy)) {
      this.pac.dx = this.pac.nextDx;
      this.pac.dy = this.pac.nextDy;
    }

    if (this.canMove(this.pac.x, this.pac.y, this.pac.dx, this.pac.dy)) {
      this.pac.x += this.pac.dx;
      this.pac.y += this.pac.dy;
    }

    if (this.pac.x < 0) this.pac.x = COLS - 1;
    if (this.pac.x >= COLS) this.pac.x = 0;

    const pc = Math.round(this.pac.x);
    const pr = Math.round(this.pac.y);
    if (pr >= 0 && pr < ROWS && pc >= 0 && pc < COLS) {
      const cell = this.grid[pr][pc];
      if (cell === '.') {
        this.grid[pr][pc] = ' ';
        this.score += 10;
        this.scoreText.setText('Score: ' + this.score);
        this.drawDots();
        playSound('chomp');
        if (this.checkWin()) return;
      } else if (cell === 'o') {
        this.grid[pr][pc] = ' ';
        this.score += 50;
        this.scoreText.setText('Score: ' + this.score);
        this.drawDots();
        playSound('power');
        this.activateFrightened();
      }
    }

    this.checkGhostCollision();

    this.mouthAngle += 0.05 * this.mouthDir;
    if (this.mouthAngle >= 0.3 || this.mouthAngle <= 0) this.mouthDir *= -1;

    this.drawPacman();
    this.drawGhosts();
  }

  activateFrightened() {
    this.frightened = true;
    this.ghosts.forEach(g => g.frightened = true);
    if (this.frightenTimer) this.frightenTimer.remove();
    this.frightenTimer = this.time.delayedCall(7000, () => {
      this.frightened = false;
      this.ghosts.forEach(g => g.frightened = false);
    });
  }

  moveGhosts() {
    if (!this.gameRunning) return;
    const dirs = [{dx:1,dy:0},{dx:-1,dy:0},{dx:0,dy:1},{dx:0,dy:-1}];

    this.ghosts.forEach(g => {
      const possible = dirs.filter(d => {
        if (d.dx === -g.dx && d.dy === -g.dy) return false;
        return !this.isWall(g.x + d.dx, g.y + d.dy);
      });

      let chosen;
      if (possible.length === 0) {
        chosen = { dx: -g.dx, dy: -g.dy };
      } else if (g.frightened) {
        chosen = possible[Phaser.Math.Between(0, possible.length - 1)];
      } else {
        chosen = possible.reduce((best, d) => {
          const nx = g.x + d.dx, ny = g.y + d.dy;
          const dist = Math.abs(nx - this.pac.x) + Math.abs(ny - this.pac.y);
          const bdist = Math.abs(g.x + best.dx - this.pac.x) + Math.abs(g.y + best.dy - this.pac.y);
          return dist < bdist ? d : best;
        });
      }

      g.dx = chosen.dx;
      g.dy = chosen.dy;
      g.x += g.dx;
      g.y += g.dy;

      if (g.x < 0) g.x = COLS - 1;
      if (g.x >= COLS) g.x = 0;
    });

    this.checkGhostCollision();
  }

  checkGhostCollision() {
    this.ghosts.forEach(g => {
      const dist = Math.abs(g.x - this.pac.x) + Math.abs(g.y - this.pac.y);
      if (dist < 1.2) {
        if (g.frightened) {
          g.x = 13.5; g.y = 13;
          g.frightened = false;
          this.score += 200;
          this.scoreText.setText('Score: ' + this.score);
          playSound('eat_ghost');
        } else {
          this.loseLife();
        }
      }
    });
  }

  loseLife() {
    this.lives--;
    this.livesText.setText('Vidas: ' + this.lives);
    playSound('death');
    if (this.lives <= 0) {
      this.gameRunning = false;
      this.statusText.setText('GAME OVER\nPresiona R para reiniciar');
      this.input.keyboard.once('keydown-R', () => this.scene.start('Menu'));
    } else {
      this.pac.x = 13.5; this.pac.y = 23;
      this.pac.dx = 0; this.pac.dy = 0;
      this.ghosts[0].x = 13.5; this.ghosts[0].y = 11;
      this.ghosts[1].x = 13.5; this.ghosts[1].y = 13;
      this.ghosts[2].x = 11.5; this.ghosts[2].y = 13;
      this.ghosts[3].x = 15.5; this.ghosts[3].y = 13;
    }
  }

  checkWin() {
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (this.grid[r][c] === '.' || this.grid[r][c] === 'o') return false;
    this.gameRunning = false;
    playSound('win');
    this.statusText.setText('GANASTE!\nPresiona R para reiniciar');
    this.input.keyboard.once('keydown-R', () => this.scene.start('Menu'));
    return true;
  }

  drawPacman() {
    this.pacGfx.clear();
    const cx = this.pac.x * CELL + CELL / 2;
    const cy = this.pac.y * CELL + CELL / 2;

    let angle = 0;
    if (this.pac.dx === -1) angle = Math.PI;
    else if (this.pac.dy === -1) angle = -Math.PI / 2;
    else if (this.pac.dy === 1) angle = Math.PI / 2;

    const mouth = this.mouthAngle * Math.PI;
    this.pacGfx.fillStyle(0xffff00);
    this.pacGfx.beginPath();
    this.pacGfx.moveTo(cx, cy);
    this.pacGfx.arc(cx, cy, CELL / 2 - 2, angle + mouth, angle + Math.PI * 2 - mouth);
    this.pacGfx.closePath();
    this.pacGfx.fillPath();
  }

  drawGhosts() {
    this.ghostGfx.clear();
    this.ghosts.forEach(g => {
      const cx = g.x * CELL + CELL / 2;
      const cy = g.y * CELL + CELL / 2;
      const r = CELL / 2 - 2;
      const color = g.frightened ? 0x0000ff : g.color;

      this.ghostGfx.fillStyle(color);
      this.ghostGfx.fillRect(cx - r, cy, r * 2, r);
      this.ghostGfx.fillCircle(cx, cy, r);

      const segs = 4;
      const sw = (r * 2) / segs;
      for (let i = 0; i < segs; i++) {
        this.ghostGfx.fillTriangle(
          cx - r + i * sw, cy + r,
          cx - r + i * sw + sw / 2, cy + r - 5,
          cx - r + (i + 1) * sw, cy + r
        );
      }

      if (!g.frightened) {
        this.ghostGfx.fillStyle(0xffffff);
        this.ghostGfx.fillCircle(cx - 4, cy - 2, 4);
        this.ghostGfx.fillCircle(cx + 4, cy - 2, 4);
        this.ghostGfx.fillStyle(0x0000ff);
        this.ghostGfx.fillCircle(cx - 3 + g.dx, cy - 1 + g.dy, 2);
        this.ghostGfx.fillCircle(cx + 5 + g.dx, cy - 1 + g.dy, 2);
      } else {
        this.ghostGfx.fillStyle(0xffffff);
        this.ghostGfx.fillRect(cx - 6, cy - 3, 4, 3);
        this.ghostGfx.fillRect(cx + 2, cy - 3, 4, 3);
      }
    });
  }

  findCell(ch) {
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (this.grid[r][c] === ch) return { x: c, y: r };
  }
}

// ─────────────────────────────────────────
//  INICIAR JUEGO
// ─────────────────────────────────────────
new Phaser.Game({
  type: Phaser.AUTO,
  width: W,
  height: H,
  backgroundColor: '#000000',
  scene: [MenuScene, PacmanScene]
});