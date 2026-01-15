export class AudioSystem {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.3; // Default volume
        this.masterGain.connect(this.ctx.destination);
    }

    playTone(frequency, type = 'sine', duration = 0.1) {
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playShootSound(type) {
        // Different sounds for different towers
        switch(type) {
            case 'blaster':
                // Pew
                this.playTone(800, 'triangle', 0.1);
                setTimeout(() => this.playTone(600, 'triangle', 0.1), 50);
                break;
            case 'cannon':
                // Boom
                this.playTone(100, 'square', 0.3);
                this.playTone(50, 'sawtooth', 0.4);
                break;
            case 'sniper':
                // Zap
                this.playTone(1200, 'sawtooth', 0.05);
                break;
            default:
                this.playTone(440, 'sine', 0.1);
        }
    }

    playEnemyHit() {
        this.playTone(200, 'sawtooth', 0.05);
    }

    playUpgrade() {
        this.playTone(600, 'sine', 0.2);
        setTimeout(() => this.playTone(800, 'sine', 0.2), 100);
        setTimeout(() => this.playTone(1000, 'sine', 0.4), 200);
    }
}
