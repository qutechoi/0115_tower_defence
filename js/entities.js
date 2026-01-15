export class Entity {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.markedForDeletion = false;
    }
    update() { }
    draw(ctx) { }
}

export class Enemy extends Entity {
    constructor(path, stats, type = 'basic') {
        super(path[0].x, path[0].y);
        this.path = path;
        this.pathIndex = 0;
        this.speed = stats.speed || 1;
        this.health = stats.health || 20;
        this.maxHealth = this.health;
        this.type = type;

        this.radius = 10;
        this.color = '#ff0000';

        if (type === 'fast') { this.color = '#ffaa00'; this.radius = 8; }
        if (type === 'tank') { this.color = '#aa00aa'; this.radius = 15; }
        if (type === 'boss') { this.color = '#ff0000'; this.radius = 25; }
    }

    update() {
        if (this.pathIndex < this.path.length - 1) {
            const target = this.path[this.pathIndex + 1];
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            const distance = Math.hypot(dx, dy);

            if (distance < this.speed) {
                this.x = target.x;
                this.y = target.y;
                this.pathIndex++;
            } else {
                this.x += (dx / distance) * this.speed;
                this.y += (dy / distance) * this.speed;
            }
        } else {
            this.reachedEnd = true;
        }

        this.angle = Math.atan2(this.path[this.pathIndex + 1]?.y - this.y || 0, this.path[this.pathIndex + 1]?.x - this.x || 0);
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        // HP Bar
        const hpPercent = this.health / this.maxHealth;
        ctx.fillStyle = 'rgba(255,0,0,0.5)';
        ctx.fillRect(-10, -this.radius - 8, 20, 4);
        ctx.fillStyle = '#0aff00';
        ctx.fillRect(-10, -this.radius - 8, 20 * Math.max(0, hpPercent), 4);

        // Rotate for direction
        // ctx.rotate(this.angle); // Actually better to keep them upright or rotate?
        // Let's just draw shapes.

        ctx.fillStyle = this.color;
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 1;

        if (this.type === 'tank') {
            ctx.fillRect(-this.radius, -this.radius, this.radius * 2, this.radius * 2);
        } else if (this.type === 'fast') {
            ctx.beginPath();
            ctx.moveTo(this.radius, 0);
            ctx.lineTo(-this.radius, this.radius);
            ctx.lineTo(-this.radius, -this.radius);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fill();
        }

        // Inner detail
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.arc(2, -2, this.radius / 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

export class Tower extends Entity {
    constructor(x, y, type) {
        super(x, y);
        this.type = type;
        this.level = 1;
        this.angle = 0;
        this.target = null;
        this.cooldown = 0;
        this.setupStats();
    }

    setupStats() {
        if (this.type === 'blaster') {
            this.range = 120;
            this.damage = 15;
            this.fireRate = 40;
            this.color = '#00f3ff'; // Cyan
        } else if (this.type === 'cannon') {
            this.range = 100;
            this.damage = 30;
            this.fireRate = 90;
            this.color = '#ff00ff'; // Magenta
        } else if (this.type === 'sniper') {
            this.range = 300;
            this.damage = 100;
            this.fireRate = 180;
            this.color = '#0aff00'; // Lime
        }
    }

    upgrade() {
        if (this.level >= 5) return;
        this.level++;
        this.damage *= 1.4;
        this.range *= 1.1;
        this.fireRate *= 0.9;
    }

    update(enemies, addProjectile, audio) {
        if (this.cooldown > 0) this.cooldown--;

        // Find target
        if (!this.target || this.target.markedForDeletion || this.getDistance(this.target) > this.range) {
            this.target = null;
            let closestDist = Infinity;
            // Preference logic can be added here
            for (const enemy of enemies) {
                const dist = this.getDistance(enemy);
                if (dist <= this.range && dist < closestDist) {
                    closestDist = dist;
                    this.target = enemy;
                }
            }
        }

        if (this.target) {
            // Rotate towards target
            this.angle = Math.atan2(this.target.y - this.y, this.target.x - this.x);

            if (this.cooldown <= 0) {
                this.attack(addProjectile, audio);
                this.cooldown = this.fireRate;
            }
        }
    }

    attack(addProjectile, audio) {
        // Muzzle pos
        const muzzleDist = 20;
        const mx = this.x + Math.cos(this.angle) * muzzleDist;
        const my = this.y + Math.sin(this.angle) * muzzleDist;

        addProjectile(new Projectile(mx, my, this.target, this.damage, this.type));
        audio.playShootSound(this.type);
    }

    getDistance(target) {
        return Math.hypot(target.x - this.x, target.y - this.y);
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        // Draw Range if selected (Handled in Game)

        // Base
        ctx.fillStyle = '#222';
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Level Dots
        ctx.fillStyle = this.color;
        for (let i = 0; i < this.level; i++) {
            const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Turret rotation
        ctx.rotate(this.angle);

        // Barrel
        ctx.fillStyle = this.color;
        if (this.type === 'blaster') {
            ctx.fillRect(0, -3, 20, 6);
        } else if (this.type === 'cannon') {
            ctx.fillRect(0, -6, 18, 12);
        } else if (this.type === 'sniper') {
            ctx.fillRect(0, -2, 30, 4);
        }

        // Turret Body
        ctx.fillStyle = '#eee';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

export class Projectile extends Entity {
    constructor(x, y, target, damage, type) {
        super(x, y);
        this.target = target;
        this.damage = damage;
        this.type = type;

        this.speed = 10;
        if (type === 'sniper') this.speed = 20;
        if (type === 'cannon') this.speed = 6;

        this.radius = 4;
        if (type === 'cannon') this.radius = 6;
    }

    update() {
        if (this.target.markedForDeletion) {
            // Continue to last known pos? Or delete. 
            // Simple: delete for now, or just track position.
            // Let's just self-destruct if target is gone to avoid errors.
            this.markedForDeletion = true;
            return;
        }

        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const dist = Math.hypot(dx, dy);

        if (dist < this.speed) {
            this.hit();
        } else {
            this.x += (dx / dist) * this.speed;
            this.y += (dy / dist) * this.speed;
        }
    }

    hit() {
        this.markedForDeletion = true;
        this.target.health -= this.damage;

        // Splash?
        // if (this.type === 'cannon') ...

        if (this.target.health <= 0) {
            // Killed logic handled in Game
        }
    }

    draw(ctx) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Glow
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#fff';
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}
