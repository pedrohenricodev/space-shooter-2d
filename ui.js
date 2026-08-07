// ===== NOVA STRIKE — UI Manager =====

const UI = {
    // Cache DOM elements
    els: {},

    init() {
        this.els = {
            hud: document.getElementById('hud'),
            scoreValue: document.getElementById('score-value'),
            comboContainer: document.getElementById('hud-combo'),
            comboValue: document.getElementById('combo-value'),
            waveValue: document.getElementById('wave-value'),
            livesContainer: document.getElementById('hud-lives'),
            powerupContainer: document.getElementById('hud-powerup'),
            powerupIcon: document.getElementById('powerup-icon'),
            powerupFill: document.getElementById('powerup-fill'),
            bossContainer: document.getElementById('boss-hp-container'),
            bossFill: document.getElementById('boss-hp-fill'),
            screenStart: document.getElementById('screen-start'),
            screenPause: document.getElementById('screen-pause'),
            screenGameover: document.getElementById('screen-gameover'),
            highScoreValue: document.getElementById('high-score-value'),
            finalScore: document.getElementById('final-score'),
            finalWave: document.getElementById('final-wave'),
            finalKills: document.getElementById('final-kills'),
            newRecord: document.getElementById('new-record'),
            waveAnnounce: document.getElementById('wave-announce'),
            waveAnnounceText: document.getElementById('wave-announce-text'),
            specialFill: document.getElementById('special-fill'),
            specialReady: document.getElementById('special-ready')
        };
    },

    // ===== HUD =====
    showHUD() {
        this.els.hud.classList.remove('hidden');
    },

    hideHUD() {
        this.els.hud.classList.add('hidden');
    },

    updateScore(value) {
        this.els.scoreValue.textContent = value.toLocaleString();
    },

    updateWave(value) {
        this.els.waveValue.textContent = value;
    },

    updateLives(count) {
        let hearts = '';
        for (let i = 0; i < count; i++) hearts += '❤️ ';
        this.els.livesContainer.textContent = hearts.trim();
    },

    // ===== COMBO =====
    showCombo(multiplier) {
        this.els.comboContainer.classList.remove('hidden');
        this.els.comboValue.textContent = `x${multiplier}`;
        // Re-trigger animation
        this.els.comboValue.style.animation = 'none';
        void this.els.comboValue.offsetWidth;
        this.els.comboValue.style.animation = 'comboPulse 0.3s ease';
    },

    hideCombo() {
        this.els.comboContainer.classList.add('hidden');
    },

    // ===== POWERUP =====
    showPowerup(type) {
        this.els.powerupContainer.classList.remove('hidden');
        const icons = { rapid: '⚡', spread: '⋔', shield: '🛡' };
        this.els.powerupIcon.textContent = icons[type] || '⚡';
        this.els.powerupFill.style.width = '100%';
    },

    hidePowerup() {
        this.els.powerupContainer.classList.add('hidden');
    },

    updatePowerupBar(ratio) {
        this.els.powerupFill.style.width = `${Math.max(0, ratio * 100)}%`;
    },

    // ===== BOSS BAR =====
    showBossBar() {
        this.els.bossContainer.classList.remove('hidden');
    },

    hideBossBar() {
        this.els.bossContainer.classList.add('hidden');
    },

    updateBossHP(hp, maxHp) {
        const ratio = Math.max(0, hp / maxHp);
        this.els.bossFill.style.width = `${ratio * 100}%`;
    },

    // ===== SCREENS =====
    showScreen(id) {
        document.getElementById(id).classList.remove('hidden');
    },

    hideScreen(id) {
        document.getElementById(id).classList.add('hidden');
    },

    // ===== GAME OVER =====
    showGameOver(score, wave, kills) {
        this.els.finalScore.textContent = score.toLocaleString();
        this.els.finalWave.textContent = wave;
        this.els.finalKills.textContent = kills;
        this.els.newRecord.classList.add('hidden');
        this.showScreen('screen-gameover');
        AudioSys.playGameOver();
    },

    showNewRecord() {
        this.els.newRecord.classList.remove('hidden');
    },

    updateHighScore(value) {
        this.els.highScoreValue.textContent = value.toLocaleString();
    },

    // ===== SPECIAL METER =====
    updateSpecialBar(ratio) {
        this.els.specialFill.style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
    },

    showSpecialReady() {
        this.els.specialReady.classList.remove('hidden');
    },

    hideSpecialReady() {
        this.els.specialReady.classList.add('hidden');
    },

    // ===== WAVE ANNOUNCE =====
    announceWave(text) {
        this.els.waveAnnounceText.textContent = text;
        this.els.waveAnnounce.classList.remove('hidden');
        // Re-trigger animation
        this.els.waveAnnounceText.style.animation = 'none';
        void this.els.waveAnnounceText.offsetWidth;
        this.els.waveAnnounceText.style.animation = 'waveAnnounce 2s ease forwards';

        AudioSys.playWaveStart();

        setTimeout(() => {
            this.els.waveAnnounce.classList.add('hidden');
        }, 2200);
    }
};

// Initialize UI on load
UI.init();
