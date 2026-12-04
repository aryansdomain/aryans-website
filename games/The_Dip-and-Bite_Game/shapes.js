// ------------------------ SHAPES ------------------------

// regular polygon with n sides
function polygon(n) {
    const points = [];
    for (let i = 0; i < n; i++) {
        const angle = Math.PI / 2 + Math.PI / n + 2 * Math.PI * i / n;
        points.push({ x: Math.cos(angle), y: Math.sin(angle) });
    }
    return points;
}

// semicircle
function semicircle() {
    const points = [];
    for (let i = 0; i <= 32; i++) {
        const angle = Math.PI + Math.PI * i / 32;
        points.push({ x: Math.cos(angle), y: Math.sin(angle) });
    }
    return points;
}

// reuleaux triangle
function reuleaux() {
    const vertices = polygon(3), points = [];
    vertices.forEach(function (p, i) {
        const q = vertices[(i + 1) % 3], c = vertices[(i + 2) % 3];
        const r = Math.hypot(p.x - c.x, p.y - c.y);
        const start = Math.atan2(p.y - c.y, p.x - c.x);
        let sweep = Math.atan2(q.y - c.y, q.x - c.x) - start;
        sweep -= 2 * Math.PI * Math.round(sweep / (2 * Math.PI));
        for (let k = 0; k < 30; k++) {
            const t = start + sweep * k / 30;
            points.push({ x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) });
        }
    });
    return points;
}


// signed area of a shape by the shoelace formula
function area(points) {
    let A = 0;
    for (let i = 0; i < points.length; i++) {
        const p = points[i], q = points[(i + 1) % points.length];
        A += p.x * q.y - q.x * p.y;
    }
    return A / 2;
}

// move shape to origin, scale to area 1
function normalize(points) {
    const A = area(points);
    let cx = 0, cy = 0;
    for (let i = 0; i < points.length; i++) {
        const p = points[i], q = points[(i + 1) % points.length];
        const cross = p.x * q.y - q.x * p.y;
        cx += (p.x + q.x) * cross;
        cy += (p.y + q.y) * cross;
    }
    cx /= 6 * A;
    cy /= 6 * A;

    const scale = 1 / Math.sqrt(Math.abs(A));
    const moved = points.map(function (p) { return { x: (p.x - cx) * scale, y: (p.y - cy) * scale }; });
    return A < 0 ? moved.reverse() : moved; // so area is positive
}

// all shapes
const SHAPES = [
    { name: "Triangle",          points: polygon(3)   },
    { name: "Square",            points: polygon(4)   },
    { name: "Pentagon",          points: polygon(5)   },
    { name: "Hexagon",           points: polygon(6)   },
    { name: "Circle",            points: polygon(100) },
    { name: "Semicircle",        points: semicircle() },
    { name: "Reuleaux Triangle", points: reuleaux()   }
].map(function (shape) { return { name: shape.name, points: normalize(shape.points) }; });



// ------------------------ DRAWING ------------------------

// svg path for shape
function shapePath(points) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M" + points.map(function (p) { return p.x.toFixed(4) + "," + p.y.toFixed(4); }).join("L") + "Z");
    return path;
}

// bounding box of a shape
function bbox(points) {
    const xs = points.map(function (p) { return p.x; }), ys = points.map(function (p) { return p.y; });
    const left = Math.min(...xs), top = Math.min(...ys);
    return { x: left, y: top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

let shape = null;            // shape being eaten
let angle = 0;               // degrees the shape is turned clockwise
let center = { x: 0, y: 0 }; // where the centroid is on the canvas
let scale = 1;               // pixels per unit of the shape
let shapeElement = null;     // the shape's svg

// radius of circumcircle
function radius(points) {
    return Math.max(...points.map(function (p) { return Math.hypot(p.x, p.y); }));
}

// move, turn and scale the shape on screen
function transformShape() {
    if (shapeElement === null) return;
    shapeElement.setAttribute("transform", "translate(" + center.x + "," + (center.y + depth) + ") rotate(" + angle + ") scale(" + scale + ")");
}

// draw the shape
function drawShape() {
    canvas.replaceChildren();
    shapeElement = null;
    if (shape === null) return;

    // a can't change once the shape has been bitten or dipped
    areaSlider.disabled = areaInput.disabled = area(shape.points) < 1 - 1e-9 || wetArea() > 1e-9;

    const rect = canvas.getBoundingClientRect();
    center = { x: rect.width / 2, y: rect.height * (0.5 - SHAPE_RAISE) };

    // width of shape on screen
    const tankHeight = Math.max(TANK_HEIGHT, 1 / TANK_FULL);
    const width = Math.min(
        SHAPE_SIZE * Math.min(rect.width, rect.height),
        (rect.height - TANK_MARGIN - center.y) / (0.5 + TANK_GAP + tankHeight), // bottom of tank above bottom of canvas
        (rect.width - 2 * TANK_MARGIN) / Math.max(TANK_WIDTH, 1)                // tank sides inside canvas
    );
    if (width <= 0) return;
    scale = width / (2 * shape.size);

    // outline, unless everything is eaten
    shapeElement = document.createElementNS(SVG_NS, "g");
    if (shape.points.length > 0) {
        const outline = shapePath(shape.points);
        outline.classList.add("shape");
        shapeElement.appendChild(outline);
    }

    // wet part tint red
    if (wetArea() > 1e-9) {
        const wet = shapePath(shape.points), dry = shapePath(shape.dry.points), border = shapePath(shape.points);
        wet.classList.add("wet");
        dry.classList.add("dry");
        border.classList.add("border");
        shapeElement.append(wet, dry, border);
    }

    // sides left by bites
    shape.points.forEach(function (p, i) {
        if (!shape.exposed[i]) return;
        const q = shape.points[(i + 1) % shape.points.length];
        const side = document.createElementNS(SVG_NS, "line");
        side.classList.add("exposed");
        side.dataset.side = i;
        side.setAttribute("x1", p.x);
        side.setAttribute("y1", p.y);
        side.setAttribute("x2", q.x);
        side.setAttribute("y2", q.y);
        shapeElement.appendChild(side);
    });

    canvas.append(drawTank(), shapeElement);
    transformShape();
}

// tank of liquid below the shape
function drawTank() {
    const width = 2 * shape.size * scale;
    const tankWidth = Math.max(TANK_WIDTH, 1) * width, tankHeight = Math.max(TANK_HEIGHT, 1 / TANK_FULL) * width; // so whole shape fits under the surfac
    const left = center.x - tankWidth / 2, right = center.x + tankWidth / 2;
    const top = center.y + width / 2 + TANK_GAP * width, bottom = top + tankHeight;
    const surface = bottom - TANK_FULL * tankHeight;
    surfaceY = surface;
    tankBottom = bottom;

    const tank = document.createElementNS(SVG_NS, "g");

    const liquid = document.createElementNS(SVG_NS, "rect");
    liquid.classList.add("tank-liquid");
    liquid.setAttribute("x", left);
    liquid.setAttribute("y", surface);
    liquid.setAttribute("width", right - left);
    liquid.setAttribute("height", bottom - surface);

    const walls = document.createElementNS(SVG_NS, "path");
    walls.classList.add("tank-walls");
    walls.setAttribute("d", "M" + left + "," + top + "V" + bottom + "H" + right + "V" + top);

    tank.append(liquid, walls);
    return tank;
}

// start eating a shape
function pickShape(index) {
    const sample = SHAPES[index];
    shape = {
        index: index,
        name: sample.name,
        points: sample.points.slice(),
        exposed: sample.points.map(function () { return false; }),
        size: radius(sample.points)
    };
    shape.dry = { points: shape.points.slice(), exposed: shape.exposed.slice() };
    angle = 0;
    depth = 0;
    highlight(index);
    drawShape();
    resetHistory();
    showBest();
}



// ------------------------ BUTTONS ------------------------

// highlight the button of the shape being eaten
function highlight(index) {
    shapeButtons.querySelectorAll(".shape-button").forEach(function (button) {
        button.setAttribute("aria-pressed", Number(button.dataset.index) === index);
    });
}

// a button for each shape, remove button, add button
function drawShapeButtons() {
    shapeButtons.replaceChildren();
    SHAPES.forEach(function (sample, index) {
        const button = document.createElement("button");
        button.classList.add("shape-button");
        button.dataset.index = index;
        button.setAttribute("aria-label", sample.name);
        button.title = sample.name;

        // small picture of shape
        const box = bbox(sample.points);
        const pad = 0.05 * Math.max(box.width, box.height);
        const picture = document.createElementNS(SVG_NS, "svg");
        picture.classList.add("shape-button-picture");
        picture.setAttribute("viewBox", (box.x - pad) + " " + (box.y - pad) + " " + (box.width + 2 * pad) + " " + (box.height + 2 * pad));
        picture.appendChild(shapePath(sample.points));

        button.appendChild(picture);
        button.addEventListener("click", function () {
            button.blur();
            pickShape(index);
        });
        if (!sample.custom) {
            shapeButtons.appendChild(button);
            return;
        }

        // remove button if made in shape maker
        const item = document.createElement("span");
        item.classList.add("shape-item");
        const remove = document.createElement("button");
        remove.classList.add("shape-remove");
        remove.setAttribute("aria-label", "Remove " + sample.name);
        remove.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        remove.addEventListener("click", function () { removeCustom(index); });
        item.append(button, remove);
        shapeButtons.appendChild(item);
    });

    // add button
    const add = document.createElement("button");
    add.classList.add("shape-add");
    add.setAttribute("aria-label", "Make Your Own Shape");
    add.title = "Make Your Own Shape";
    add.innerHTML = '<i class="fa-solid fa-plus"></i>';
    add.addEventListener("click", function () {
        add.blur();
        openDesigner();
    });
    shapeButtons.appendChild(add);
    if (shape !== null) highlight(shape.index);
}
