function makeTexture(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'), width, height);
    return canvas;
}

function randomGenerator(seed) {
    return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

function paintCourt(ctx, width, height) {
    const random = randomGenerator(13);
    ctx.fillStyle = '#624452';
    ctx.fillRect(0, 0, width, height);
    for (let x = 0; x < width; x += 28) {
        for (let y = (x / 28 % 3) * -61; y < height; y += 183) {
            const shade = 70 + Math.floor(random() * 27);
            ctx.fillStyle = `rgb(${shade + 48}, ${shade + 13}, ${shade - 9})`;
            ctx.fillRect(x + 1, y + 1, 27, 182);
        }
    }
    for (let i = 0; i < 3100; i++) {
        ctx.fillStyle = random() > .5 ? '#ffe0bd16' : '#12061b24';
        ctx.fillRect(random() * width, random() * height, 1 + random() * 2, 5 + random() * 29);
    }

    ctx.fillStyle = '#292b2880';
    ctx.fillRect(378, 158, 268, 303);
    ctx.strokeStyle = '#e8c7e4';
    ctx.lineWidth = 5;
    ctx.strokeRect(80, 158, 864, 804);
    ctx.strokeRect(378, 158, 268, 303);
    ctx.beginPath();
    ctx.ellipse(512, 461, 134, 93, 0, 0, Math.PI);
    ctx.stroke();
    ctx.setLineDash([14, 11]);
    ctx.beginPath();
    ctx.ellipse(512, 461, 134, 93, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 6;
    ctx.strokeStyle = '#efadab';
    ctx.beginPath();
    ctx.moveTo(187, 158);
    ctx.lineTo(187, 323);
    ctx.ellipse(512, 323, 325, 316, 0, Math.PI, 0, true);
    ctx.lineTo(837, 158);
    ctx.stroke();
    ctx.strokeStyle = '#bb9bcb';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(80, 900);
    ctx.lineTo(944, 900);
    ctx.ellipse(512, 900, 103, 68, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function paintBall(ctx, width, height) {
    ctx.fillStyle = '#ef8743';
    ctx.fillRect(0, 0, width, height);
    const random = randomGenerator(81);
    for (let i = 0; i < 8700; i++) {
        ctx.fillStyle = random() > .5 ? '#53243430' : '#ffde814a';
        ctx.fillRect(random() * width, random() * height, 2, 2);
    }

    ctx.strokeStyle = '#47202b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    for (const meridian of [0, width / 2, width]) {
        ctx.moveTo(meridian, 0);
        ctx.lineTo(meridian, height);
    }
    ctx.stroke();
    for (const direction of [-1, 1]) {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 4) {
            const y = height / 2 + direction * 75 * Math.sin(x / width * Math.PI * 2);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
}

function paintBoard(ctx, width, height) {
    const glass = ctx.createLinearGradient(0, 0, width, height);
    glass.addColorStop(0, '#d3c5e7');
    glass.addColorStop(.5, '#a89abf');
    glass.addColorStop(1, '#6c5a8c');
    ctx.fillStyle = glass;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#43345f';
    ctx.lineWidth = 19;
    ctx.strokeRect(8, 8, width - 16, height - 16);
    ctx.strokeStyle = '#fff0f3';
    ctx.lineWidth = 5;
    ctx.strokeRect(22, 22, width - 44, height - 44);
    ctx.strokeRect(179, 123, 154, 92);
}

function paintArena(ctx, width, height) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#100e23');
    sky.addColorStop(.52, '#231c3c');
    sky.addColorStop(.85, '#15132a');
    sky.addColorStop(1, '#111123');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    for (const x of [240, 750, 1200, 1650]) {
        const glow = ctx.createRadialGradient(x, 430, 6, x, 430, 315);
        glow.addColorStop(0, '#8060bd60');
        glow.addColorStop(1, '#6743b000');
        ctx.fillStyle = glow;
        ctx.fillRect(x - 315, 115, 630, 630);
    }

    ctx.fillStyle = '#131026';
    ctx.fillRect(0, 270, width, 14);
    ctx.fillRect(0, 345, width, 7);
    for (let x = 50; x < width; x += 196) ctx.fillRect(x, 260, 8, 490);
    ctx.strokeStyle = '#393054';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = -142; x < width; x += 196) {
        ctx.moveTo(x, 349);
        ctx.lineTo(x + 196, 275);
    }
    ctx.stroke();

    const random = randomGenerator(38);
    for (let row = 0; row < 8; row++) {
        const y = 512 + row * 28;
        ctx.fillStyle = row % 2 ? '#221b38' : '#1a182f';
        ctx.fillRect(0, y, width, 24);
        for (let x = 5; x < width; x += 19) {
            if (Math.floor(x / 196) % 4 === 1 && x % 196 < 23) continue;
            ctx.fillStyle = random() < .08 ? '#715a8d' : '#332b4d';
            ctx.fillRect(x + random() * 4, y + 5, 11, 6);
        }
    }
    ctx.fillStyle = '#0e1021';
    ctx.fillRect(0, 741, width, 27);
    ctx.fillStyle = '#67528f';
    ctx.fillRect(0, 744, width, 2);

    for (const x of [355, 640, 1408, 1693]) {
        const flare = ctx.createRadialGradient(x, 462, 2, x, 462, 105);
        flare.addColorStop(0, '#ffdda0ce');
        flare.addColorStop(.27, '#e2aefa58');
        flare.addColorStop(1, '#a883ec00');
        ctx.fillStyle = flare;
        ctx.fillRect(x - 105, 357, 210, 210);
        ctx.fillStyle = '#c191b9';
        ctx.fillRect(x - 24, 457, 48, 11);
        ctx.fillStyle = '#fff3d9';
        for (let i = -20; i < 24; i += 11) ctx.fillRect(x + i, 459, 8, 6);
    }

    for (const x of [315, 700, 1348, 1733]) {
        ctx.fillStyle = '#7153ad';
        ctx.fillRect(x - 44, 685, 88, 2);
        ctx.fillStyle = '#332557';
        ctx.fillRect(x - 44, 688, 88, 20);
    }
}

export function makeTextures() {
    return {
        court: makeTexture(1024, 1024, paintCourt),
        ball: makeTexture(512, 256, paintBall),
        board: makeTexture(512, 256, paintBoard),
        arena: makeTexture(2048, 768, paintArena),
        white: makeTexture(1, 1, (ctx) => {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 1, 1);
        }),
        shadow: makeTexture(64, 64, (ctx) => {
            const fade = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
            fade.addColorStop(0, '#070511ad');
            fade.addColorStop(1, '#07051100');
            ctx.fillStyle = fade;
            ctx.fillRect(0, 0, 64, 64);
        })
    };
}
