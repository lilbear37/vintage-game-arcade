/**
 * Arcade Fishing Logic (Drop Hook Style)
 */

class FishingGame {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.running = false;

        // Colors
        this.SKY_COLOR = "#001133";
        this.WATER_COLOR = "#004466";
        this.HUD_COLOR = "#ffff00";

        // Game State
        this.round = 1;
        this.catchCount = 0;
        this.score = 0;
        this.quota = 10;
        this.showingRoundMsg = false;

        // Boat / Hook
        this.boatX = 400;
        this.hookY = 100; // Relative to boat
        this.hookState = 'IDLE'; // IDLE, DROPPING, REELING, CAUGHT
        this.caughtFish = null;

        // Settings
        this.dropSpeed = 5;
        this.reelSpeed = 7;
        this.waterLevel = 150;

        // Fish
        // 10 Types: Turtle, Lobster, Clam, Shark, Whale, Fish, Crab, Squid, Blowfish, Jellyfish
        this.FISH_TYPES = [
            { icon: '🐟', name: 'Fish', score: 10, speed: 2, depthRange: [200, 500] },
            { icon: '🐠', name: 'Tropical', score: 20, speed: 2.5, depthRange: [200, 400] },
            { icon: '🐡', name: 'Blowfish', score: 30, speed: 1.5, depthRange: [300, 500] },
            { icon: '🦑', name: 'Squid', score: 40, speed: 3, depthRange: [400, 580] },
            { icon: '🐢', name: 'Turtle', score: 50, speed: 1, depthRange: [200, 400] },
            { icon: '🦀', name: 'Crab', score: 60, speed: 1, depthRange: [550, 580] }, // Bottom dweller
            { icon: '🦞', name: 'Lobster', score: 70, speed: 1.2, depthRange: [550, 580] },
            { icon: '🐚', name: 'Clam', score: 80, speed: 0.5, depthRange: [560, 590] },
            { icon: '🦈', name: 'Shark', score: 100, speed: 4, depthRange: [300, 500] },
            { icon: '🐳', name: 'Whale', score: 200, speed: 1, depthRange: [350, 550] } // Rare/Slow but big
        ];

        this.fishes = [];

        // Input Binding
        this.handleKeyDown = (e) => this.onKeyDown(e);
        this.handleMouseMove = (e) => this.onMouseMove(e);
        this.handleClick = (e) => this.onClick(e);

        this.canvas.addEventListener('mousemove', this.handleMouseMove);
        this.canvas.addEventListener('mousedown', this.handleClick);
        window.addEventListener('keydown', this.handleKeyDown);

        this.restart();
    }

    destroy() {
        this.stop();
        this.canvas.removeEventListener('mousemove', this.handleMouseMove);
        this.canvas.removeEventListener('mousedown', this.handleClick);
        window.removeEventListener('keydown', this.handleKeyDown);
    }

    restart() {
        this.round = 1;
        this.score = 0;
        this.resetRound();
    }

    resetRound() {
        this.catchCount = 0;
        this.fishes = [];
        this.boatX = 400;
        this.hookState = 'IDLE';
        this.hookY = this.waterLevel - 20;

        // Spawn initial fish
        for (let i = 0; i < 8; i++) {
            this.spawnFish();
        }

        this.showingRoundMsg = true;
        setTimeout(() => { this.showingRoundMsg = false; }, 2000); // "Round 1"

        this.start();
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

    spawnFish() {
        const type = this.FISH_TYPES[Math.floor(Math.random() * this.FISH_TYPES.length)];
        // Determine depth
        const depth = Math.random() * (type.depthRange[1] - type.depthRange[0]) + type.depthRange[0];
        // Determine side
        const fromLeft = Math.random() < 0.5;

        this.fishes.push({
            x: fromLeft ? -50 : 850,
            y: depth,
            vx: fromLeft ? type.speed + (this.round * 0.2) : -(type.speed + (this.round * 0.2)),
            type: type,
            scale: (type.name === 'Whale' || type.name === 'Shark') ? 2 : 1.2
        });
    }

    onMouseMove(e) {
        if (this.hookState === 'IDLE') {
            const rect = this.canvas.getBoundingClientRect();
            this.boatX = e.clientX - rect.left;
            // Clamp
            if (this.boatX < 20) this.boatX = 20;
            if (this.boatX > 780) this.boatX = 780;
        }
    }

    onClick(e) {
        if (this.hookState === 'IDLE') {
            this.hookState = 'DROPPING';
        }
    }

    onKeyDown(e) {
        if (e.code === 'Space' || e.code === 'ArrowDown') {
            if (this.hookState === 'IDLE') {
                this.hookState = 'DROPPING';
            }
        }
    }

    update() {
        if (this.showingRoundMsg) return;

        // Fish Spawning
        if (this.fishes.length < 8 + this.round) {
            if (Math.random() < 0.02) this.spawnFish();
        }

        // Update Fish
        for (let i = this.fishes.length - 1; i >= 0; i--) {
            const f = this.fishes[i];
            f.x += f.vx;
            // Despawn
            if ((f.vx > 0 && f.x > 900) || (f.vx < 0 && f.x < -100)) {
                this.fishes.splice(i, 1);
            }
        }

        // Hook Logic
        if (this.hookState === 'IDLE') {
            this.hookY = this.waterLevel - 20;
        }
        else if (this.hookState === 'DROPPING') {
            this.hookY += this.dropSpeed;

            // Check Collision
            // Simple box/circle check
            for (let i = this.fishes.length - 1; i >= 0; i--) {
                const f = this.fishes[i];
                // Hitbox approximation
                const dx = Math.abs(this.boatX - f.x);
                const dy = Math.abs(this.hookY - f.y);
                const size = 20 * f.scale;

                if (dx < size && dy < size) {
                    // CAUGHT!
                    this.caughtFish = f;
                    this.fishes.splice(i, 1);
                    this.hookState = 'REELING';
                    break;
                }
            }

            // Hit bottom?
            if (this.hookY > 600) {
                this.hookState = 'REELING';
            }
        }
        else if (this.hookState === 'REELING') {
            this.hookY -= this.reelSpeed;
            if (this.hookY <= this.waterLevel - 20) {
                // Reached top
                if (this.caughtFish) {
                    this.score += this.caughtFish.type.score;
                    this.catchCount++;
                    this.caughtFish = null;

                    if (this.catchCount >= this.quota) {
                        this.round++;
                        this.resetRound();
                        return;
                    }
                }
                this.hookState = 'IDLE';
            }
        }
    }

    draw() {
        // Sky
        this.ctx.fillStyle = this.SKY_COLOR;
        this.ctx.fillRect(0, 0, 800, 600);

        // Water
        this.ctx.fillStyle = this.WATER_COLOR;
        this.ctx.fillRect(0, this.waterLevel, 800, 600 - this.waterLevel);

        // --- Fish ---
        this.ctx.font = "30px Arial";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";

        for (let f of this.fishes) {
            this.ctx.save();
            this.ctx.translate(f.x, f.y);
            this.ctx.scale(f.vx > 0 ? -f.scale : f.scale, f.scale); // Flip if moving right (depends on emoji orientation)
            // Emojis usually face left?
            // Let's assume default is Left facing. If moving right (vx > 0), we flip X (-1).
            // Actually, standard emoji fish usually face Left. 
            // So if vx > 0 (Right), flip X so it faces Right.
            // Wait, scale(-1, 1) flips horizontally.

            this.ctx.fillText(f.type.icon, 0, 0);
            this.ctx.restore();
        }

        // --- Hook/Line ---
        this.ctx.strokeStyle = "#ffffff";
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(this.boatX, this.waterLevel - 30); // Rod tip
        this.ctx.lineTo(this.boatX, this.hookY);
        this.ctx.stroke();

        // Hook visual
        this.ctx.fillStyle = "#aaa";
        if (this.caughtFish) {
            // Draw caught fish on hook
            this.ctx.save();
            this.ctx.translate(this.boatX, this.hookY + 10);
            // Spin logic? Or just draw
            this.ctx.font = "30px Arial";
            this.ctx.fillText(this.caughtFish.type.icon, 0, 0);
            this.ctx.restore();
        } else {
            // Draw hook 'J'
            this.ctx.beginPath();
            this.ctx.arc(this.boatX - 5, this.hookY, 5, 0, Math.PI, false);
            this.ctx.stroke();
        }

        // --- Boat ---
        this.ctx.fillStyle = "#ff4444";
        this.ctx.fillRect(this.boatX - 30, this.waterLevel - 40, 60, 40);
        // Mast
        this.ctx.beginPath();
        this.ctx.moveTo(this.boatX, this.waterLevel - 40);
        this.ctx.lineTo(this.boatX, this.waterLevel - 70);
        this.ctx.stroke();

        // --- UI ---
        this.ctx.fillStyle = this.HUD_COLOR;
        this.ctx.font = "24px Monospace";
        this.ctx.textAlign = "left";
        this.ctx.fillText(`SCORE: ${this.score}`, 20, 40);
        this.ctx.fillText(`ROUND: ${this.round}`, 20, 70);
        this.ctx.fillText(`QUOTA: ${this.catchCount}/${this.quota}`, 20, 100);

        if (this.showingRoundMsg) {
            this.ctx.fillStyle = "rgba(0,0,0,0.7)";
            this.ctx.fillRect(0, 200, 800, 200);
            this.ctx.fillStyle = "#ffff00";
            this.ctx.textAlign = "center";
            this.ctx.font = "50px Monospace";
            this.ctx.fillText(`ROUND ${this.round}`, 400, 300);
            this.ctx.font = "30px Monospace";
            this.ctx.fillText("CATCH 10 FISH!", 400, 350);
        }
    }

    loop() {
        if (!this.running) return;
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }
}
