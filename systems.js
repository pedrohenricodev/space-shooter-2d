// ===== NOVA STRIKE — Systems (Audio, Helpers) =====

// ===== AUDIO SYSTEM (Web Audio API) =====
const AudioSys = {
    ctx: null,
    masterGain: null,
    initialized: false,

    init() {
        if (this.initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.3;
            this.masterGain.connect(this.ctx.destination);
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API não disponível:', e);
        }
    },

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    playTone(freq, duration, type = 'square', volume = 0.3, slide = 0) {
        if (!this.initialized) this.init();
        if (!this.ctx) return;
        this.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        if (slide !== 0) {
            osc.frequency.exponentialRampToValueAtTime(
                Math.max(freq + slide, 20),
                this.ctx.currentTime + duration
            );
        }

        gain.gain.setValueAtTime(volume, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + duration);
    },

    playNoise(duration, volume = 0.2) {
        if (!this.initialized) this.init();
        if (!this.ctx) return;
        this.resume();

        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }

        const source = this.ctx.createBufferSource();
        source.buffer = buffer;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(volume, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        source.start(this.ctx.currentTime);
    },

    // Sound effects
    playShoot() {
        this.playTone(880, 0.08, 'square', 0.15, -400);
    },

    playExplosion(isBoss = false) {
        if (isBoss) {
            this.playNoise(0.6, 0.4);
            this.playTone(80, 0.5, 'sawtooth', 0.3, -40);
            this.playTone(60, 0.7, 'sine', 0.2, -20);
        } else {
            this.playNoise(0.2, 0.25);
            this.playTone(150, 0.15, 'sawtooth', 0.2, -80);
        }
    },

    playHit() {
        this.playTone(200, 0.2, 'sawtooth', 0.3, -100);
        this.playNoise(0.15, 0.2);
    },

    playPowerup() {
        this.playTone(523, 0.1, 'sine', 0.2);
        setTimeout(() => this.playTone(659, 0.1, 'sine', 0.2), 80);
        setTimeout(() => this.playTone(784, 0.15, 'sine', 0.2), 160);
    },

    playWaveStart() {
        this.playTone(440, 0.15, 'triangle', 0.15);
        setTimeout(() => this.playTone(554, 0.15, 'triangle', 0.15), 120);
        setTimeout(() => this.playTone(659, 0.2, 'triangle', 0.15), 240);
    },

    playGameOver() {
        this.playTone(400, 0.3, 'sawtooth', 0.2, -200);
        setTimeout(() => this.playTone(300, 0.3, 'sawtooth', 0.2, -150), 250);
        setTimeout(() => this.playTone(200, 0.5, 'sawtooth', 0.2, -100), 500);
    }
};

// Init audio on first user interaction
document.addEventListener('click', () => AudioSys.init(), { once: true });
document.addEventListener('keydown', () => AudioSys.init(), { once: true });
