// ------------------------ POINTER ------------------------

// pointer position from shape's centroid
function fromCenter(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left - center.x, y: event.clientY - rect.top - center.y - depth };
}

// direction from shape's centroid to the pointer
function dir(event) {
    const p = fromCenter(event);
    return Math.atan2(p.y, p.x) * 180 / Math.PI;
}



// ------------------------ TURNING ------------------------

let turning = false; // if the shape is being turned
let lastDir = 0;     // direction of pointer at its last move
let pointerTurn = 0; // how far the pointer has turned
let startAngle = 0;  // initial angle of the shape
let room = null;     // how far the shape can turn each way from startAngle
let lastTap = null;  // when the shape was last pressed (for double tap)
let dipping = null;  // status of shape while dipping
let pressed = null;  // where a drag started

// thicken the exposed side stopping the turn, or none for -1
function setBlocking(side) {
    shapeElement.querySelectorAll(".exposed").forEach(function (line) {
        line.classList.toggle("blocking", Number(line.dataset.side) === side);
    });
}

// start to dip/turn, or bite on a second press
canvas.addEventListener("pointerdown", function (event) {
    if (event.button !== 0 || !event.isPrimary || !event.target.classList.contains("shape")) return;
    event.preventDefault();

    if (lastTap !== null && event.timeStamp - lastTap < DOUBLE_TAP_TIME) {
        lastTap = null;
        bite();
        return;
    }
    lastTap = event.timeStamp;

    pressed = { x: event.clientX, y: event.clientY, dir: dir(event) };
    canvas.classList.add("turning"); // grabbing cursor until let go
});

// once a drag has moved a little, dip or turn
document.addEventListener("pointermove", function (event) {
    if (pressed === null || !event.isPrimary) return;
    const dx = event.clientX - pressed.x, dy = event.clientY - pressed.y;
    if (Math.hypot(dx, dy) < DRAG_DECIDE) return;

    if (dy > 0 && Math.abs(Math.atan2(dx, dy)) * 180 / Math.PI <= DIP_ANGLE) {
        // dip again only at the same angle until bitten
        if (wetArea() < 1e-9 || Math.abs(angle - shape.dipAngle) < 1e-9) {
            shape.dipAngle = angle;
            dipping = { startY: pressed.y - depth, dry: shape.dry, deepest: 0 };
        }
    } else {
        turning = true;
        lastDir = pressed.dir;
        pointerTurn = 0;
        startAngle = angle;
        room = limits();
    }
    pressed = null;
});

// lower the shape into the tank, and make wet area under surface
document.addEventListener("pointermove", function (event) {
    if (dipping === null || !event.isPrimary) return;
    dip(dipping.dry, event.clientY - dipping.startY);
    if (depth > dipping.deepest) {
        dipping.deepest = depth;
        shape.dry = dippedTo(dipping.dry, depth);
        drawShape();
    }
    transformShape();
});

// turn, but not so far that an exposed side faces down
document.addEventListener("pointermove", function (event) {
    if (!turning || !event.isPrimary) return;
    const direction = dir(event);
    pointerTurn += (direction - lastDir + 540) % 360 - 180; // the short way round
    lastDir = direction;

    let target = startAngle + Math.max(-room.ccw, Math.min(room.cw, pointerTurn));
    if (snapAngle > 0) {
        const most = startAngle + room.cw + 1e-6, least = startAngle - room.ccw - 1e-6;
        target = Math.round(target / snapAngle) * snapAngle;
        if (target > most)  target -= snapAngle;
        if (target < least) target += snapAngle;
        if (target > most) return; // no snapped angle fits
    }
    angle = target;

    setBlocking(pointerTurn > room.cw ? room.cwSide : pointerTurn < -room.ccw ? room.ccwSide : -1);
    transformShape();
});

// stop turning/dipping, or browser interrupts
function stopTurning(event) {
    if (!event.isPrimary) return;
    pressed = null;
    canvas.classList.remove("turning");
    if (dipping !== null) {
        dipping = null;
        rise();
        save();
    }
    if (!turning) return;
    turning = false;
    setBlocking(-1);
    save();
}
document.addEventListener("pointerup",     stopTurning);
document.addEventListener("pointercancel", stopTurning);
