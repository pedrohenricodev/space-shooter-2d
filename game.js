// ===== NOVA STRIKE — Game Engine =====

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game states
const STATE = { MENU: 0, PLAYING: 1, PAUSED: 2, GAMEOVER: 3 };
let gameState = STATE.MENU;

// Game variables
let score = 0;
let highScore = parseInt(localStorage.getItem('novaStrikeHighScore')) || 0;
let wave = 1;
let kills = 0;
let combo = 0;
let comboTimer = 0;
let lives = 3;
let frameCount = 0;
let lastTime = 0;
let deltaTime = 0;
let screenShake = 0;
let screenShakeDecay = 0.9;

// Entity arrays
let player = null;
let bullets = [];
let enemyBullets = [];
let enemies = [];
let particles = [];
let powerups = [];
let stars = [];
let boss = null;

// Wave management
let waveEnemiesLeft = 0;
let waveDelay = 0;
let bossWave = false;

// Special attack system
let specialCharge = 0;
const SPECIAL_MAX = 8; // kills needed to charge
let specialReady = false;
let specialActive = false;
let specialTimer = 0;

// Input
const keys = {};
let mouseDown = false;
let mouseX = 0, mouseY = 0;

// Canvas resize
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Input handlers
window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameState === STATE.PLAYING) pauseGame();
        else if (gameState === STATE.PAUSED) resumeGame();
    }
    // Special attack activation
    if ((e.code === 'KeyQ' || e.code === 'ShiftLeft') && gameState === STATE.PLAYING && specialReady) {
        activateSpecial();
    }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('mousedown', (e) => { mouseDown = true; mouseX = e.clientX; mouseY = e.clientY; });
window.addEventListener('mouseup', () => { mouseDown = false; });
window.addEventListener('mousemove', (e) => { mouseX = e.clientX; mouseY = e.clientY; });

// ===== GAME FLOW =====
function startGame() {
    gameState = STATE.PLAYING;
    score = 0;
    wave = 1;
    kills = 0;
    combo = 0;
    lives = 3;
    bullets = [];
    enemyBullets = [];
    enemies = [];
    particles = [];
    powerups = [];
    boss = null;
    bossWave = false;
    waveDelay = 60;
    waveEnemiesLeft = 0;

    player = new Player(canvas.width / 2, canvas.height - 80);
    specialCharge = 0;
    specialReady = false;
    specialActive = false;
    initStars();
    spawnWave();

    UI.showHUD();
    UI.hideScreen('screen-start');
    UI.hideScreen('screen-gameover');
    UI.updateScore(0);
    UI.updateWave(1);
    UI.updateLives(lives);
    UI.hideBossBar();
}

function pauseGame() {
    gameState = STATE.PAUSED;
    UI.showScreen('screen-pause');
}

function resumeGame() {
    gameState = STATE.PLAYING;
    UI.hideScreen('screen-pause');
}

function gameOver() {
    gameState = STATE.GAMEOVER;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('novaStrikeHighScore', highScore);
        UI.showNewRecord();
    }
    UI.showGameOver(score, wave, kills);
}

function quitToMenu() {
    gameState = STATE.MENU;
    UI.hideScreen('screen-pause');
    UI.hideHUD();
    UI.showScreen('screen-start');
    UI.updateHighScore(highScore);
}

// ===== WAVE SYSTEM =====
function spawnWave() {
    waveEnemiesLeft = 0;
    bossWave = (wave % 5 === 0);

    if (bossWave) {
        boss = new Boss(canvas.width / 2, -100, wave);
        UI.showBossBar();
        UI.announceWave(`⚠ BOSS WAVE ${wave} ⚠`);
    } else {
        const count = 5 + wave * 2;
        for (let i = 0; i < count; i++) {
            const type = getEnemyType();
            const x = 60 + Math.random() * (canvas.width - 120);
            const y = -40 - Math.random() * 300;
            enemies.push(new Enemy(x, y, type, wave));
        }
        waveEnemiesLeft = count;
        UI.announceWave(`WAVE ${wave}`);
    }
}

function getEnemyType() {
    const r = Math.random();
    if (wave >= 4 && r < 0.15) return 'heavy';
    if (wave >= 2 && r < 0.4) return 'zigzag';
    return 'basic';
}

function nextWave() {
    wave++;
    waveDelay = 90;
    UI.updateWave(wave);
}

// ===== STARS (parallax background) =====
function initStars() {
    stars = [];
    for (let i = 0; i < 120; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2 + 0.5,
            speed: Math.random() * 1.5 + 0.3,
            alpha: Math.random() * 0.7 + 0.3
        });
    }
}

function updateStars() {
    for (let s of stars) {
        s.y += s.speed * (deltaTime / 16);
        if (s.y > canvas.height) {
            s.y = -2;
            s.x = Math.random() * canvas.width;
        }
    }
}

function drawStars() {
    for (let s of stars) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200, 220, 255, ${s.alpha})`;
        ctx.fill();
    }
}

// ===== MAIN LOOP =====
function gameLoop(timestamp) {
    deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    frameCount++;

    if (deltaTime > 100) deltaTime = 16;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Screen shake
    if (screenShake > 0.5) {
        ctx.save();
        ctx.translate(
            (Math.random() - 0.5) * screenShake,
            (Math.random() - 0.5) * screenShake
        );
        screenShake *= screenShakeDecay;
    }

    // Stars animate in all states
    updateStars();
    drawStars();

    if (gameState === STATE.PLAYING) {
        update();
    }

    if (gameState === STATE.PLAYING || gameState === STATE.PAUSED) {
        draw();
    }

    if (screenShake > 0.5) {
        ctx.restore();
    }

    requestAnimationFrame(gameLoop);
}

function update() {
    player.update();

    // Shooting
    if (keys['Space'] || mouseDown) {
        player.shoot();
    }

    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].update();
        if (bullets[i].offscreen()) bullets.splice(i, 1);
    }

    for (let i = enemyBullets.length - 1; i >= 0; i--) {
        enemyBullets[i].update();
        if (enemyBullets[i].offscreen()) enemyBullets.splice(i, 1);
    }

    // Update enemies (they stay on screen — must be killed)
    for (let i = enemies.length - 1; i >= 0; i--) {
        enemies[i].update();
    }

    // Update boss
    if (boss) {
        boss.update();
        UI.updateBossHP(boss.hp, boss.maxHp);
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        if (particles[i].life <= 0) particles.splice(i, 1);
    }

    // Update powerups
    for (let i = powerups.length - 1; i >= 0; i--) {
        powerups[i].update();
        if (powerups[i].y > canvas.height + 30) powerups.splice(i, 1);
    }

    // Collisions
    handleCollisions();

    // Combo decay
    if (comboTimer > 0) {
        comboTimer--;
        if (comboTimer <= 0) {
            combo = 0;
            UI.hideCombo();
        }
    }

    // Powerup timer
    if (player.powerupTimer > 0) {
        player.powerupTimer--;
        UI.updatePowerupBar(player.powerupTimer / player.powerupDuration);
        if (player.powerupTimer <= 0) {
            player.activePowerup = null;
            UI.hidePowerup();
        }
    }

    // Wave progression — must kill ALL enemies
    if (!bossWave && enemies.length === 0) {
        if (waveDelay > 0) {
            waveDelay--;
        } else {
            nextWave();
            spawnWave();
        }
    }

    if (bossWave && boss && boss.hp <= 0) {
        // Boss defeated
        createExplosion(boss.x, boss.y, 40, '#ff3355');
        createExplosion(boss.x, boss.y, 30, '#ff6b35');
        createExplosion(boss.x, boss.y, 20, '#ffd700');
        score += 500 * wave;
        screenShake = 15;
        AudioSys.playExplosion(true);
        boss = null;
        bossWave = false;
        UI.hideBossBar();
        UI.updateScore(score);
        nextWave();
        spawnWave();
    }
}

function draw() {
    // Draw powerups
    for (let p of powerups) p.draw(ctx);

    // Draw enemies
    for (let e of enemies) e.draw(ctx);

    // Draw boss
    if (boss) boss.draw(ctx);

    // Draw bullets
    for (let b of bullets) b.draw(ctx);
    for (let b of enemyBullets) b.draw(ctx);

    // Draw player
    if (player) player.draw(ctx);

    // Draw particles
    for (let p of particles) p.draw(ctx);
}

// ===== COLLISIONS =====
function handleCollisions() {
    // Player bullets vs enemies
    for (let i = bullets.length - 1; i >= 0; i--) {
        for (let j = enemies.length - 1; j >= 0; j--) {
            if (circleCollision(bullets[i], enemies[j])) {
                enemies[j].hp -= bullets[i].damage;
                createHitParticles(bullets[i].x, bullets[i].y, '#00f0ff');
                bullets.splice(i, 1);

                if (enemies[j].hp <= 0) {
                    destroyEnemy(enemies[j]);
                    enemies.splice(j, 1);
                }
                break;
            }
        }
    }

    // Player bullets vs boss
    if (boss) {
        for (let i = bullets.length - 1; i >= 0; i--) {
            if (circleCollision(bullets[i], boss)) {
                boss.hp -= bullets[i].damage;
                createHitParticles(bullets[i].x, bullets[i].y, '#ff6b35');
                bullets.splice(i, 1);
            }
        }
    }

    // Enemy bullets vs player
    if (player && !player.invincible) {
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
            if (circleCollision(enemyBullets[i], player)) {
                enemyBullets.splice(i, 1);
                hitPlayer();
            }
        }

        // Enemies vs player (collision)
        for (let i = enemies.length - 1; i >= 0; i--) {
            if (circleCollision(enemies[i], player)) {
                destroyEnemy(enemies[i]);
                enemies.splice(i, 1);
                hitPlayer();
            }
        }
    }

    // Powerups vs player
    for (let i = powerups.length - 1; i >= 0; i--) {
        if (circleCollision(powerups[i], player)) {
            applyPowerup(powerups[i].type);
            powerups.splice(i, 1);
        }
    }
}

function hitPlayer() {
    if (player.activePowerup === 'shield') {
        player.activePowerup = null;
        player.powerupTimer = 0;
        UI.hidePowerup();
        createExplosion(player.x, player.y, 10, '#7b2ff7');
        AudioSys.playHit();
        return;
    }

    lives--;
    UI.updateLives(lives);
    screenShake = 10;
    createExplosion(player.x, player.y, 15, '#ff3355');
    AudioSys.playHit();
    player.invincible = true;
    player.invincibleTimer = 90;

    if (lives <= 0) {
        createExplosion(player.x, player.y, 30, '#ff3355');
        createExplosion(player.x, player.y, 20, '#ffd700');
        gameOver();
    }
}

function destroyEnemy(enemy) {
    kills++;
    waveEnemiesLeft--;
    combo++;

    // Charge special
    if (!specialReady) {
        specialCharge++;
        if (specialCharge >= SPECIAL_MAX) {
            specialReady = true;
            UI.showSpecialReady();
        }
        UI.updateSpecialBar(specialCharge / SPECIAL_MAX);
    }
    comboTimer = 120;
    const comboMultiplier = Math.min(combo, 10);
    const points = enemy.points * comboMultiplier;
    score += points;

    createExplosion(enemy.x, enemy.y, enemy.size, enemy.color);
    AudioSys.playExplosion(false);
    screenShake = Math.min(screenShake + 3, 8);

    UI.updateScore(score);
    if (combo > 1) UI.showCombo(comboMultiplier);

    // Drop powerup chance
    if (Math.random() < 0.12) {
        const types = ['rapid', 'spread', 'shield'];
        const type = types[Math.floor(Math.random() * types.length)];
        powerups.push(new PowerUp(enemy.x, enemy.y, type));
    }
}

// ===== UTILITY =====
function circleCollision(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dist = a.radius + b.radius;
    return dx * dx + dy * dy < dist * dist;
}

function createExplosion(x, y, count, color) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4 + 1;
        particles.push(new Particle(
            x, y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            color,
            Math.random() * 20 + 10
        ));
    }
}

function createHitParticles(x, y, color) {
    for (let i = 0; i < 5; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 2 + 0.5;
        particles.push(new Particle(
            x, y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            color,
            Math.random() * 10 + 5
        ));
    }
}

function applyPowerup(type) {
    player.activePowerup = type;
    player.powerupDuration = 600;
    player.powerupTimer = 600;
    AudioSys.playPowerup();
    UI.showPowerup(type);
}

// ===== SPECIAL ATTACK =====
function activateSpecial() {
    specialReady = false;
    specialCharge = 0;
    specialActive = true;
    specialTimer = 30;
    screenShake = 20;

    // Nova blast: damage all enemies on screen
    for (let i = enemies.length - 1; i >= 0; i--) {
        enemies[i].hp -= 10;
        createExplosion(enemies[i].x, enemies[i].y, 8, '#00f0ff');
        if (enemies[i].hp <= 0) {
            destroyEnemy(enemies[i]);
            enemies.splice(i, 1);
        }
    }

    // Damage boss too
    if (boss) {
        boss.hp -= 15;
        createExplosion(boss.x, boss.y, 15, '#00f0ff');
    }

    // Clear enemy bullets
    enemyBullets = [];

    // Visual: big expanding ring
    for (let i = 0; i < 40; i++) {
        const angle = (Math.PI * 2 / 40) * i;
        const speed = 6 + Math.random() * 4;
        particles.push(new Particle(
            player.x, player.y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            Math.random() > 0.5 ? '#00f0ff' : '#7b2ff7',
            30 + Math.random() * 20
        ));
    }

    AudioSys.playExplosion(true);
    UI.hideSpecialReady();
    UI.updateSpecialBar(0);
}

// ===== BUTTON BINDINGS =====
document.getElementById('btn-start').addEventListener('click', startGame);
document.getElementById('btn-resume').addEventListener('click', resumeGame);
document.getElementById('btn-quit').addEventListener('click', quitToMenu);
document.getElementById('btn-restart').addEventListener('click', startGame);
document.getElementById('btn-menu').addEventListener('click', quitToMenu);

// ===== INIT =====
initStars();
UI.updateHighScore(highScore);
requestAnimationFrame(gameLoop);
