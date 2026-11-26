// ------------------------ MAKE YOUR OWN SHAPE ------------------------

let points = [];          // points placed
let movingPoint = null;   // current point being dragged
let lastPointTap = null;  // point last pressed and when (for double tap)
let selectedPoint = null; // point whose coordinates are shown

// convex hull around points
function hull(points) {
    const sorted = points.slice().sort(function (p, q) { return p.x - q.x || p.y - q.y; });
    if (sorted.length < 3) return sorted;
    function turn(o, p, q) { return (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x); }

    // bottom half left to right, then top half right to left
    const lower = [], upper = [];
    sorted.forEach(function (p) {
        while (lower.length >= 2 && turn(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
        lower.push(p);
    });
    sorted.slice().reverse().forEach(function (p) {
        while (upper.length >= 2 && turn(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
        upper.push(p);
    });
    return lower.slice(0, -1).concat(upper.slice(0, -1));
}

// pointer position
function designerPoint(event) {
    const point = designer.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const p = point.matrixTransform(designer.getScreenCTM().inverse());
    return { x: Math.max(-1, Math.min(1, p.x)), y: Math.max(-1, Math.min(1, p.y)) };
}

// draw shape and points
function drawDesigner() {
    designer.replaceChildren();

    // grid
    let lines = "";
    for (let i = 1; i * DESIGNER_GRID < 2 - 1e-9; i++) {
        const at = -1 + i * DESIGNER_GRID;
        lines += "M" + at + ",-1V1M-1," + at + "H1";
    }
    const grid = document.createElementNS(SVG_NS, "path");
    grid.classList.add("designer-grid");
    grid.setAttribute("d", lines);
    designer.appendChild(grid);

    const outline = hull(points);
    if (outline.length >= 3) {
        const path = shapePath(outline);
        path.classList.add("designer-shape");
        designer.appendChild(path);
    }
    points.forEach(function (p, i) {
        const dot = document.createElementNS(SVG_NS, "circle");
        dot.classList.add("designer-dot");
        dot.classList.toggle("inside", outline.length >= 3 && !outline.includes(p));
        dot.classList.toggle("selected", i === selectedPoint);
        dot.dataset.index = i;
        dot.setAttribute("cx", p.x);
        dot.setAttribute("cy", p.y);
        dot.setAttribute("r", DESIGNER_DOT);
        designer.appendChild(dot);
    });
    addShape.disabled = outline.length < 3 || Math.abs(area(outline)) < 0.01; // needs some area, not all in a line

    // coordinates of selected point
    pointFields.hidden = selectedPoint === null;
    if (selectedPoint === null) return;
    const p = points[selectedPoint];
    if (document.activeElement !== pointX) pointX.value = Number(( p.x / DESIGNER_GRID).toFixed(3));
    if (document.activeElement !== pointY) pointY.value = Number((-p.y / DESIGNER_GRID).toFixed(3));
}

// move the selected point to typed coordinates
function typePoint() {
    if (selectedPoint === null) return;
    const x = Number(pointX.value), y = Number(pointY.value);
    if (pointX.value === "" || pointY.value === "" || !Number.isFinite(x) || !Number.isFinite(y)) return;
    points[selectedPoint] = {
        x: Math.max(-1, Math.min(1, x * DESIGNER_GRID)),
        y: Math.max(-1, Math.min(1, -y * DESIGNER_GRID))
    };
    drawDesigner();
}
pointX.addEventListener("input", typePoint);
pointY.addEventListener("input", typePoint);

// show ending pos of point
function showPoint() {
    pointX.blur();
    pointY.blur();
    drawDesigner();
}
pointX.addEventListener("change", showPoint);
pointY.addEventListener("change", showPoint);

// open with nothing placed
function openDesigner() {
    points = [];
    selectedPoint = null;
    drawDesigner();
    newShape.hidden = false;
}

// add a point, select and drag one, or remove one on a second press
designer.addEventListener("pointerdown", function (event) {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();

    const dot = event.target.closest(".designer-dot");
    if (dot === null) {
        points.push(designerPoint(event));
        movingPoint = selectedPoint = points.length - 1;
        lastPointTap = null;
        drawDesigner();
        return;
    }

    const i = Number(dot.dataset.index);
    if (lastPointTap !== null && lastPointTap.index === i && event.timeStamp - lastPointTap.time < DOUBLE_TAP_TIME) {
        points.splice(i, 1);
        lastPointTap = null;
        selectedPoint = null;
        drawDesigner();
        return;
    }
    lastPointTap = { index: i, time: event.timeStamp };
    movingPoint = selectedPoint = i;
    drawDesigner();
});
document.addEventListener("pointermove", function (event) {
    if (movingPoint === null || !event.isPrimary) return;
    points[movingPoint] = designerPoint(event);
    drawDesigner();
});
function stopMovingPoint(event) {
    if (event.isPrimary) movingPoint = null;
}
document.addEventListener("pointerup",     stopMovingPoint);
document.addEventListener("pointercancel", stopMovingPoint);

// close by clicking outside the box
newShape.addEventListener("click", function (event) {
    if (event.target === newShape) closePopup(newShape);
});



// ------------------------ SHAPES MADE IN THE DESIGNER ------------------------

// keep shapes for next time
function storeCustom() {
    const custom = SHAPES.filter(function (s) { return s.custom; }).map(function (s) { return { name: s.name, points: s.points }; });
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom)); } catch (error) {}
}

// add custom shapes
function loadCustom() {
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(CUSTOM_KEY)) || []; } catch (error) {}
    if (!Array.isArray(saved)) return;
    saved.forEach(function (s) {
        if (s && typeof s.name === "string" && Array.isArray(s.points) && s.points.length >= 3 && s.points.every(function (p) { return p && Number.isFinite(p.x) && Number.isFinite(p.y); })) {
            SHAPES.push({ name: s.name, points: normalize(s.points), custom: true });
        }
    });
}

// add the shape in the designer
addShape.addEventListener("click", function () {
    const used = SHAPES.filter(function (s) { return s.custom; }).map(function (s) { return Number(s.name.replace("Custom ", "")) || 0; });
    const name = "Custom " + (Math.max(0, ...used) + 1);
    SHAPES.push({ name: name, points: normalize(hull(points)), custom: true });
    storeCustom();
    drawShapeButtons();
    pickShape(SHAPES.length - 1);
    closePopup(newShape);
});

// remove a shape and best a
function removeCustom(index) {
    const removed = SHAPES[index];
    SHAPES.splice(index, 1);
    storeCustom();
    const best = bests();
    delete best[removed.name];
    try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (error) {}

    // keep eating same shape
    const eating = SHAPES.findIndex(function (s) { return s.name === shape.name; });
    if (eating === -1) {
        drawShapeButtons();
        pickShape(0);
        return;
    }
    shape.index = eating;
    drawShapeButtons();
}
