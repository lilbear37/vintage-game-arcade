/**
 * Greedy Snake Logic
 */

class SnakeGame {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.running = false;

        this.GRID_SIZE = 20;
        this.COLS = this.canvas.width / this.GRID_SIZE; // 40
        this.ROWS = this.canvas.height / this.GRID_SIZE; // 30

        this.BG_COLOR = "#000800";
        this.SNAKE_COLOR = "#00ff00"; // Neon Green
        this.FOOD_COLOR = "#ff0000";

        this.snake = [];
        this.direction = { x: 1, y: 0 }; // Moving Right
        this.nextDirection = { x: 1, y: 0 };
        this.food = { x: 0, y: 0 };
        this.score = 0;
        this.gameOver = false;

        // Loop Control
        this.lastTime = 0;
        this.moveInterval = 100; // ms per move
        this.accumulatedTime = 0;

        // Input
        this.handleKeyDown = (e) => this.onKeyDown(e);
        window.addEventListener('keydown', this.handleKeyDown);

        this.restart();
    }

    destroy() {
        this.stop();
        window.removeEventListener('keydown', this.handleKeyDown);
    }

    restart() {
        this.snake = [
            { x: 10, y: 15 },
            { x: 9, y: 15 },
            { x: 8, y: 15 }
        ];
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        this.score = 0;
        this.gameOver = false;
        this.spawnFood();
        this.start();

        document.getElementById('game-overlay').classList.add('hidden');
    }

    start() {
        if (!this.running) {
            this.running = true;
            this.lastTime = performance.now();
            this.loop(this.lastTime);
        }
    }

    stop() {
        this.running = false;
    }

    spawnFood() {
        let valid = false;
        while (!valid) {
            this.food.x = Math.floor(Math.random() * this.COLS);
            this.food.y = Math.floor(Math.random() * this.ROWS);

            // Check if on snake
            valid = true;
            for (let s of this.snake) {
                if (s.x === this.food.x && s.y === this.food.y) {
                    valid = false;
                    break;
                }
            }
        }
    }

    onKeyDown(e) {
        if (this.gameOver && e.code === 'KeyR') {
            this.restart();
            return;
        }

        switch (e.code) {
            case 'ArrowUp':
            case 'KeyW':
                if (this.direction.y === 0) this.nextDirection = { x: 0, y: -1 };
                break;
            case 'ArrowDown':
            case 'KeyS':
                if (this.direction.y === 0) this.nextDirection = { x: 0, y: 1 };
                break;
            case 'ArrowLeft':
            case 'KeyA':
                if (this.direction.x === 0) this.nextDirection = { x: -1, y: 0 };
                break;
            case 'ArrowRight':
            case 'KeyD':
                if (this.direction.x === 0) this.nextDirection = { x: 1, y: 0 };
                break;
        }
    }

    update() {
        if (this.gameOver) return;

        this.direction = this.nextDirection;

        // Move Head
        const head = { x: this.snake[0].x + this.direction.x, y: this.snake[0].y + this.direction.y };

        // Collision: Wall
        if (head.x < 0 || head.x >= this.COLS || head.y < 0 || head.y >= this.ROWS) {
            this.endGame();
            return;
        }

        // Collision: Self
        for (let s of this.snake) {
            if (head.x === s.x && head.y === s.y) {
                this.endGame();
                return;
            }
        }

        this.snake.unshift(head); // Add new head

        // Eat Food
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            // Increase speed slightly?
            if (this.moveInterval > 50) this.moveInterval -= 1;
            this.spawnFood();
        } else {
            this.snake.pop(); // Remove tail
        }
    }

    endGame() {
        this.gameOver = true;
        const overlay = document.getElementById('game-overlay');
        const msg = document.getElementById('overlay-msg');
        overlay.classList.remove('hidden');
        msg.textContent = "GAME OVER";
        msg.style.color = "#ef4444";
        this.running = false;
    }

    draw() {
        // BG
        this.ctx.fillStyle = this.BG_COLOR;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Grid Lines (Optional, subtle)
        this.ctx.strokeStyle = "#002200";
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        for (let x = 0; x <= this.canvas.width; x += this.GRID_SIZE) {
            this.ctx.moveTo(x, 0); this.ctx.lineTo(x, this.canvas.height);
        }
        for (let y = 0; y <= this.canvas.height; y += this.GRID_SIZE) {
            this.ctx.moveTo(0, y); this.ctx.lineTo(this.canvas.width, y);
        }
        this.ctx.stroke();

        // Food (Bug 🐞)
        // Emojis centering is tricky, let's just use text
        this.ctx.font = "18px Arial";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText("🐞",
            this.food.x * this.GRID_SIZE + this.GRID_SIZE / 2,
            this.food.y * this.GRID_SIZE + this.GRID_SIZE / 2 + 2);

        // Snake
        this.ctx.fillStyle = this.SNAKE_COLOR;
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = this.SNAKE_COLOR;

        for (let i = 0; i < this.snake.length; i++) {
            const s = this.snake[i];
            const px = s.x * this.GRID_SIZE + 1;
            const py = s.y * this.GRID_SIZE + 1;
            const size = this.GRID_SIZE - 2;

            this.ctx.fillRect(px, py, size, size);
        }
        this.ctx.shadowBlur = 0;

        // Score
        this.ctx.fillStyle = "#fff";
        this.ctx.font = "20px Monospace";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "top";
        this.ctx.fillText(`SCORE: ${this.score}`, 10, 10);
    }

    loop(timestamp) {
        if (!this.running) return;

        const dt = timestamp - this.lastTime;
        this.lastTime = timestamp;
        this.accumulatedTime += dt;

        if (this.accumulatedTime > this.moveInterval) {
            this.update();
            this.accumulatedTime -= this.moveInterval;
        }

        this.draw();
        requestAnimationFrame((t) => this.loop(t));
    }
}
