

const T = 240;
const PW = 240;
const CW = 240;


const PALETTE = [
    "#C1CB84", "#AFB78E", "#D69946", "#532A08", "#834320",
    "#A0370F", "#5C4D2E", "#6D6540", "#97A586", "#C1B458",
    "#4E1208", "#821F06", "#B54209", "#D8762F", "#DA9827",
    "#C29286", "#D77548", "#BF3A0C", "#824D46", "#975E14",
    "#204450", "#1e3a45", "#334c59", "#53637c", "#3a3f53",
    "#2a1f2d", "#502c38", "#5d3540", "#baa8b4", "#9e809a"
];


const parts = {
    corner: {
        label: "corner", w: T, h: T,
        hint: "corners, add something special!"
    },
    wall: {
        label: "wall", w: PW, h: T,
        hint: "one piece of the ornament's wall"
    },
    center: {
        label: "center", w: CW, h: T,
        hint: "make it big and pretty"
    }
};



let activePart = "corner";
let brushColor = PALETTE[3];
let brushWidth = 3;
let erasing = false;
let bgColor = null;
let drawing = false;
let strokeCtx = null;
let points = [];

const boxOC = document.getElementById("boxOC");
const partTabs = document.getElementById("partTabs");
const layerList = document.getElementById("layerList");
const hint = document.getElementById("hint");
const frame = document.getElementById("frame");



Object.keys(parts).forEach(function (key) {
    const p = parts[key];


    p.box = document.createElement("div");
    p.box.className = "partBox";
    p.box.style.width = p.w + "px";
    p.box.style.height = p.h + "px";
    p.box.style.display = "none";
    boxOC.appendChild(p.box);

    p.layers = [];
    p.active = 0;

    attachDrawing(p);
    addLayer(p);

    const btn = document.createElement("button");
    btn.textContent = p.label;
    btn.addEventListener("click", function () { setActivePart(key); });
    p.tab = btn;
    partTabs.appendChild(btn);
});

function addLayer(p) {
    const canvas = document.createElement("canvas");
    canvas.width = p.w;
    canvas.height = p.h;

    const ctx = canvas.getContext("2d");
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    p.box.appendChild(canvas);
    p.layers.push({ canvas: canvas, ctx: ctx, visible: true });
    p.active = p.layers.length - 1;
    renderLayerList();
}

function setActivePart(key) {
    activePart = key;
    Object.keys(parts).forEach(function (k) {
        parts[k].box.style.display = (k === key) ? "block" : "none";
        parts[k].tab.classList.toggle("active", k === key);
    });
    hint.textContent = parts[key].hint;
    renderLayerList();
}

function renderLayerList() {
    const p = parts[activePart];
    layerList.innerHTML = "";

    for (let i = p.layers.length - 1; i >= 0; i--) {
        const layer = p.layers[i];

        const row = document.createElement("div");
        row.className = "layerRow";

        const eye = document.createElement("input");
        eye.type = "checkbox";
        eye.checked = layer.visible;
        eye.title = "show layer";
        eye.addEventListener("change", function () {
            layer.visible = eye.checked;
            layer.canvas.style.display = layer.visible ? "block" : "none";
            scheduleAssemble();
        });

        const btn = document.createElement("button");
        btn.textContent = "layer " + (i + 1);
        btn.classList.toggle("active", i === p.active);
        btn.addEventListener("click", function () {
            p.active = i;
            renderLayerList();
        });

        row.appendChild(eye);
        row.appendChild(btn);
        layerList.appendChild(row);
    }
}



function attachDrawing(p) {
    const box = p.box;

    box.addEventListener("pointerdown", function (e) {
        const layer = p.layers[p.active];
        if (!layer.visible) return;


        box.setPointerCapture(e.pointerId);
        startStroke(layer.ctx, e.offsetX, e.offsetY);
    });
    box.addEventListener("pointermove", function (e) {
        if (drawing) addPoint(e.offsetX, e.offsetY);
    });
    box.addEventListener("pointerup", endStroke);
    box.addEventListener("pointercancel", endStroke);
}

function mid(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function startStroke(ctx, x, y) {
    drawing = true;
    strokeCtx = ctx;
    points = [{ x, y }];

    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushWidth;
    ctx.globalCompositeOperation = erasing ? "destination-out" : "source-over";

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y);
    ctx.stroke();
    scheduleAssemble();
}

function addPoint(x, y) {
    const ctx = strokeCtx;
    points.push({ x, y });
    const n = points.length;

    if (n === 2) {
        const m = mid(points[0], points[1]);
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
    } else if (n >= 3) {
        const p1 = points[n - 2];
        const a = mid(points[n - 3], p1);
        const b = mid(p1, points[n - 1]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(p1.x, p1.y, b.x, b.y);
        ctx.stroke();
    }
    scheduleAssemble();
}

function endStroke() {
    if (!drawing) return;
    drawing = false;
    const ctx = strokeCtx;
    const n = points.length;
    if (n >= 2) {
        const m = mid(points[n - 2], points[n - 1]);
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(points[n - 1].x, points[n - 1].y);
        ctx.stroke();
    }
    points = [];
    strokeCtx = null;
    scheduleAssemble();
}


function flatten(p) {
    const out = document.createElement("canvas");
    out.width = p.w;
    out.height = p.h;
    const c = out.getContext("2d");
    p.layers.forEach(function (layer) {
        if (layer.visible) c.drawImage(layer.canvas, 0, 0);
    });
    return out;
}


function makeTile(wallImg) {
    const tile = document.createElement("canvas");
    tile.width = PW * 2;
    tile.height = T;
    const c = tile.getContext("2d");

    c.drawImage(wallImg, 0, 0);

    c.save();
    c.translate(PW * 2, 0);
    c.scale(-1, 1);
    c.drawImage(wallImg, 0, 0);
    c.restore();

    return tile;
}


function buildWall(n, wallImg, centerImg) {
    const tile = makeTile(wallImg);
    const half = n * tile.width;
    const len = half * 2 + CW;

    const wall = document.createElement("canvas");
    wall.width = len;
    wall.height = T;
    const c = wall.getContext("2d");

    for (let i = 0; i < n; i++) {
        c.drawImage(tile, i * tile.width, 0);
    }

    c.save();
    c.translate(len, 0);
    c.scale(-1, 1);
    for (let i = 0; i < n; i++) {
        c.drawImage(tile, i * tile.width, 0);
    }
    c.restore();

    c.drawImage(centerImg, half, 0);
    return wall;
}

function assemble() {

    const corner = flatten(parts.corner);
    const wallImg = flatten(parts.wall);
    const centerImg = flatten(parts.center);

    const top = buildWall(Number(document.getElementById("nH").value), wallImg, centerImg);
    const side = buildWall(Number(document.getElementById("nV").value), wallImg, centerImg);

    const W = top.width + 2 * T;
    const H = side.width + 2 * T;

    frame.width = W;
    frame.height = H;
    const c = frame.getContext("2d");

    if (bgColor) {
        c.fillStyle = bgColor;
        c.fillRect(0, 0, W, H);
    }


    c.drawImage(corner, 0, 0);

    c.save(); c.translate(W, 0); c.scale(-1, 1);
    c.drawImage(corner, 0, 0); c.restore();

    c.save(); c.translate(0, H); c.scale(1, -1);
    c.drawImage(corner, 0, 0); c.restore();

    c.save(); c.translate(W, H); c.scale(-1, -1);
    c.drawImage(corner, 0, 0); c.restore();


    c.drawImage(top, T, 0);

    c.save(); c.translate(0, H); c.scale(1, -1);
    c.drawImage(top, T, 0); c.restore();


    const len = side.width;

    c.save();
    c.translate(0, T + len);
    c.rotate(-Math.PI / 2);
    c.drawImage(side, 0, 0);
    c.restore();


    c.save();
    c.translate(W, 0);
    c.scale(-1, 1);
    c.translate(0, T + len);
    c.rotate(-Math.PI / 2);
    c.drawImage(side, 0, 0);
    c.restore();
}


let queued = false;
function scheduleAssemble() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
        queued = false;
        assemble();
    });
}



function makePalette(box, onPick, withNone) {
    function mark(btn) {
        Array.from(box.children).forEach(function (b) {
            b.classList.toggle("active", b === btn);
        });
    }

    if (withNone) {
        const none = document.createElement("button");
        none.className = "swatch none";
        none.textContent = "no";
        none.title = "invisible";
        none.addEventListener("click", function () { onPick(null); mark(none); });
        box.appendChild(none);
    }

    PALETTE.forEach(function (color) {
        const btn = document.createElement("button");
        btn.className = "swatch";
        btn.style.background = color;
        btn.title = color;
        btn.addEventListener("click", function () { onPick(color); mark(btn); });
        box.appendChild(btn);
    });
}

const eraserBtn = document.getElementById("eraser");

function setErasing(value) {
    erasing = value;
    eraserBtn.classList.toggle("active", erasing);
}

const brushBox = document.getElementById("brushPalette");
makePalette(brushBox, function (color) {
    brushColor = color;
    setErasing(false);
}, false);
brushBox.children[3].click();

const bgBox = document.getElementById("bgPalette");
makePalette(bgBox, function (color) {
    bgColor = color;
    scheduleAssemble();
}, true);
bgBox.children[0].click();

eraserBtn.addEventListener("click", function () { setErasing(!erasing); });

document.getElementById("width").addEventListener("input", function (e) {
    brushWidth = Number(e.target.value);
    document.getElementById("widthOut").textContent = brushWidth;
});

["nH", "nV"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function (e) {
        document.getElementById(id + "Out").textContent = e.target.value;
        scheduleAssemble();
    });
});

document.getElementById("newLayer").addEventListener("click", function () {
    addLayer(parts[activePart]);
});

document.getElementById("clear").addEventListener("click", function () {
    const p = parts[activePart];
    p.layers[p.active].ctx.clearRect(0, 0, p.w, p.h);
    scheduleAssemble();
});

document.getElementById("download").addEventListener("click", function () {
    const a = document.createElement("a");
    a.href = frame.toDataURL("image/png");
    a.download = "frame.png";
    a.click();
});



setActivePart("corner");
assemble();