/**
 * Bubble Shooter Game Logic (JS Port)
 */

const SCREEN_WIDTH = 800;
const SCREEN_HEIGHT = 600;
const BUBBLE_RADIUS = 20;
const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
const GRID_COLS = 15;
const GRID_ROWS = 15; // Decreased slightly for web view 
const ROW_HEIGHT = BUBBLE_DIAMETER * Math.sin(Math.PI / 3); // sin(60deg)
const COL_WIDTH = BUBBLE_DIAMETER;
const GRID_START_X = (SCREEN_WIDTH - (GRID_COLS * COL_WIDTH)) / 2 + BUBBLE_RADIUS;
const GRID_START_Y = 50;
const BUBBLE_SPEED = 12; // Slightly Slower for web feel
const MATCH_COUNT = 3;
const COLORS = ['#ef4444', '#22c55e', '#3b82f6', '#eab308', '#a855f7', '#06b6d4'];

class Bubble {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.dx = 0;
        this.dy = 0;
        this.radius = BUBBLE_RADIUS;
    }

    shoot(targetX, targetY) {
        const angle = Math.atan2(targetY - this.y, targetX - this.x);
        this.dx = Math.cos(angle) * BUBBLE_SPEED;
        this.dy = Math.sin(angle) * BUBBLE_SPEED;
    }

    move() {
        this.x += this.dx;
        this.y += this.dy;

        // Bounce Left
        if (this.x - this.radius < 0) {
            this.x = this.radius;
            this.dx *= -1;
        }

        // Bounce Right
        if (this.x + this.radius > SCREEN_WIDTH) {
            this.x = SCREEN_WIDTH - this.radius;
            this.dx *= -1;
        }
    }
}

class Grid {
    constructor() {
        this.rows = GRID_ROWS;
        this.cols = GRID_COLS;
        this.reset();
    }

    reset() {
        this.grid = Array(this.rows).fill(null).map(() => Array(this.cols).fill(null));
    }

    initializeLevel() {
        for (let r = 0; r < 6; r++) {
            for (let c = 0; c < this.cols; c++) {
                this.grid[r][c] = COLORS[Math.floor(Math.random() * COLORS.length)];
            }
        }
    }

    getCoords(r, c) {
        let x = GRID_START_X + c * COL_WIDTH;
        let y = GRID_START_Y + r * ROW_HEIGHT;

        if (r % 2 === 1) {
            x += COL_WIDTH / 2;
        }
        return { x, y };
    }

    getGridPos(x, y) {
        const gridY = (y - GRID_START_Y) / ROW_HEIGHT;
        let r = Math.round(gridY);

        let currXOffset = 0;
        if (r % 2 === 1) currXOffset = COL_WIDTH / 2;

        const gridX = (x - GRID_START_X - currXOffset) / COL_WIDTH;
        let c = Math.round(gridX);

        return { r, c };
    }

    isValidPos(r, c) {
        return r >= 0 && r < this.rows && c >= 0 && c < this.cols;
    }

    addBubble(r, c, color) {
        if (this.isValidPos(r, c)) {
            this.grid[r][c] = color;
            return true;
        }
        return false;
    }

    removeBubble(r, c) {
        if (this.isValidPos(r, c)) {
            this.grid[r][c] = null;
        }
    }

    getNeighbors(r, c) {
        const offsetsEven = [
            [0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]
        ];
        const offsetsOdd = [
            [0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]
        ];
        const offsets = (r % 2 === 1) ? offsetsOdd : offsetsEven;

        const neighbors = [];
        for (let [dr, dc] of offsets) {
            const nr = r + dr, nc = c + dc;
            if (this.isValidPos(nr, nc)) {
                neighbors.push({ r: nr, c: nc });
            }
        }
        return neighbors;
    }

    findMatches(r, c, color) {
        const queue = [{ r, c }];
        const visited = new Set([`${r},${c}`]);
        const matches = [{ r, c }];

        let idx = 0;
        while (idx < queue.length) {
            const curr = queue[idx++];
            const neighbors = this.getNeighbors(curr.r, curr.c);

            for (let n of neighbors) {
                const key = `${n.r},${n.c}`;
                if (!visited.has(key) && this.grid[n.r][n.c] === color) {
                    visited.add(key);
                    queue.push(n);
                    matches.push(n);
                }
            }
        }
        return matches;
    }

    findFloatingClusters() {
        const visited = new Set();
        const queue = [];

        // Anchor top row
        for (let c = 0; c < this.cols; c++) {
            if (this.grid[0][c] !== null) {
                const key = `0,${c}`;
                visited.add(key);
                queue.push({ r: 0, c });
            }
        }

        let idx = 0;
        while (idx < queue.length) {
            const curr = queue[idx++];
            const neighbors = this.getNeighbors(curr.r, curr.c);
            for (let n of neighbors) {
                const key = `${n.r},${n.c}`;
                if (this.grid[n.r][n.c] !== null && !visited.has(key)) {
                    visited.add(key);
                    queue.push(n);
                }
            }
        }

        const floating = [];
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.grid[r][c] !== null && !visited.has(`${r},${c}`)) {
                    floating.push({ r, c });
                }
            }
        }
        return floating;
    }

    isEmpty() {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.grid[r][c] !== null) return false;
            }
        }
        return true;
    }

    checkLoss() {
        // Simple check: if last row has bubbles
        return this.grid[this.rows - 1].some(cell => cell !== null);
    }
}

class BubbleShooterGame {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.grid = new Grid();
        this.shooterPos = { x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT - 50 };
        this.running = false;

        // Input
        this.canvas.addEventListener('mousedown', (e) => this.handleClick(e));

        this.restart();
    }

    restart() {
        this.grid.reset();
        this.grid.initializeLevel();
        this.score = 0;
        this.gameOver = false;

        this.currentBubble = this.getNewBubble();
        this.nextBubble = this.getNewBubble();
        this.nextBubble.x = this.shooterPos.x + 80;

        this.activeBubble = null;
        this.fallingBubbles = [];

        document.getElementById('game-overlay').classList.add('hidden');
        this.start();
    }

    getNewBubble() {
        const color = COLORS[Math.floor(Math.random() * COLORS.length)];
        return new Bubble(this.shooterPos.x, this.shooterPos.y, color);
    }

    start() {
        if (!this.running) {
            this.running = true;
            this.loop();
        }
    }

    stop() {
        this.running = false;
    }

    destroy() {
        this.stop();
        // Remove listeners if they were added globally, but here they are on canvas so it's okay unless we replace canvas.
        // Canvas is reused.
    }


    handleClick(e) {
        if (this.gameOver || this.activeBubble) return;

        const rect = this.canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        this.activeBubble = this.currentBubble;
        this.activeBubble.shoot(clickX, clickY);

        this.currentBubble = this.nextBubble;
        this.currentBubble.x = this.shooterPos.x;
        this.currentBubble.y = this.shooterPos.y;

        this.nextBubble = this.getNewBubble();
        this.nextBubble.x = this.shooterPos.x + 80;
    }

    update() {
        if (this.gameOver) return;

        // Update falling
        for (let i = this.fallingBubbles.length - 1; i >= 0; i--) {
            const b = this.fallingBubbles[i];
            b.y += b.vy;
            b.vy += 1;
            if (b.y > SCREEN_HEIGHT) {
                this.fallingBubbles.splice(i, 1);
            }
        }

        if (this.activeBubble) {
            this.activeBubble.move();

            // Top collision
            if (this.activeBubble.y - this.activeBubble.radius <= 0) { // Approx top
                // Usually grid starts lower, but if it hits physical top
            }
            // More precise: Check against grid top bound
            if (this.activeBubble.y - this.activeBubble.radius <= GRID_START_Y - ROW_HEIGHT / 2) {
                this.snapBubble();
                return;
            }

            // Grid collision
            // Scan nearby
            const pos = this.grid.getGridPos(this.activeBubble.x, this.activeBubble.y);
            const rApprox = pos.r;
            const cApprox = pos.c;

            const neighbors = this.grid.getNeighbors(rApprox, cApprox);
            neighbors.push({ r: rApprox, c: cApprox });

            let collision = false;
            for (let n of neighbors) {
                if (this.grid.isValidPos(n.r, n.c) && this.grid.grid[n.r][n.c] !== null) {
                    const coords = this.grid.getCoords(n.r, n.c);
                    const dist = Math.hypot(this.activeBubble.x - coords.x, this.activeBubble.y - coords.y);
                    if (dist < BUBBLE_RADIUS * 2) {
                        collision = true;
                        break;
                    }
                }
            }

            if (collision) {
                this.snapBubble();
            }
        }
    }

    snapBubble() {
        const pos = this.grid.getGridPos(this.activeBubble.x, this.activeBubble.y);
        let r = pos.r;
        let c = pos.c;

        // Fallback: simple finding nearest empty spot if occupied
        if (this.grid.isValidPos(r, c) && this.grid.grid[r][c] !== null) {
            // Find nearest empty neighbor (simple heuristic)
            const neighbors = this.grid.getNeighbors(r, c);
            let bestDist = 9999;
            let bestRC = null;
            for (let n of neighbors) {
                if (this.grid.isValidPos(n.r, n.c) && this.grid.grid[n.r][n.c] === null) {
                    const coords = this.grid.getCoords(n.r, n.c);
                    const d = Math.hypot(this.activeBubble.x - coords.x, this.activeBubble.y - coords.y);
                    if (d < bestDist) {
                        bestDist = d;
                        bestRC = n;
                    }
                }
            }
            if (bestRC) {
                r = bestRC.r;
                c = bestRC.c;
            }
        }

        if (this.grid.addBubble(r, c, this.activeBubble.color)) {
            // Check Matches
            const matches = this.grid.findMatches(r, c, this.activeBubble.color);
            if (matches.length >= MATCH_COUNT) {
                for (let m of matches) {
                    this.grid.removeBubble(m.r, m.c);
                    this.score += 10;
                    // Visual pop?
                }

                // Check Floating
                const floating = this.grid.findFloatingClusters();
                for (let f of floating) {
                    const color = this.grid.grid[f.r][f.c];
                    const coords = this.grid.getCoords(f.r, f.c);
                    this.fallingBubbles.push({
                        x: coords.x, y: coords.y, color: color, vy: -5
                    });
                    this.grid.removeBubble(f.r, f.c);
                    this.score += 20;
                }
            }

            if (this.grid.isEmpty()) {
                this.endGame(true);
            } else if (this.grid.checkLoss()) {
                this.endGame(false);
            }
        }
        this.activeBubble = null;
    }

    endGame(won) {
        this.gameOver = true;
        const overlay = document.getElementById('game-overlay');
        const msg = document.getElementById('overlay-msg');
        overlay.classList.remove('hidden');
        msg.textContent = won ? "YOU WIN!" : "GAME OVER";
        msg.style.color = won ? '#22c55e' : '#ef4444';
        this.running = false;
    }

    draw() {
        // Clear
        this.ctx.fillStyle = '#0f172a';
        this.ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

        // Draw Grid
        for (let r = 0; r < this.grid.rows; r++) {
            for (let c = 0; c < this.grid.cols; c++) {
                const color = this.grid.grid[r][c];
                if (color) {
                    const coords = this.grid.getCoords(r, c);
                    this.drawBubble(coords.x, coords.y, color);
                }
            }
        }

        // Falling
        for (let b of this.fallingBubbles) {
            this.drawBubble(b.x, b.y, b.color);
        }

        // Shooter Line
        // Currently can't follow mouse easily without global mouse listener or storing it
        // We can just draw the shooter bubble

        // Next Bubble
        if (this.nextBubble) {
            this.drawBubble(this.nextBubble.x, this.nextBubble.y, this.nextBubble.color);
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '12px Arial';
            this.ctx.fillText("NEXT", this.nextBubble.x - 15, this.nextBubble.y + 30);
        }

        // Current
        if (this.currentBubble) {
            this.drawBubble(this.currentBubble.x, this.currentBubble.y, this.currentBubble.color);
        }

        // Active
        if (this.activeBubble) {
            this.drawBubble(this.activeBubble.x, this.activeBubble.y, this.activeBubble.color);
        }

        // Score
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '24px Outfit';
        this.ctx.fillText(`Score: ${this.score}`, 20, 580);
    }

    drawBubble(x, y, color) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, BUBBLE_RADIUS, 0, Math.PI * 2);
        this.ctx.fillStyle = color;
        this.ctx.fill();

        // Shine
        this.ctx.beginPath();
        this.ctx.arc(x - 7, y - 7, 5, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(255,255,255,0.3)';
        this.ctx.fill();
        this.ctx.closePath();
    }

    loop() {
        if (!this.running) return;
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }
}
