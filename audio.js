/**
 * Audio Engine - Synthesizes all SFX and dynamic background music using Web Audio API
 */
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.sfxGain = null;
        this.bgmGain = null;
        
        this.isMuted = false;
        this.sfxVolume = 0.8;
        this.bgmVolume = 0.5;

        this.engineOsc = null;
        this.engineGain = null;
        this.bgmInterval = null;
        this.isPlayingBgm = false;

        this.loadSettings();
    }

    loadSettings() {
        if (window.storageManager) {
            const settings = window.storageManager.getSettings();
            this.sfxVolume = settings.sfxVolume !== undefined ? settings.sfxVolume : 0.8;
            this.bgmVolume = settings.bgmVolume !== undefined ? settings.bgmVolume : 0.5;
            this.isMuted = !!settings.muted;
        }
    }

    initCtx() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();

            this.masterGain = this.ctx.createGain();
            this.sfxGain = this.ctx.createGain();
            this.bgmGain = this.ctx.createGain();

            this.sfxGain.connect(this.masterGain);
            this.bgmGain.connect(this.masterGain);
            this.masterGain.connect(this.ctx.destination);

            this.updateVolumes();
        }

        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    updateVolumes() {
        if (!this.masterGain) return;
        this.masterGain.gain.value = this.isMuted ? 0 : 1;
        this.sfxGain.gain.value = this.sfxVolume;
        this.bgmGain.gain.value = this.bgmVolume;
    }

    setMuted(muted) {
        this.isMuted = muted;
        this.updateVolumes();
        this.saveSettings();
    }

    setSfxVolume(vol) {
        this.sfxVolume = vol;
        this.updateVolumes();
        this.saveSettings();
    }

    setBgmVolume(vol) {
        this.bgmVolume = vol;
        this.updateVolumes();
        this.saveSettings();
    }

    saveSettings() {
        if (window.storageManager) {
            const settings = window.storageManager.getSettings();
            settings.sfxVolume = this.sfxVolume;
            settings.bgmVolume = this.bgmVolume;
            settings.muted = this.isMuted;
            window.storageManager.saveSettings(settings);
        }
    }

    // --- Sound Effects Synthesis --- //

    playPlayerShoot() {
        this.initCtx();
        if (this.isMuted || !this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now);
        osc.stop(now + 0.08);
    }

    playEnemyShoot() {
        this.initCtx();
        if (this.isMuted || !this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(450, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.12);

        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now);
        osc.stop(now + 0.12);
    }

    playExplosion(isLarge = false) {
        this.initCtx();
        if (this.isMuted || !this.ctx) return;

        const duration = isLarge ? 0.6 : 0.35;
        const now = this.ctx.currentTime;

        // White noise buffer for explosion crackle
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isLarge ? 800 : 1200, now);
        filter.frequency.exponentialRampToValueAtTime(30, now + duration);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(isLarge ? 0.6 : 0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        // Sub-bass thud
        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(isLarge ? 180 : 120, now);
        subOsc.frequency.exponentialRampToValueAtTime(20, now + duration);
        subGain.gain.setValueAtTime(0.5, now);
        subGain.gain.exponentialRampToValueAtTime(0.01, now + duration);

        subOsc.connect(subGain);
        subGain.connect(this.sfxGain);

        noise.start(now);
        subOsc.start(now);
        noise.stop(now + duration);
        subOsc.stop(now + duration);
    }

    playHit() {
        this.initCtx();
        if (this.isMuted || !this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.05);

        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now);
        osc.stop(now + 0.05);
    }

    playPowerup() {
        this.initCtx();
        if (this.isMuted || !this.ctx) return;

        const now = this.ctx.currentTime;
        const freqs = [330, 440, 554, 659, 880];
        freqs.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const start = now + idx * 0.04;

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.2, start);
            gain.gain.exponentialRampToValueAtTime(0.01, start + 0.1);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(start);
            osc.stop(start + 0.1);
        });
    }

    playCoin() {
        this.initCtx();
        if (this.isMuted || !this.ctx) return;

        const now = this.ctx.currentTime;
        [987.77, 1318.51].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const start = now + idx * 0.06;

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.25, start);
            gain.gain.exponentialRampToValueAtTime(0.01, start + 0.12);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(start);
            osc.stop(start + 0.12);
        });
    }

    playGameOver() {
        this.stopBgm();
        this.initCtx();
        if (this.isMuted || !this.ctx) return;

        const now = this.ctx.currentTime;
        const notes = [440, 415, 392, 349];
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const start = now + idx * 0.25;

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.3, start);
            gain.gain.exponentialRampToValueAtTime(0.01, start + 0.28);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(start);
            osc.stop(start + 0.28);
        });
    }

    playVictory() {
        this.initCtx();
        if (this.isMuted || !this.ctx) return;

        const now = this.ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const start = now + idx * 0.12;

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.3, start);
            gain.gain.exponentialRampToValueAtTime(0.01, start + 0.3);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(start);
            osc.stop(start + 0.3);
        });
    }

    // --- Dynamic Jet Engine Loop --- //
    startEngineSound() {
        this.initCtx();
        if (this.engineOsc || !this.ctx) return;

        try {
            const bufferSize = this.ctx.sampleRate * 2;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            this.engineOsc = this.ctx.createBufferSource();
            this.engineOsc.buffer = buffer;
            this.engineOsc.loop = true;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(140, this.ctx.currentTime);

            this.engineGain = this.ctx.createGain();
            this.engineGain.gain.setValueAtTime(0.12, this.ctx.currentTime);

            this.engineOsc.connect(filter);
            filter.connect(this.engineGain);
            this.engineGain.connect(this.sfxGain);

            this.engineOsc.start();
        } catch (e) {
            console.warn('Engine sound error:', e);
        }
    }

    stopEngineSound() {
        if (this.engineOsc) {
            try {
                this.engineOsc.stop();
                this.engineOsc.disconnect();
            } catch (e) {}
            this.engineOsc = null;
            this.engineGain = null;
        }
    }

    // --- Background Arcade Synth Music --- //
    startBgm() {
        this.initCtx();
        if (this.isPlayingBgm || !this.ctx) return;
        this.isPlayingBgm = true;

        const bassScale = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
        let step = 0;

        this.bgmInterval = setInterval(() => {
            if (!this.isPlayingBgm || this.isMuted || !this.ctx) return;

            const now = this.ctx.currentTime;

            // Synth Bass
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(bassScale[step % bassScale.length], now);

            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);

            osc.connect(gain);
            gain.connect(this.bgmGain);

            osc.start(now);
            osc.stop(now + 0.18);

            // Arpeggio synth lead every 2 steps
            if (step % 2 === 0) {
                const leadOsc = this.ctx.createOscillator();
                const leadGain = this.ctx.createGain();
                leadOsc.type = 'square';
                const notes = [220, 261.63, 329.63, 392.00, 440];
                const note = notes[(step / 2) % notes.length];
                leadOsc.frequency.setValueAtTime(note, now);

                leadGain.gain.setValueAtTime(0.06, now);
                leadGain.gain.exponentialRampToValueAtTime(0.005, now + 0.15);

                leadOsc.connect(leadGain);
                leadGain.connect(this.bgmGain);

                leadOsc.start(now);
                leadOsc.stop(now + 0.15);
            }

            step++;
        }, 220);
    }

    stopBgm() {
        this.isPlayingBgm = false;
        if (this.bgmInterval) {
            clearInterval(this.bgmInterval);
            this.bgmInterval = null;
        }
    }
}

// Global instance export
window.soundEngine = new SoundEngine();
