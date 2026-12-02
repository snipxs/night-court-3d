// --- UTILITY VECTOR MATH ---

function normalize(v) {
    let length = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    if (length > 0.00001) {
        return [v[0] / length, v[1] / length, v[2] / length];
    } else {
        return [0, 0, 0];
    }
}

function crossProduct(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
}

function subtractVectors(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

// --- CORE MATRIX MATH ---

// 1. Perspective Projection
// Creates the illusion of depth (things get smaller as they get further away)
export function createPerspectiveMatrix(fovRadians, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRadians / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, (2 * far * near) * nf, 0
    ]);
}

// 2. View Matrix (The Camera)
// Often called "LookAt". It calculates how the world should move based on where the camera is looking.
export function createViewMatrix(eye, center, up) {
    let zAxis = normalize(subtractVectors(eye, center));
    let xAxis = normalize(crossProduct(up, zAxis));
    let yAxis = crossProduct(zAxis, xAxis);

    return new Float32Array([
        xAxis[0], yAxis[0], zAxis[0], 0,
        xAxis[1], yAxis[1], zAxis[1], 0,
        xAxis[2], yAxis[2], zAxis[2], 0,
        -(xAxis[0] * eye[0] + xAxis[1] * eye[1] + xAxis[2] * eye[2]),
        -(yAxis[0] * eye[0] + yAxis[1] * eye[1] + yAxis[2] * eye[2]),
        -(zAxis[0] * eye[0] + zAxis[1] * eye[1] + zAxis[2] * eye[2]),
        1
    ]);
}

// 3. Matrix Multiplication
// Combines transformations (e.g., Projection * View * Model)
export function multiplyMatrices(a, b) {
    let out = new Float32Array(16);
    for (let i = 0; i < 4; i++) { // Column of B
        for (let j = 0; j < 4; j++) { // Row of A
            // Corrected dot product for column-major matrices
            out[i * 4 + j] = 
                a[0 * 4 + j] * b[i * 4 + 0] +
                a[1 * 4 + j] * b[i * 4 + 1] +
                a[2 * 4 + j] * b[i * 4 + 2] +
                a[3 * 4 + j] * b[i * 4 + 3];
        }
    }
    return out;
}

function rotX(theta) {
    let s = Math.sin(theta);
    let c = Math.cos(theta);
    return new Float32Array([
        1,  0, 0, 0,
        0,  c, s, 0,
        0, -s, c, 0,
        0,  0, 0, 1
    ]);
}

function rotY(theta) {
    let s = Math.sin(theta);
    let c = Math.cos(theta);
    return new Float32Array([
        c, 0, -s, 0,
        0, 1,  0, 0,
        s, 0,  c, 0,
        0, 0,  0, 1
    ]);
}

function rotZ(theta) {
    let s = Math.sin(theta);
    let c = Math.cos(theta);
    return new Float32Array([
        c, -s, 0, 0,
        s,  c, 0, 0,
        0,  0, 1, 0,
        0,  0, 0, 1
    ]);
}

function scale(sx, sy, sz) {
    return new Float32Array([
        sx,  0,  0, 0,
         0, sy,  0, 0,
         0,  0, sz, 0,
         0,  0,  0, 1
    ]);
}

function translation(tx, ty, tz) {
    return new Float32Array([
         1,  0,  0, 0,
         0,  1,  0, 0,
         0,  0,  1, 0,
        tx, ty, tz, 1
    ]);
}
export function translateMatrix(translationVector) {
    return translation(translationVector[0], translationVector[1], translationVector[2]);
}

export function rotateMatrix(angleRadians, axis) {
    if (axis[0] === 1 && axis[1] === 0 && axis[2] === 0) {
        return rotX(angleRadians);
    }
    if (axis[0] === 0 && axis[1] === 1 && axis[2] === 0) {
        return rotY(angleRadians);
    }
    if (axis[0] === 0 && axis[1] === 0 && axis[2] === 1) {
        return rotZ(angleRadians);
    }
    // Fallback: rotate around X if axis is not one of the principal axes.
    return rotX(angleRadians);
}

export function scaleMatrix(scaleVector) {
    return scale(scaleVector[0], scaleVector[1], scaleVector[2]);
}