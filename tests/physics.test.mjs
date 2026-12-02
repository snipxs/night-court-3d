import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBall, HOOP, launch, shotPreview, STEP, stepBall } from '../physics.js';

function playShot(aim, power, framesPerSecond) {
    const ball = createBall();
    launch(ball, aim, power);
    const events = [];
    let accumulator = 0;

    for (let frame = 0; frame < framesPerSecond * 4; frame++) {
        accumulator += 1 / framesPerSecond;
        while (accumulator >= STEP) {
            accumulator -= STEP;
            const event = stepBall(ball, STEP);
            if (event) events.push(event);
            if (event === 'reset') return events;
        }
    }
    assert.fail('The ball should return within three seconds');
}

test('a clean shot scores once and resets at different display refresh rates', () => {
    for (const fps of [30, 60, 120, 144]) {
        assert.deepEqual(playShot(0, .259, fps), ['swish', 'reset']);
    }
});

test('the guide predicts both swishes and bank shots', () => {
    for (const power of [.1, .25, .259, .27, .38]) {
        const actual = playShot(0, power, 60).some((event) => event !== 'reset');
        assert.equal(shotPreview(0, power).makesBasket, actual);
    }
    assert.deepEqual(playShot(0, .27, 60), ['basket', 'reset']);
});

test('crossing the rim upwards or outside the opening does not score', () => {
    const ball = createBall();
    ball.position = [HOOP.x, HOOP.y - .06, HOOP.z];
    ball.velocity = [0, 12, 0];
    assert.equal(stepBall(ball, STEP), null);
    assert.ok(ball.position[1] > HOOP.y);

    ball.position = [HOOP.x + HOOP.radius + 1, HOOP.y + .06, HOOP.z];
    ball.velocity = [0, -12, 0];
    assert.equal(stepBall(ball, STEP), null);
    assert.ok(ball.position[1] < HOOP.y);
});
