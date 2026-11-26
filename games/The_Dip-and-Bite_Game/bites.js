// ------------------------ GEOMETRY ------------------------

// direction in degrees a side is facing
function facing(p, q) {
    return Math.atan2(-(q.x - p.x), q.y - p.y) * 180 / Math.PI;
}

// straight cut across the shape
function cut(points, exposed, c, d, s) {
    function along(p) { return (p.x - c.x) * d.x + (p.y - c.y) * d.y; }
    function cross(p, q) { // where side p to q meets the cut
        const t = (s - along(p)) / (along(q) - along(p));
        return { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) };
    }

    const kept = { points: [], exposed: [] };
    function keep(p, open) {
        kept.points.push(p);
        kept.exposed.push(open);
    }
    for (let i = 0; i < points.length; i++) {
        const p = points[i], q = points[(i + 1) % points.length];
        const pIn = along(p) <= s, qIn = along(q) <= s;
        if (pIn) keep(p, exposed[i]);
        if (pIn && !qIn) keep(cross(p, q), true);       // leaves the shape
        if (!pIn && qIn) keep(cross(p, q), exposed[i]); // comes back in along this side
    }

    // ignore sides with no length
    const tidy = { points: [], exposed: [] };
    kept.points.forEach(function (p, i) {
        const q = kept.points[(i + 1) % kept.points.length];
        if (Math.hypot(q.x - p.x, q.y - p.y) < 1e-9) return;
        tidy.points.push(p);
        tidy.exposed.push(kept.exposed[i]);
    });
    return tidy;
}



// ------------------------ TURNING LIMITS ------------------------

// how far the shape can turn before an exposed side faces down, and which side that is
function limits() {
    const room = { cw: Infinity, ccw: Infinity, cwSide: -1, ccwSide: -1 };
    const points = shape.points;
    for (let i = 0; i < points.length; i++) {
        if (!shape.exposed[i]) continue;

        // 180 to 360 faces up or sideways, so the dot product with gravity isn't positive
        let now = ((facing(points[i], points[(i + 1) % points.length]) + angle) % 360 + 360) % 360;
        if (now < 1e-6) now = 360;
        if (now < 180) now = now < 90 ? 360 : 180;

        if (360 - now < room.cw)  { room.cw  = 360 - now; room.cwSide  = i; }
        if (now - 180 < room.ccw) { room.ccw = now - 180; room.ccwSide = i; }
    }
    return room;
}



// ------------------------ DIPPING ------------------------

let depth = 0;      // amount the shape is lowered into the tank
let surfaceY = 0;   // height of surface of liquid
let tankBottom = 0; // height of bottom of tank

// area of the shape that's wet (dipped)
function wetArea() {
    return area(shape.points) - area(shape.dry.points);
}

// the dry part of a shape
function dippedTo(dry, lowered) {
    const turn = angle * Math.PI / 180;
    const down = { x: Math.sin(turn), y: Math.cos(turn) }; // straight down
    const kept = cut(dry.points, dry.exposed, { x: 0, y: 0 }, down, (surfaceY - center.y - lowered) / scale);
    return area(kept.points) < 1e-9 ? { points: [], exposed: [] } : kept; // keep a tiny bit
}

// furthest the shape can be lowered without touching tank's bottom
function deepest() {
    const turn = angle * Math.PI / 180;
    const lowest = Math.max(...shape.points.map(function (p) { return p.x * Math.sin(turn) + p.y * Math.cos(turn); }));
    return tankBottom - center.y - lowest * scale;
}

// lower the shape, but limit more than a being wet
function dip(start, wanted) {
    let lowered = Math.max(0, Math.min(wanted, deepest()));
    const whole = area(shape.points);
    function wet(l) { return whole - area(dippedTo(start, l).points); }
    if (wet(lowered) > a + 1e-9) {
        let low = 0, high = lowered;
        for (let i = 0; i < 50; i++) {
            const middle = (low + high) / 2;
            if (wet(middle) > a + 1e-9) high = middle;
            else low = middle;
        }
        lowered = low;
    }
    depth = lowered;
}

// get the shape back out of the tank
function rise() {
    const from = depth, began = performance.now();
    function step(time) {
        const t = Math.min(1, (time - began) / DIP_RISE_TIME);
        depth = from * (1 - t) * (1 - t); // slows down as it reaches the top
        transformShape();
        if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}



// ------------------------ BITING ------------------------

// if any exposed side of a shape faces down (dot product with gravity > 0)
function facesDown(points, exposed) {
    return points.some(function (p, i) {
        if (!exposed[i]) return false;
        const now = (facing(p, points[(i + 1) % points.length]) + angle) * Math.PI / 180;
        return Math.sin(now) > 1e-6;
    });
}

// eat the wet part
function bite() {
    if (wetArea() < 1e-9) return;
    if (facesDown(shape.dry.points, shape.dry.exposed)) return;

    shape.points = shape.dry.points;
    shape.exposed = shape.dry.exposed;
    shape.dry = { points: shape.points.slice(), exposed: shape.exposed.slice() };
    drawShape();
    save();
    if (area(shape.points) < 1e-9) win();
}



// ------------------------ WINNING ------------------------

// best a for each shape
function bests() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (error) { return {}; }
}

// best a for the shape being eaten
function showBest() {
    const best = bests()[shape.name];
    areaBest.textContent = best === undefined ? "" : "Best: " + Number(best.toFixed(4));
}

// the whole shape is eaten
function win() {
    const best = bests(), old = best[shape.name];
    if (old === undefined || a < old - 1e-9) {
        best[shape.name] = a;
        try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (error) {}
    }
    showBest();
}
