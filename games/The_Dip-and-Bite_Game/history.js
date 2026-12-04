// ------------------------ HISTORY ------------------------

let saves = []; // the shape after each step
let step = 0;   // current step of saves

// current state
function snapshot() {
    return {
        points: shape.points.slice(),
        exposed: shape.exposed.slice(),
        dry: { points: shape.dry.points.slice(), exposed: shape.dry.exposed.slice() },
        angle: angle,
        dipAngle: shape.dipAngle
    };
}

// start a new history when shape picked
function resetHistory() {
    saves = [snapshot()];
    step = 0;
    updateButtons();
}

// remember shpae after a turn
function save() {
    const state = snapshot();
    if (JSON.stringify(state) === JSON.stringify(saves[step])) return; // nothing changed

    saves = saves.slice(0, step + 1);
    saves.push(state);
    if (saves.length > UNDO_LIMIT + 1) saves.shift();
    step = saves.length - 1;
    updateButtons();
}

// restore a step
function load(newStep) {
    step = newStep;
    const saved = saves[step];
    shape.points = saved.points.slice();
    shape.exposed = saved.exposed.slice();
    shape.dry = { points: saved.dry.points.slice(), exposed: saved.dry.exposed.slice() };
    angle = saved.angle;
    shape.dipAngle = saved.dipAngle;
    depth = 0;
    drawShape();
    updateButtons();
}

function updateButtons() {
    undoButton.disabled = step === 0;
    redoButton.disabled = step === saves.length - 1;
}

function undo() { if (step > 0)                load(step - 1); }
function redo() { if (step < saves.length - 1) load(step + 1); }

undoButton.addEventListener("click", function () { undoButton.blur(); undo(); });
redoButton.addEventListener("click", function () { redoButton.blur(); redo(); });

// keyboard shortcuts
document.addEventListener("keydown", function (event) {
    // cmd/ctrl+z to undo
    if (!(event.metaKey || event.ctrlKey) || turning || dipping !== null || pressed !== null) return;
    if (document.querySelector(".popup:not([hidden])")) return;
    const key = event.key.toLowerCase();
    if (key === "z" && !event.shiftKey) undo();

    // shift+cmd/ctrl+z, cmd/ctrl+y to redo
    else if ((key === "z" && event.shiftKey) || key === "y") redo();

    else return;
    event.preventDefault();
});
