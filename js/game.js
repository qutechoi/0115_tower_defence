import { Tower, Enemy, Projectile } from './entities.js';
import { AudioSystem } from './audio.js';
import { Particle } from './particles.js';

export class Game {
    constructor(ctx, uiCallback) {
        this.ctx = ctx;
        this.width = ctx.canvas.width;
        this.height = ctx.canvas.height;
        this.uiCallback = uiCallback;

        this.audio = new AudioSystem();

        this.wave = 1;
        this.lives = 20;
        this.money = 300;
        this.waveInProgress = false;
        this.spawning = false;
        this.gameSpeed = 1; // 1x, 2x, 3x speed control

        this.towers = [];
        this.enemies = [];
        this.projectiles = [];
        this.particles = [];

        this.placingMode = false;
        this.placingType = null;
        this.mouseX = 0;
        this.mouseY = 0;
        this.selectedTower = null;

        this.path = [];
        this.generatePath();

        this.setupInput();
    }

    resize(width, height) {
        this.width = width;
        this.height = height;
        this.generatePath();
        // Here we might need to kill all enemies as path changed, or just let them float?
        // Ideally we shouldn't resize during a wave, but for now it's okay.
    }

    generatePath() {
        const w = this.width;
        const h = this.height;

        // Dynamic path based on screen size
        this.path = [
            { x: 0, y: h * 0.5 },
            { x: w * 0.15, y: h * 0.5 },
            { x: w * 0.15, y: h * 0.2 }, // Up
            { x: w * 0.35, y: h * 0.2 },
            { x: w * 0.35, y: h * 0.8 }, // Down big
            { x: w * 0.60, y: h * 0.8 },
            { x: w * 0.60, y: h * 0.3 }, // Up
            { x: w * 0.85, y: h * 0.3 },
            { x: w * 0.85, y: h * 0.6 }, // Down
            { x: w, y: h * 0.6 }
        ];
    }

    setupInput() {
        this.ctx.canvas.addEventListener('mousemove', (e) => {
            const rect = this.ctx.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });

        this.ctx.canvas.addEventListener('click', () => {
            if (this.placingMode) {
                this.tryPlaceTower();
            } else {
                this.handleSelection();
            }
        });

        // Right click to cancel
        this.ctx.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (this.placingMode) {
                this.placingMode = false;
                this.placingType = null;
                document.querySelectorAll('.tower-card').forEach(c => c.classList.remove('selected'));
                this.uiCallback && this.uiCallback();
            }
        });
    }

    selectTowerToBuild(type) {
        this.placingMode = true;
        this.placingType = type;
        this.selectedTower = null;
    }

    tryPlaceTower() {
        const costMap = { 'blaster': 50, 'cannon': 100, 'sniper': 150 };
        const cost = costMap[this.placingType];

        if (this.money >= cost) {
            // Check collision with existing towers
            const towerDist = 30; // Min dist between towers
            const farEnoughFromTowers = !this.towers.some(t => Math.hypot(t.x - this.mouseX, t.y - this.mouseY) < towerDist);

            // Check collision with path
            // Simple check: distance from each path segment
            let farEnoughFromPath = true;
            for (let i = 0; i < this.path.length - 1; i++) {
                const p1 = this.path[i];
                const p2 = this.path[i + 1];
                if (this.distToSegment({ x: this.mouseX, y: this.mouseY }, p1, p2) < 40) {
                    farEnoughFromPath = false;
                    break;
                }
            }

            if (farEnoughFromTowers && farEnoughFromPath) {
                this.towers.push(new Tower(this.mouseX, this.mouseY, this.placingType));
                this.money -= cost;
                this.placingMode = false;
                this.placingType = null;
                document.querySelectorAll('.tower-card').forEach(c => c.classList.remove('selected'));

                // Play placement sound?
                this.audio.playTone(300, 'sine', 0.1);
            }
        }
    }

    distToSegment(p, v, w) {
        const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2;
        if (l2 == 0) return Math.hypot(p.x - v.x, p.y - v.y);
        let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
    }

    handleSelection() {
        const clickedTower = this.towers.find(t => Math.hypot(t.x - this.mouseX, t.y - this.mouseY) < 20);
        this.selectedTower = clickedTower || null;
        if (this.selectedTower) {
            // Play select sound
            this.audio.playTone(600, 'sine', 0.05);
        }
    }

    upgradeTower() {
        if (!this.selectedTower) return;

        const cost = Math.floor(100 * Math.pow(1.5, this.selectedTower.level));
        if (this.money >= cost && this.selectedTower.level < 5) {
            this.money -= cost;
            this.selectedTower.upgrade();
            this.audio.playUpgrade();

            // Effect
            // Can add particle effect here later
        }
    }

    startNextWave() {
        console.log('startNextWave called, current wave:', this.wave); // Debug log
        if (this.waveInProgress) {
            console.log('Wave already in progress, skipping');
            return;
        }
        this.waveInProgress = true;
        this.spawnEnemies();
    }

    spawnEnemies() {
        const count = 5 + Math.floor(this.wave * 1.5);
        let spawned = 0;
        const wave = this.wave;
        this.spawning = true;

        console.log(`Spawning ${count} enemies for wave ${wave}`); // Debug log

        const interval = setInterval(() => {
            let type = 'basic';
            if (wave > 2 && Math.random() < 0.2) type = 'fast';
            if (wave > 4 && Math.random() < 0.1) type = 'tank';
            if (wave % 5 === 0 && spawned === count - 1) type = 'boss'; // Boss is last

            const stats = {
                health: 20 * Math.pow(1.3, wave - 1),
                speed: 1.5 + (wave * 0.05)
            };

            if (type === 'fast') {
                stats.health *= 0.6;
                stats.speed *= 1.8;
            } else if (type === 'tank') {
                stats.health *= 3;
                stats.speed *= 0.6;
            } else if (type === 'boss') {
                stats.health *= 10;
                stats.speed *= 0.5;
            }

            this.enemies.push(new Enemy(this.path, stats, type));
            spawned++;
            if (spawned >= count) {
                clearInterval(interval);
                this.spawning = false;
            }
        }, 800);
    }

    setGameSpeed(speed) {
        this.gameSpeed = Math.max(1, Math.min(3, speed)); // Clamp between 1 and 3
        console.log('Game speed set to:', this.gameSpeed + 'x');
    }

    update() {
        // Apply game speed by running update loop multiple times
        for (let i = 0; i < this.gameSpeed; i++) {
            this.updateGame();
        }
    }

    updateGame() {
        this.enemies = this.enemies.filter(e => !e.markedForDeletion);
        this.projectiles = this.projectiles.filter(p => !p.markedForDeletion);

        if (this.lives <= 0) {
            // Game Over Logic could go here
            return;
        }

        // Check wave status with a delay buffer?
        // Simple validation: If no enemies and flag is true, check if max spawned?
        // For now, simple check is good enough.
        if (this.waveInProgress && !this.spawning && this.enemies.length === 0) {
            // We assume spawn is done if enemies are 0. 
            // Better: 'Wave Cleared'
            this.waveInProgress = false;
            this.wave++;
            this.money += 100 + (this.wave * 10); // Wave clear bonus
            // Play wave clear sound
            this.audio.playTone(400, 'triangle', 0.2);
            setTimeout(() => this.audio.playTone(600, 'triangle', 0.4), 200);
        }

        this.enemies.forEach(e => {
            e.update();
            if (e.reachedEnd) {
                this.lives = Math.max(0, this.lives - (e.type === 'boss' ? 5 : 1));
                e.markedForDeletion = true;
                this.audio.playTone(100, 'sawtooth', 0.3); // Hurt sound
            }
            if (e.health <= 0 && !e.rewarded) {
                for (let i = 0; i < 8; i++) this.particles.push(new Particle(e.x, e.y, e.color, 2, 20));
                let reward = 10;
                if (e.type === 'fast') reward = 15;
                if (e.type === 'tank') reward = 25;
                if (e.type === 'boss') reward = 100;

                this.money += reward;
                e.rewarded = true;
                e.markedForDeletion = true; // Mark enemy for deletion
                this.audio.playEnemyHit(); // Kill sound
            }
        });

        this.towers.forEach(t => t.update(this.enemies, (p) => {
            this.projectiles.push(p);
            this.particles.push(new Particle(t.x, t.y, t.color, 1, 10)); // Shoot effect
        }, this.audio));
        this.projectiles.forEach(p => p.update());

        this.particles.forEach(p => p.update());
        this.particles = this.particles.filter(p => !p.markedForDeletion);
    }

    draw() {
        this.ctx.fillStyle = '#101010'; // Fill for trail effect? No, full clear
        this.ctx.clearRect(0, 0, this.width, this.height);

        // Grid lines (subtle)
        this.ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        this.ctx.lineWidth = 1;
        const gridSize = 50;
        this.ctx.beginPath();
        for (let x = 0; x < this.width; x += gridSize) { this.ctx.moveTo(x, 0); this.ctx.lineTo(x, this.height); }
        for (let y = 0; y < this.height; y += gridSize) { this.ctx.moveTo(0, y); this.ctx.lineTo(this.width, y); }
        this.ctx.stroke();

        // Draw Path (Enhanced)
        this.ctx.lineWidth = 40;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';

        // Glow
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = 'rgba(102, 252, 241, 0.3)';
        this.ctx.strokeStyle = 'rgba(102, 252, 241, 0.1)';
        this.drawPathLine();

        // Inner
        this.ctx.shadowBlur = 0;
        this.ctx.strokeStyle = 'rgba(102, 252, 241, 0.2)';
        this.ctx.lineWidth = 20;
        this.drawPathLine();

        // Center line
        this.ctx.strokeStyle = 'rgba(102, 252, 241, 0.8)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([10, 10]);
        // Animate dash offset?
        this.ctx.lineDashOffset = -Date.now() / 20;
        this.drawPathLine();
        this.ctx.setLineDash([]);

        this.towers.forEach(t => t.draw(this.ctx));
        this.enemies.forEach(e => e.draw(this.ctx));
        this.projectiles.forEach(p => p.draw(this.ctx));
        this.particles.forEach(p => p.draw(this.ctx));

        if (this.placingMode) {
            this.ctx.beginPath();
            this.ctx.arc(this.mouseX, this.mouseY, 15, 0, Math.PI * 2);
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            this.ctx.fill();

            this.ctx.beginPath();
            let range = 100;
            if (this.placingType === 'blaster') range = 120;
            if (this.placingType === 'cannon') range = 100;
            if (this.placingType === 'sniper') range = 300;

            this.ctx.arc(this.mouseX, this.mouseY, range, 0, Math.PI * 2);
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            this.ctx.setLineDash([5, 5]);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }

        if (this.selectedTower) {
            this.ctx.beginPath();
            this.ctx.arc(this.selectedTower.x, this.selectedTower.y, 25, 0, Math.PI * 2);
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            this.ctx.beginPath();
            this.ctx.arc(this.selectedTower.x, this.selectedTower.y, this.selectedTower.range, 0, Math.PI * 2);
            this.ctx.strokeStyle = 'rgba(0, 243, 255, 0.5)';
            this.ctx.setLineDash([5, 5]);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }
    }

    drawPathLine() {
        this.ctx.beginPath();
        if (this.path.length === 0) return;
        this.ctx.moveTo(this.path[0].x, this.path[0].y);
        for (let i = 1; i < this.path.length; i++) {
            this.ctx.lineTo(this.path[i].x, this.path[i].y);
        }
        this.ctx.stroke();
    }
}
