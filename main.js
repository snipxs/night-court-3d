import { makeTextures } from './assets.js';
import { createAudio } from './audio.js';
import { createRenderer } from './engine.js';
import { createBall, launch, shotPreview, stepBall, STEP } from './physics.js';

const ROUND_SECONDS = 60;
const HIGH_SCORE_KEY = 'hoopsHighScore';
const SOUND_KEY = 'nightCourtSound';
const MIN_DRAG = .035;
const MAX_POWER = .49;
const DEFAULT_POWER = .259;

const byId = (id) => document.getElementById(id);
const canvas = byId('scene');
const guide = byId('guide');
const guideContext = guide.getContext('2d');
const court = byId('court');
const ui = {
    score: byId('score'), timer: byId('timer'), best: byId('best'),
    feedback: byId('feedback'), overlay: byId('overlay'), tag: byId('round-tag'),
    title: byId('round-title'), copy: byId('round-copy'), start: byId('start'),
    results: byId('results'), finalScore: byId('final-score'), finalBest: byId('final-best'),
    sound: byId('sound'), announcer: byId('announcer')
};

function readPreference(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function writePreference(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Keep preferences in memory when browser storage is unavailable.
    }
}

const storedBest = Number(readPreference(HIGH_SCORE_KEY));
const audio = createAudio();
let soundOn = readPreference(SOUND_KEY) !== 'off';
let best = Number.isSafeInteger(storedBest) && storedBest > 0 ? storedBest : 0;
let bestAtRoundStart = best;
let score = 0;
let phase = 'loading';
let remaining = ROUND_SECONDS;
let accumulator = 0;
let lastFrame = null;
let lastTimer = -1;
let feedbackUntil = 0;
let ball = createBall();
let drag = null;
let keyboardShot = null;
let renderer;
let width = 0;
let height = 0;

const displayScore = (value) => String(value).padStart(2, '0');
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function updateScore() {
    ui.score.textContent = displayScore(score);
    ui.best.textContent = displayScore(best);
}

function updateTimer() {
    const seconds = Math.ceil(remaining);
    if (seconds === lastTimer) return;
    lastTimer = seconds;
    ui.timer.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    ui.timer.classList.toggle('urgent', seconds <= 10);
}

function updateSoundButton() {
    ui.sound.textContent = soundOn ? 'Sound on' : 'Sound off';
    ui.sound.setAttribute('aria-pressed', String(soundOn));
}

function clearFeedback() {
    ui.feedback.hidden = true;
    feedbackUntil = 0;
}

function startRound() {
    if (soundOn) audio.unlock();
    phase = 'playing';
    score = 0;
    bestAtRoundStart = best;
    remaining = ROUND_SECONDS;
    accumulator = 0;
    lastFrame = null;
    ball = createBall();
    keyboardShot = null;
    clearFeedback();
    updateScore();
    updateTimer();
    ui.announcer.textContent = 'Round started. You have 60 seconds.';
    ui.overlay.hidden = true;
    canvas.focus({ preventScroll: true });
}

function finishRound() {
    phase = 'finished';
    cancelDrag();
    keyboardShot = null;
    clearFeedback();
    if (soundOn) audio.play('buzzer');

    ui.tag.textContent = score > bestAtRoundStart ? 'New personal best' : 'Round complete';
    ui.title.textContent = 'Time’s up';
    ui.copy.textContent = 'Take another run at your personal best.';
    ui.finalScore.textContent = displayScore(score);
    ui.finalBest.textContent = displayScore(best);
    ui.results.hidden = false;
    ui.start.textContent = 'Play again';
    ui.overlay.hidden = false;
    ui.announcer.textContent = `Time is up. Final score ${score}. Personal best ${best}.`;
    ui.start.focus({ preventScroll: true });
    drawGuide(null);
}

function advanceRound(seconds) {
    remaining = Math.max(0, remaining - seconds);
    updateTimer();

    // Limit catch-up after a stall while keeping the countdown in real time.
    accumulator += Math.min(seconds, .2);
    while (accumulator >= STEP) {
        accumulator -= STEP;
        if (!ball.airborne) continue;

        const event = stepBall(ball, STEP);
        if (event === 'reset') ball = createBall();
        if (event !== 'swish' && event !== 'basket') continue;
        score += 2;
        if (score > best) {
            best = score;
            writePreference(HIGH_SCORE_KEY, best);
        }
        updateScore();
        ui.announcer.textContent = `Basket. Score ${score}.`;
        ui.feedback.textContent = event === 'swish' ? 'Swish · +2' : 'Basket · +2';
        ui.feedback.hidden = false;
        feedbackUntil = performance.now() + 850;
        if (soundOn) audio.play(event);
    }
}

function gameLoop(timestamp) {
    if (phase === 'playing' && !document.hidden) {
        const seconds = lastFrame === null ? 0 : Math.max(0, (timestamp - lastFrame) / 1000);
        lastFrame = timestamp;
        advanceRound(Math.min(seconds, remaining));
        renderer.render(ball);
        if (feedbackUntil && timestamp >= feedbackUntil) clearFeedback();
        if (remaining <= 0) finishRound();
    }
    requestAnimationFrame(gameLoop);
}

function shotFromPointer(x, y) {
    return {
        aim: clamp((x - drag.x) / height, -.38, .38),
        power: clamp((drag.y - y) / height, 0, MAX_POWER)
    };
}

function takeShot(shot) {
    keyboardShot = null;
    drawGuide(null);
    if (shot.power < MIN_DRAG) return;
    launch(ball, shot.aim, shot.power);
}

function cancelDrag() {
    if (!drag) return;
    const id = drag.id;
    drag = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    drawGuide(null);
}

function drawGuide(shot) {
    if (!guideContext) return;
    guideContext.clearRect(0, 0, width, height);
    if (!shot || shot.power < MIN_DRAG) return;

    const { points, makesBasket } = shotPreview(shot.aim, shot.power);
    const color = makesBasket ? '255, 202, 147' : '232, 214, 252';
    points.forEach((position, index) => {
        const point = renderer.project(position, width, height);
        if (!point) return;
        const opacity = 1 - index / Math.max(points.length, 1) * .52;
        guideContext.beginPath();
        guideContext.arc(point[0], point[1], Math.max(2, 5.5 - index * .19), 0, Math.PI * 2);
        guideContext.fillStyle = `rgba(${color}, ${opacity})`;
        guideContext.fill();
    });

    if (makesBasket) {
        const end = renderer.project(points.at(-1), width, height);
        if (!end) return;
        guideContext.beginPath();
        guideContext.arc(end[0], end[1], 8, 0, Math.PI * 2);
        guideContext.strokeStyle = '#ffcb96';
        guideContext.lineWidth = 1.5;
        guideContext.stroke();
    }
}

function resize() {
    if (!renderer) return;
    const rect = court.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    if (width < 1 || height < 1) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = guide.width = Math.round(width * pixelRatio);
    canvas.height = guide.height = Math.round(height * pixelRatio);
    guideContext?.setTransform(guide.width / width, 0, 0, guide.height / height, 0, 0);
    renderer.resize(canvas.width, canvas.height);
    renderer.render(ball);
    cancelDrag();
    drawGuide(keyboardShot);
}

canvas.addEventListener('pointerdown', (event) => {
    if (phase !== 'playing' || ball.airborne || drag || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    keyboardShot = null;
    drawGuide(null);
    canvas.setPointerCapture(event.pointerId);
    if (soundOn) audio.unlock();
});

canvas.addEventListener('pointermove', (event) => {
    if (drag?.id === event.pointerId) drawGuide(shotFromPointer(event.clientX, event.clientY));
});

canvas.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;
    const shot = shotFromPointer(event.clientX, event.clientY);
    cancelDrag();
    if (phase === 'playing') takeShot(shot);
});

for (const type of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (event) => {
        if (drag?.id === event.pointerId) cancelDrag();
    });
}

document.addEventListener('keydown', (event) => {
    const adjust = {
        ArrowLeft: [-.007, 0], ArrowRight: [.007, 0],
        ArrowUp: [0, .004], ArrowDown: [0, -.004]
    }[event.key];
    const shoot = event.code === 'Space';
    if (phase !== 'playing' || event.target instanceof HTMLButtonElement || (!adjust && !shoot)) return;
    event.preventDefault();
    if (ball.airborne || drag) return;
    keyboardShot ??= { aim: 0, power: DEFAULT_POWER };
    if (shoot) {
        if (event.repeat) return;
        if (soundOn) audio.unlock();
        takeShot(keyboardShot);
        return;
    }
    keyboardShot.aim = clamp(keyboardShot.aim + adjust[0], -.38, .38);
    keyboardShot.power = clamp(keyboardShot.power + adjust[1], MIN_DRAG, MAX_POWER);
    drawGuide(keyboardShot);
});

ui.start.addEventListener('click', () => {
    if (phase === 'unavailable') window.location.reload();
    else if (phase === 'ready' || phase === 'finished') startRound();
});

ui.sound.addEventListener('click', () => {
    soundOn = !soundOn;
    if (soundOn) audio.unlock();
    writePreference(SOUND_KEY, soundOn ? 'on' : 'off');
    updateSoundButton();
});

document.addEventListener('visibilitychange', () => {
    lastFrame = null;
    if (document.hidden) cancelDrag();
});

function showUnavailable(message) {
    phase = 'unavailable';
    renderer = null;
    cancelDrag();
    drawGuide(null);
    clearFeedback();
    ui.tag.textContent = 'WebGL';
    ui.title.textContent = 'Court unavailable';
    ui.copy.textContent = message;
    ui.results.hidden = true;
    ui.start.disabled = false;
    ui.start.textContent = 'Reload game';
    ui.overlay.hidden = false;
}

canvas.addEventListener('webglcontextlost', () => showUnavailable('The browser lost its graphics connection. Reload to return to the court.'));

updateSoundButton();
updateScore();
updateTimer();
try {
    renderer = createRenderer(canvas, makeTextures());
    resize();
    new ResizeObserver(resize).observe(court);
    window.addEventListener('resize', resize);
    phase = 'ready';
    ui.start.textContent = 'Start round';
    ui.start.disabled = false;
    ui.sound.disabled = false;
    requestAnimationFrame(gameLoop);
} catch (error) {
    console.error(error);
    showUnavailable('The court could not start. Enable WebGL in your browser or try opening the game in another browser.');
}
