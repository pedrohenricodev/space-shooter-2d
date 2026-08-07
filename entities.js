// ===== NOVA STRIKE — Entities =====

// ===== PLAYER =====
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 16;
        this.speed = 5;
        this.shootCooldown = 0;
        this.shootRate = 12;
        this.invincible = false;
        this.invincibleTimer = 0;
        this.activePowerup = null;
        this.powerupTimer = 0;
        this.powerupDuration = 600;
        this.engineFlicker = 0;
        this.tilt = 0;
    }

    update() {
        // Movement
        let dx = 0, dy = 0;
        if (keys['ArrowLeft'] || keys['KeyA']) dx -= 1;
        if (keys['ArrowRight'] || keys['KeyD']) dx += 1;
        if (keys['ArrowUp'] || keys['KeyW']) dy -= 1;
        if (keys['ArrowDown'] || keys['KeyS']) dy += 1;

        // Normalize diagonal
        if (dx !== 0 && dy !== 0) {
            dx *= 0.707;
            dy *= 0.707;
        }

        this.x += dx * this.speed;
        this.y += dy * this.speed;
        this.tilt += (dx * 0.3 - this.tilt) * 0.1;

        // Bounds
        this.x = Math.max(this.radius, Math.min(canvas.width - this.radius, this.x));
        this.y = Math.max(this.radius, Math.min(canvas.height - this.radius, this.y));

        // Cooldown
        if (this.shootCooldown > 0) this.shootCooldown--;

        // Invincibility
        if (this.invincible) {
            this.invincibleTimer--;
            if (this.invincibleTimer <= 0) this.invincible = false;
        }

        // Engine particles
        this.engineFlicker++;
        if (this.engineFlicker % 2 === 0) {
            particles.push(new Particle(
                this.x + (Math.random() - 0.5) * 6,
                this.y + this.radius + 4,
                (Math.random() - 0.5) * 0.5,
                Math.random() * 2 + 1,
                Math.random() > 0.5 ? '#00f0ff' : '#7b2ff7',
                Math.random() * 8 + 4
            ));
        }
    }

    shoot() {
        if (this.shootCooldown > 0) return;

        const rate = this.activePowerup === 'rapid' ? 5 : this.shootRate;
        this.shootCooldown = rate;

        if (this.activePowerup === 'spread') {
            bullets.push(new Bullet(this.x, this.y - this.radius, 0, -10, 1));
            bullets.push(new Bullet(this.x, this.y - this.radius, -2, -9.5, 1));
            bullets.push(new Bullet(this.x, this.y - this.radius, 2, -9.5, 1));
        } else {
            bullets.push(new Bullet(this.x, this.y - this.radius, 0, -10, 1));
        }

        AudioSys.playShoot();
    }

    draw(ctx) {
        if (this.invincible && Math.floor(this.invincibleTimer / 4) % 2 === 0) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.tilt);

        // Ship body (triangle with details)
        ctx.beginPath();
        ctx.moveTo(0, -this.radius - 4);
        ctx.lineTo(-this.radius + 2, this.radius);
        ctx.lineTo(-4, this.radius - 6);
        ctx.lineTo(0, this.radius);
        ctx.lineTo(4, this.radius - 6);
        ctx.lineTo(this.radius - 2, this.radius);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, -this.radius, 0, this.radius);
        grad.addColorStop(0, '#00f0ff');
        grad.addColorStop(0.5, '#0088aa');
        grad.addColorStop(1, '#004466');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Cockpit
        ctx.beginPath();
        ctx.ellipse(0, -2, 4, 7, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 240, 255, 0.8)';
        ctx.fill();

        // Shield visual
        if (this.activePowerup === 'shield') {
            ctx.beginPath();
            ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(123, 47, 247, 0.6)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = 'rgba(123, 47, 247, 0.1)';
            ctx.fill();
        }

        // Engine glow
        ctx.beginPath();
        ctx.ellipse(0, this.radius + 2, 4, 6 + Math.random() * 3, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 240, 255, 0.7)';
        ctx.fill();

        ctx.restore();
    }
}

// ===== BULLET =====
class Bullet {
    constructor(x, y, vx, vy, damage) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.damage = damage;
        this.radius = 4;
        this.trail = [];
    }

    update() {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 5) this.trail.shift();
        this.x += this.vx;
        this.y += this.vy;
    }

    offscreen() {
        return this.y < -20 || this.y > canvas.height + 20 ||
               this.x < -20 || this.x > canvas.width + 20;
    }

    draw(ctx) {
        // Trail
        for (let i = 0; i < this.trail.length; i++) {
            const alpha = i / this.trail.length * 0.4;
            ctx.beginPath();
            ctx.arc(this.trail[i].x, this.trail[i].y, this.radius * 0.6, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(0, 240, 255, ${alpha})`;
            ctx.fill();
        }

        // Bullet
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#00f0ff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 240, 255, 0.2)';
        ctx.fill();
    }
}

// ===== ENEMY BULLET =====
class EnemyBullet {
    constructor(x, y, vx, vy) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.radius = 5;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
    }

    offscreen() {
        return this.y < -20 || this.y > canvas.height + 20 ||
               this.x < -20 || this.x > canvas.width + 20;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#ff3355';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 51, 85, 0.3)';
        ctx.fill();
    }
}

// ===== ENEMY =====
class Enemy {
    constructor(x, y, type, wave) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.wave = wave;
        this.time = Math.random() * 100;
        this.shootTimer = Math.random() * 60 + 30;
        this.entered = false;
        // Target Y: hover zone in upper 55% of screen
        this.targetY = 60 + Math.random() * (canvas.height * 0.45);
        this.baseX = x;

        if (type === 'basic') {
            this.radius = 14;
            this.hp = 1 + Math.floor(wave / 3);
            this.speed = 2 + wave * 0.15;
            this.points = 10;
            this.color = '#ff6b35';
        } else if (type === 'zigzag') {
            this.radius = 12;
            this.hp = 1 + Math.floor(wave / 4);
            this.speed = 2.5 + wave * 0.15;
            this.points = 20;
            this.color = '#ffd700';
        } else { // heavy
            this.radius = 22;
            this.hp = 4 + Math.floor(wave / 2);
            this.speed = 1.2 + wave * 0.08;
            this.points = 40;
            this.color = '#ff3355';
        }
        this.maxHp = this.hp;
    }

    update() {
        this.time++;

        // Enter phase: move down to target position
        if (!this.entered) {
            this.y += this.speed;
            if (this.y >= this.targetY) {
                this.y = this.targetY;
                this.entered = true;
            }
        } else {
            // Hover phase: stay in area with movement patterns
            if (this.type === 'zigzag') {
                this.x = this.baseX + Math.sin(this.time * 0.03) * 80;
                this.y = this.targetY + Math.sin(this.time * 0.05) * 20;
            } else if (this.type === 'heavy') {
                this.x = this.baseX + Math.sin(this.time * 0.015) * 40;
                this.y = this.targetY + Math.cos(this.time * 0.02) * 10;
            } else {
                this.x = this.baseX + Math.sin(this.time * 0.02) * 50;
                this.y = this.targetY + Math.sin(this.time * 0.04) * 15;
            }
        }

        // Shooting
        this.shootTimer--;
        if (this.shootTimer <= 0 && this.y > 0 && this.y < canvas.height * 0.7) {
            this.shootTimer = this.type === 'heavy' ? 40 : 80 - this.wave * 2;
            if (player) {
                const dx = player.x - this.x;
                const dy = player.y - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const speed = 3 + this.wave * 0.2;
                enemyBullets.push(new EnemyBullet(
                    this.x, this.y + this.radius,
                    (dx / dist) * speed,
                    (dy / dist) * speed
                ));
            }
        }

        // Bounds
        this.x = Math.max(this.radius, Math.min(canvas.width - this.radius, this.x));
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        if (this.type === 'basic') {
            // Diamond shape
            ctx.beginPath();
            ctx.moveTo(0, -this.radius);
            ctx.lineTo(this.radius, 0);
            ctx.lineTo(0, this.radius);
            ctx.lineTo(-this.radius, 0);
            ctx.closePath();
            ctx.fillStyle = this.color;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 107, 53, 0.5)';
            ctx.stroke();
            // Eye
            ctx.beginPath();
            ctx.arc(0, 0, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
        } else if (this.type === 'zigzag') {
            // Triangle
            ctx.beginPath();
            ctx.moveTo(0, this.radius);
            ctx.lineTo(-this.radius, -this.radius * 0.7);
            ctx.lineTo(this.radius, -this.radius * 0.7);
            ctx.closePath();
            ctx.fillStyle = this.color;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 215, 0, 0.5)';
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 0, 3, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
        } else { // heavy
            // Hexagon
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI / 3) * i - Math.PI / 6;
                const px = Math.cos(angle) * this.radius;
                const py = Math.sin(angle) * this.radius;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fillStyle = this.color;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 51, 85, 0.5)';
            ctx.lineWidth = 2;
            ctx.stroke();
            // Inner detail
            ctx.beginPath();
            ctx.arc(0, 0, this.radius * 0.5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 51, 85, 0.4)';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, 0, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
        }

        // HP bar for damaged enemies
        if (this.hp < this.maxHp) {
            const barW = this.radius * 2;
            const barH = 3;
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(-barW / 2, -this.radius - 8, barW, barH);
            ctx.fillStyle = '#0f0';
            ctx.fillRect(-barW / 2, -this.radius - 8, barW * (this.hp / this.maxHp), barH);
        }

        ctx.restore();
    }
}

// ===== BOSS =====
class Boss {
    constructor(x, y, wave) {
        this.x = x;
        this.y = y;
        this.targetY = 100;
        this.radius = 50;
        this.hp = 50 + wave * 15;
        this.maxHp = this.hp;
        this.time = 0;
        this.phase = 0;
        this.shootTimer = 0;
        this.speed = 1;
        this.color = '#ff3355';
    }

    update() {
        this.time++;

        // Enter
        if (this.y < this.targetY) {
            this.y += 1;
            return;
        }

        // Rest cycle: every 240 frames, boss pauses for 70 frames (vulnerability window)
        const cycle = this.time % 240;
        if (cycle >= 170) {
            // Resting — slight hover only, easy to hit
            this.y = this.targetY + Math.sin(this.time * 0.03) * 4;
            return;
        }

        // Movement pattern — slower and narrower so player can track
        this.x = canvas.width / 2 + Math.sin(this.time * 0.008) * (canvas.width * 0.22);
        this.y = this.targetY + Math.sin(this.time * 0.012) * 15;

        // Shooting patterns (slightly slower cadence)
        this.shootTimer--;
        if (this.shootTimer <= 0) {
            this.phase = (this.phase + 1) % 3;
            this.shootTimer = 45;

            if (this.phase === 0) {
                // Spread shot
                for (let i = -2; i <= 2; i++) {
                    enemyBullets.push(new EnemyBullet(
                        this.x, this.y + this.radius,
                        i * 1.5, 4
                    ));
                }
            } else if (this.phase === 1) {
                // Aimed shot (slower so player can dodge)
                if (player) {
                    const dx = player.x - this.x;
                    const dy = player.y - this.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    enemyBullets.push(new EnemyBullet(
                        this.x, this.y + this.radius,
                        (dx / dist) * 3.5,
                        (dy / dist) * 3.5
                    ));
                }
            } else {
                // Circle burst
                for (let i = 0; i < 8; i++) {
                    const angle = (Math.PI * 2 / 8) * i;
                    enemyBullets.push(new EnemyBullet(
                        this.x, this.y,
                        Math.cos(angle) * 3,
                        Math.sin(angle) * 3
                    ));
                }
            }
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        // Main body
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI / 4) * i + this.time * 0.01;
            const r = this.radius + Math.sin(this.time * 0.05 + i) * 5;
            const px = Math.cos(angle) * r;
            const py = Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
        grad.addColorStop(0, '#ff6b35');
        grad.addColorStop(1, '#ff3355');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 51, 85, 0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Core
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.2, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();

        // Glow
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 51, 85, ${0.2 + Math.sin(this.time * 0.1) * 0.1})`;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.restore();
    }
}

// ===== POWERUP =====
class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.radius = 12;
        this.speed = 1.5;
        this.time = 0;
    }

    update() {
        this.y += this.speed;
        this.time++;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        const pulse = 1 + Math.sin(this.time * 0.1) * 0.15;
        ctx.scale(pulse, pulse);

        // Outer glow
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 2);
        let color;
        if (this.type === 'rapid') color = '0, 240, 255';
        else if (this.type === 'spread') color = '255, 215, 0';
        else color = '123, 47, 247';
        ctx.fillStyle = `rgba(${color}, 0.2)`;
        ctx.fill();

        // Body
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, 0.8)`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${color}, 1)`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Icon
        ctx.fillStyle = '#fff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (this.type === 'rapid') ctx.fillText('⚡', 0, 0);
        else if (this.type === 'spread') ctx.fillText('⋔', 0, 0);
        else ctx.fillText('🛡', 0, 0);

        ctx.restore();
    }
}

// ===== PARTICLE =====
class Particle {
    constructor(x, y, vx, vy, color, life) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.life = life;
        this.maxLife = life;
        this.radius = Math.random() * 3 + 1;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.98;
        this.vy *= 0.98;
        this.life--;
    }

    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * alpha, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.globalAlpha = alpha;
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}
