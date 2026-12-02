export function createAudio() {
    let context;
    let noise;

    function unlock() {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        try {
            context ??= new Audio();
            if (context.state === 'suspended') context.resume().catch(() => {});
        } catch {
            // The player can continue if the browser denies audio.
        }
    }

    function tone(frequency, endFrequency, length, volume, type = 'sine') {
        const now = context.currentTime;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, now);
        oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + length);
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(.001, now + length);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start();
        oscillator.stop(now + length);
    }

    function play(event) {
        if (context?.state !== 'running') return;
        if (event === 'buzzer') {
            tone(157, 88, .34, .075, 'triangle');
            return;
        }

        const now = context.currentTime;
        if (!noise) {
            noise = context.createBuffer(1, Math.floor(context.sampleRate * .22), context.sampleRate);
            const samples = noise.getChannelData(0);
            for (let n = 0; n < samples.length; n++) samples[n] = Math.random() * 2 - 1;
        }
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();
        source.buffer = noise;
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2450, now);
        filter.frequency.exponentialRampToValueAtTime(580, now + .21);
        gain.gain.setValueAtTime(.001, now);
        gain.gain.linearRampToValueAtTime(.19, now + .025);
        gain.gain.exponentialRampToValueAtTime(.001, now + .22);
        source.connect(filter).connect(gain).connect(context.destination);
        source.start();
        tone(320, 620, .14, .055);
    }

    return { unlock, play };
}
