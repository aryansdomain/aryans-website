// ------------------------ SETTINGS POPUP ------------------------

// snap rotation
let snapAngle = 0;
snapInput.addEventListener("input", function () {
    const angle = Number(snapInput.value);
    if (!Number.isFinite(angle) || angle < 0 || angle > 180) return; // not in range
    snapAngle = angle;
    try { localStorage.setItem(SNAP_KEY, snapAngle); } catch (error) {} // save
});
snapInput.addEventListener("change", function() { snapInput.value = snapAngle; }); // reject out of range numbers

// liquid color
function setLiquid(color) {
    liquidInput.value = color;
    canvas.style.setProperty("--liquid", color);
}
liquidInput.addEventListener("input", function () {
    setLiquid(liquidInput.value);
    try { localStorage.setItem(LIQUID_KEY, liquidInput.value); } catch (error) {} // save
});



// ------------------------ AREA SLIDER ------------------------

// a
let a = AREA_DEFAULT;

function setA(value) {
    a = value;
    areaSlider.value = a;
    if (document.activeElement !== areaInput) areaInput.value = Number(a.toFixed(8)); // no trailing zeros, and not while typing
    fitAreaInput();
}

// scale box as big as number
function fitAreaInput() {
    areaInput.style.setProperty("--digits", Math.max(1, areaInput.value.length));
}
// save
function saveA() {
    try { localStorage.setItem(AREA_KEY, a); } catch (error) {}
}
areaSlider.addEventListener("input", function () {
    setA(Number(areaSlider.value));
    saveA();
});

// type in a
areaInput.addEventListener("input", function () {
    fitAreaInput();
    const value = Number(areaInput.value);
    if (areaInput.value === "" || !Number.isFinite(value) || value < 0.01 || value > 1) return; // not in range
    setA(value);
    saveA();
});
areaInput.addEventListener("change", function () { // reject out of range numbers
    areaInput.blur();
    setA(a);
});



// ------------------------ START ------------------------

// restore settings from last time
try {
    const saved = Number(localStorage.getItem(SNAP_KEY));
    if (Number.isFinite(saved) && saved >= 0 && saved <= 180) snapAngle = saved;
} catch (error) {}
snapInput.value = snapAngle;

// liquid color from last time
let savedLiquid = LIQUID_DEFAULT;
try {
    const saved = localStorage.getItem(LIQUID_KEY);
    if (saved !== null && /^#[0-9a-f]{6}$/i.test(saved)) savedLiquid = saved;
} catch (error) {}
setLiquid(savedLiquid);

// a from last time
areaSlider.min = 0.01;
areaSlider.max = 1;
areaSlider.step = 0.01;
let savedA = AREA_DEFAULT;
try {
    const saved = localStorage.getItem(AREA_KEY);
    if (saved !== null && Number(saved) >= 0.01 && Number(saved) <= 1) savedA = Number(saved);
} catch (error) {}
setA(savedA);

// start on the first shape
loadCustom();
drawShapeButtons();
pickShape(0);
window.addEventListener("resize", drawShape);

// popups
setUpPopups(STORAGE_KEY);
