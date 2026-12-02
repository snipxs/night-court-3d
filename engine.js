import { vertexShaderSource, fragmentShaderSource } from './shaders.js';
import { createPerspectiveMatrix, createViewMatrix, multiplyMatrices, translateMatrix, rotateMatrix, scaleMatrix } from './math.js';
import { BALL_RADIUS, BOARD, HOOP, POST } from './physics.js';

const EYE = [0, 5.6, 5.8];
const SCENE_TARGET = [0, 6.75, -22];
const WHITE = [1, 1, 1];

export function createRenderer(canvas, images) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) throw new Error('WebGL is unavailable');

    const program = buildProgram(gl);
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(.054, .041, .10, 1);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const position = gl.getAttribLocation(program, 'a_Position');
    const normal = gl.getAttribLocation(program, 'a_Normal');
    const uv = gl.getAttribLocation(program, 'a_TexCoord');
    for (const attribute of [position, normal, uv]) gl.enableVertexAttribArray(attribute);

    const uniforms = {};
    for (const name of ['Model', 'ViewProjection', 'Texture', 'Eye', 'Tint', 'Lighting', 'Opacity']) {
        uniforms[name] = gl.getUniformLocation(program, 'u_' + name);
    }
    gl.uniform1i(uniforms.Texture, 0);
    gl.uniform3fv(uniforms.Eye, EYE);

    const meshes = {
        floor: makeQuad(gl, false),
        wall: makeQuad(gl, true),
        cube: makeCube(gl),
        ball: makeSurface(gl, 40, 24, (u, v) => {
            const phi = Math.PI * 2 * u;
            const theta = Math.PI * v;
            const n = [Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta)];
            return [...n, ...n, 1 - u, 1 - v];
        }),
        rim: makeSurface(gl, 48, 10, (u, v) => {
            const ring = Math.PI * 2 * u;
            const tube = Math.PI * 2 * v;
            const radius = HOOP.radius + HOOP.tube * Math.cos(tube);
            return [
                radius * Math.cos(ring), HOOP.tube * Math.sin(tube), radius * Math.sin(ring),
                Math.cos(tube) * Math.cos(ring), Math.sin(tube), Math.cos(tube) * Math.sin(ring), u, v
            ];
        }),
        net: makeNet(gl)
    };
    const textures = Object.fromEntries(Object.entries(images).map(([key, image]) => [key, makeTexture(gl, image)]));

    const court = transform([0, 0, -18], [30, 1, 46]);
    const apron = transform([0, -.035, -25], [124, 1, 108]);
    const arena = transform([0, 14, -52], [89, 29, 1]);
    const wallLeft = multiplyMatrices(translateMatrix([-44.5, 14, -7.5]), multiplyMatrices(rotateMatrix(Math.PI / 2, [0, 1, 0]), scaleMatrix([89, 29, 1])));
    const wallRight = multiplyMatrices(translateMatrix([44.5, 14, -7.5]), multiplyMatrices(rotateMatrix(-Math.PI / 2, [0, 1, 0]), scaleMatrix([89, 29, 1])));
    const post = transform([POST.x, POST.height / 2, POST.z], [.57, POST.height, POST.radius * 2]);
    const pad = transform([POST.x, 1.65, POST.z], [1.05, 3.3, 1]);
    const arm = transform([0, 10, -30.9], [.37, .44, 1.3]);
    const board = transform([BOARD.x, BOARD.y, BOARD.z], [BOARD.width, BOARD.height, BOARD.depth]);
    const rim = translateMatrix([HOOP.x, HOOP.y, HOOP.z]);
    const bracket = transform([HOOP.x, HOOP.y - .1, HOOP.z - 1.64], [.66, .27, .64]);
    const view = createViewMatrix(EYE, SCENE_TARGET, [0, 1, 0]);
    let viewProjection;

    function resize(width, height) {
        gl.viewport(0, 0, width, height);
        const projection = createPerspectiveMatrix(51 * Math.PI / 180, width / height, .1, 160);
        viewProjection = multiplyMatrices(projection, view);
        gl.uniformMatrix4fv(uniforms.ViewProjection, false, viewProjection);
    }

    function draw(mesh, texture, model, tint = WHITE, lighting = 1, opacity = 1) {
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vertices);
        gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 32, 0);
        gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 32, 12);
        gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 32, 24);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indices);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniformMatrix4fv(uniforms.Model, false, model);
        gl.uniform3fv(uniforms.Tint, tint);
        gl.uniform1f(uniforms.Lighting, lighting);
        gl.uniform1f(uniforms.Opacity, opacity);
        gl.drawElements(mesh.mode, mesh.count, gl.UNSIGNED_SHORT, 0);
    }

    function render(ball) {
        gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
        draw(meshes.wall, textures.arena, arena, WHITE, 0);
        draw(meshes.wall, textures.arena, wallLeft, [.67, .65, .79], 0);
        draw(meshes.wall, textures.arena, wallRight, [.67, .65, .79], 0);
        draw(meshes.floor, textures.white, apron, [.087, .069, .13], 0);
        draw(meshes.floor, textures.court, court, WHITE, .88);
        draw(meshes.cube, textures.white, post, [.29, .24, .37]);
        draw(meshes.cube, textures.white, pad, [.20, .13, .31]);
        draw(meshes.cube, textures.white, arm, [.35, .29, .42]);
        draw(meshes.cube, textures.board, board);
        draw(meshes.cube, textures.white, bracket, [.84, .28, .15]);
        draw(meshes.rim, textures.white, rim, [1, .42, .23]);
        draw(meshes.net, textures.white, rim, [.87, .79, .93], .26);

        const [x, y, z] = ball.position;
        const shadowScale = 2.3 + y * .075;
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        draw(meshes.floor, textures.shadow, transform([x, .022, z], [shadowScale, 1, shadowScale]), WHITE, 0, Math.max(.12, .75 - y * .046));
        gl.depthMask(true);
        gl.disable(gl.BLEND);

        let model = translateMatrix(ball.position);
        model = multiplyMatrices(model, rotateMatrix(ball.rotation[0] + .24, [1, 0, 0]));
        model = multiplyMatrices(model, rotateMatrix(ball.rotation[1] - .28, [0, 0, 1]));
        model = multiplyMatrices(model, scaleMatrix([BALL_RADIUS, BALL_RADIUS, BALL_RADIUS]));
        draw(meshes.ball, textures.ball, model);
    }

    function project([x, y, z], width, height) {
        const m = viewProjection;
        const w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w <= 0) return null;
        return [
            (.5 + .5 * (m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * width,
            (.5 - .5 * (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * height
        ];
    }

    return { resize, render, project };
}

function transform(translation, scale) {
    return multiplyMatrices(translateMatrix(translation), scaleMatrix(scale));
}

function makeMesh(gl, vertices, indices, mode = gl.TRIANGLES) {
    const vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    return { vertices: vertexBuffer, indices: indexBuffer, count: indices.length, mode };
}

function makeQuad(gl, vertical) {
    const vertices = [];
    for (const [x, y] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) {
        if (vertical) vertices.push(x, y, 0, 0, 0, 1, x + .5, y + .5);
        else vertices.push(x, 0, -y, 0, 1, 0, x + .5, y + .5);
    }
    return makeMesh(gl, vertices, [0, 1, 2, 2, 1, 3]);
}

function makeCube(gl) {
    const faces = [
        { axes: [0, 1, 2], sign: 1 },
        { axes: [0, 1, 2], sign: -1 },
        { axes: [0, 2, 1], sign: 1 },
        { axes: [0, 2, 1], sign: -1 },
        { axes: [2, 1, 0], sign: 1 },
        { axes: [2, 1, 0], sign: -1 }
    ];
    const vertices = [];
    const indices = [];
    for (const { axes: [u, v, depth], sign } of faces) {
        const first = vertices.length / 8;
        for (const [x, y] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) {
            const point = [0, 0, 0];
            const normal = [0, 0, 0];
            point[u] = x;
            point[v] = y;
            point[depth] = sign * .5;
            normal[depth] = sign;
            vertices.push(...point, ...normal, x + .5, y + .5);
        }
        indices.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
    }
    return makeMesh(gl, vertices, indices);
}

function makeSurface(gl, columns, rows, vertex) {
    const vertices = [];
    const indices = [];
    for (let row = 0; row <= rows; row++) {
        for (let column = 0; column <= columns; column++) {
            vertices.push(...vertex(column / columns, row / rows));
            if (row === rows || column === columns) continue;
            const first = row * (columns + 1) + column;
            const next = first + columns + 1;
            indices.push(first, next, first + 1, first + 1, next, next + 1);
        }
    }
    return makeMesh(gl, vertices, indices);
}

function makeNet(gl) {
    const strands = 16;
    const rings = 5;
    const vertices = [];
    const indices = [];
    for (let row = 0; row < rings; row++) {
        const t = row / (rings - 1);
        const radius = HOOP.radius * (1 - .47 * t);
        for (let column = 0; column < strands; column++) {
            const angle = (column + (row % 2) * .5) * Math.PI * 2 / strands;
            vertices.push(radius * Math.cos(angle), -.07 - 1.88 * t, radius * Math.sin(angle), Math.cos(angle), 0, Math.sin(angle), 0, 0);
            const current = row * strands + column;
            if (row < rings - 1) {
                const nextRow = (row + 1) * strands;
                const neighbor = (column + (row % 2 ? 1 : strands - 1)) % strands;
                indices.push(current, nextRow + column, current, nextRow + neighbor);
            } else {
                indices.push(current, row * strands + (column + 1) % strands);
            }
        }
    }
    return makeMesh(gl, vertices, indices, gl.LINES);
}

function makeTexture(gl, image) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const powerOfTwo = (value) => (value & (value - 1)) === 0;
    if (powerOfTwo(image.width) && powerOfTwo(image.height)) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    return texture;
}

function buildProgram(gl) {
    const program = gl.createProgram();
    const shaders = [
        [gl.VERTEX_SHADER, vertexShaderSource],
        [gl.FRAGMENT_SHADER, fragmentShaderSource]
    ].map(([type, source]) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            const reason = gl.getShaderInfoLog(shader);
            gl.deleteShader(shader);
            throw new Error(reason);
        }
        gl.attachShader(program, shader);
        return shader;
    });
    gl.linkProgram(program);
    for (const shader of shaders) gl.deleteShader(shader);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    return program;
}
