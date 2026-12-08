// ------------------------ SETTINGS ------------------------

const SUBBOX_HOVER_TIME = 400;   // time hover border takes to draw around (same as --hover-draw in style.css)
const SUBBOX_HOVER_BORDER = 1.5; // width of the border of a subbox when hovered (same as --hover-border in style.css)



// ------------------------ STATE ------------------------

// mouse, for hovering subboxes like boxes
let hoverPointer = null; // where the mouse is on the screen
home.addEventListener("pointermove", function (event) {
    hoverPointer = { x: event.clientX, y: event.clientY };
});
home.addEventListener("pointerleave", function () { hoverPointer = null; });



// ------------------------ UTILITIES ------------------------

// hover border in unfiltered layer, under label
function makeHoverBorder() {
    const border = document.createElementNS(SVG_NS, "path");
    border.setAttribute("pathLength", 1);
    border.style.fill = "none";
    border.style.stroke = "var(--text)";
    border.style.strokeWidth = SUBBOX_HOVER_BORDER;
    border.style.strokeDasharray = "1 1";
    border.style.strokeDashoffset = 1;
    liquidLabels.appendChild(border);
    return border;
}

// parent/finished subbox under the mouse
function hoveredShape() {
    if (hoverPointer === null) return null;
    return shapeAt(hoverPointer);
}

// parent/finished subbox at a point on the screen
function shapeAt(point) {
    if (liquidParent === null) return null;
    const rect = home.getBoundingClientRect();
    const x = (point.x - rect.left - worldCamera.x) / worldCamera.scale; // in the world
    const y = (point.y - rect.top  - worldCamera.y) / worldCamera.scale;

    return [liquidParent].concat(blobs).find(function (shape) {
        if (shape !== liquidParent && shape.phase !== "settle" && shape.phase !== "extended") return false;
        return Math.abs(x - shape.x) <= shape.width / 2 && Math.abs(y - shape.y) <= shape.height / 2;
    }) || null;
}



// ------------------------ FOR SUBCATS.JS ------------------------

// draw hover border around the subbox
function updateHover(dt) {
    const hovered = hoveredShape();
    [liquidParent].concat(blobs).forEach(function (shape) {
        const step = dt / SUBBOX_HOVER_TIME;
        shape.hover = shape === hovered ? Math.min(1, shape.hover + step) : Math.max(0, shape.hover - step);
    });
    home.style.cursor = hovered ? "pointer" : "";
}

function drawHovers() {
    drawHover(liquidParent);
    blobs.forEach(function (blob) { drawHover(blob); });
}



// ------------------------ DRAWING ------------------------

// hover border
function drawHover(shape) {
    const out = 1 - SUBBOX_HOVER_BORDER / 2;
    const left = shape.x - shape.width / 2 - out, right  = shape.x + shape.width / 2 + out;
    const top  = shape.y - shape.height / 2 - out, bottom = shape.y + shape.height / 2 + out;
    shape.hoverBorder.setAttribute("d", "M" + shape.x + "," + top + "H" + right + "V" + bottom + "H" + left + "V" + top + "Z");

    const drawn = 1 - Math.pow(1 - shape.hover, 3); // fast start, slow end
    shape.hoverBorder.style.strokeDashoffset = 1 - drawn;
    shape.hoverBorder.style.opacity = shape.hover > 0 ? 1 : 0;
}
