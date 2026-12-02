export const STEP = 1 / 120;
export const BALL_RADIUS = .76;
export const HOOP = { x: 0, y: 9, z: -28.5, radius: 1.59, tube: .09 };
export const BOARD = { x: 0, y: 11.1, z: -30.45, width: 8, height: 5.25, depth: .32 };
export const POST = { x: 0, z: -31.25, height: 10, radius: .36 };
const RELEASE_POINT = [0, 3.45, -2];
const GRAVITY = 35;
const FORWARD_SPEED = 24;
const ATTEMPT_LIMIT = 3;

export function createBall() {
    return {
        position: [...RELEASE_POINT],
        velocity: [0, 0, 0],
        rotation: [0, 0],
        airborne: false,
        elapsed: 0,
        scored: false,
        hitRimOrBoard: false,
        scoredAt: 0
    };
}

export function shotVelocity(aim, power) {
    return [aim * 34, power * 95, -FORWARD_SPEED];
}

export function launch(ball, aim, power) {
    ball.velocity = shotVelocity(aim, power);
    ball.airborne = true;
}

function hoopCrossing(previous, position) {
    if (previous[1] <= HOOP.y || position[1] > HOOP.y) return false;

    const t = (previous[1] - HOOP.y) / (previous[1] - position[1]);
    const x = previous[0] + (position[0] - previous[0]) * t;
    const z = previous[2] + (position[2] - previous[2]) * t;
    return Math.hypot(x - HOOP.x, z - HOOP.z) <= HOOP.radius - HOOP.tube - BALL_RADIUS;
}

function bounceOffBoard(ball, previous) {
    const [x, y, z] = ball.position;
    const front = BOARD.z + BOARD.depth / 2 + BALL_RADIUS;
    if (previous[2] < front || z > front || ball.velocity[2] >= 0) return;
    if (Math.abs(x - BOARD.x) > BOARD.width / 2 + BALL_RADIUS) return;
    if (Math.abs(y - BOARD.y) > BOARD.height / 2 + BALL_RADIUS) return;

    ball.position[2] = front;
    ball.velocity[2] *= -.62;
    ball.hitRimOrBoard = true;
}

function bounceOffRim(ball) {
    const [x, y, z] = ball.position;
    const offsetX = x - HOOP.x;
    const offsetZ = z - HOOP.z;
    const radialDistance = Math.hypot(offsetX, offsetZ);
    if (radialDistance < 1e-6) return;

    // Find the closest point on the torus centreline to the ball.
    const nx = offsetX * (1 - HOOP.radius / radialDistance);
    const ny = y - HOOP.y;
    const nz = offsetZ * (1 - HOOP.radius / radialDistance);
    const distance = Math.hypot(nx, ny, nz);
    const clearance = BALL_RADIUS + HOOP.tube;
    if (distance >= clearance) return;

    const normal = distance > 1e-6 ? [nx / distance, ny / distance, nz / distance] : [0, 1, 0];
    const approach = ball.velocity.reduce((sum, speed, axis) => sum + speed * normal[axis], 0);
    for (let axis = 0; axis < 3; axis++) {
        ball.position[axis] += (clearance - distance) * normal[axis];
        if (approach < 0) ball.velocity[axis] -= 1.55 * approach * normal[axis];
    }
    ball.hitRimOrBoard = true;
}

function bounceOffPost(ball, previous) {
    const [x, y, z] = ball.position;
    if (y > POST.height + BALL_RADIUS) return;

    const offsetX = x - POST.x;
    const offsetZ = z - POST.z;
    const distance = Math.hypot(offsetX, offsetZ);
    const clearance = POST.radius + BALL_RADIUS;
    if (distance >= clearance) return;

    const previousAngle = Math.atan2(previous[2] - POST.z, previous[0] - POST.x);
    const nx = distance > 1e-6 ? offsetX / distance : Math.cos(previousAngle);
    const nz = distance > 1e-6 ? offsetZ / distance : Math.sin(previousAngle);
    ball.position[0] = POST.x + clearance * nx;
    ball.position[2] = POST.z + clearance * nz;
    const approach = ball.velocity[0] * nx + ball.velocity[2] * nz;
    if (approach >= 0) return;
    ball.velocity[0] -= 1.54 * approach * nx;
    ball.velocity[2] -= 1.54 * approach * nz;
}

export function stepBall(ball, dt) {
    const previous = [...ball.position];
    const [vx, vy, vz] = ball.velocity;
    ball.elapsed += dt;
    ball.position[0] += vx * dt;
    ball.position[1] += vy * dt - GRAVITY * dt * dt / 2;
    ball.position[2] += vz * dt;
    ball.velocity[1] -= GRAVITY * dt;
    ball.rotation[0] += vz * dt * .64;
    ball.rotation[1] -= vx * dt * .73;

    if (!ball.scored) {
        bounceOffBoard(ball, previous);
        bounceOffRim(ball);
        bounceOffPost(ball, previous);
        if (ball.velocity[1] < 0 && hoopCrossing(previous, ball.position)) {
            ball.scored = true;
            ball.scoredAt = ball.elapsed;
            return ball.hitRimOrBoard ? 'basket' : 'swish';
        }
    }

    if (ball.position[1] <= BALL_RADIUS) {
        if (ball.scored || ball.velocity[1] >= -4) return 'reset';
        ball.position[1] = BALL_RADIUS;
        ball.velocity[1] *= -.34;
        ball.velocity[0] *= .7;
        ball.velocity[2] *= .7;
    }

    const [x, , z] = ball.position;
    if (ball.scored && ball.elapsed - ball.scoredAt >= .43) return 'reset';
    if (ball.elapsed >= ATTEMPT_LIMIT || Math.abs(x) > 17 || z < -42 || z > 2) return 'reset';
    return null;
}

// Use the same launch and physics step as the live shot, including banks.
export function shotPreview(aim, power) {
    const ball = createBall();
    launch(ball, aim, power);
    const points = [];
    const steps = Math.ceil(ATTEMPT_LIMIT / STEP);
    for (let i = 1; i <= steps; i++) {
        const event = stepBall(ball, STEP);
        if (i % 6 === 0 || event) points.push([...ball.position]);
        if (event === 'swish' || event === 'basket') return { points, makesBasket: true };
        if (event === 'reset') break;
    }
    return { points, makesBasket: false };
}
