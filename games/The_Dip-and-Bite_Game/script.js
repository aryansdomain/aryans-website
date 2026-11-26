// ------------------------ SETTINGS POPUP ------------------------

// snap rotation
let snapAngle = 0;
snapInput.addEventListener("input", function () {
    const angle = Number(snapInput.value);
    if (!Number.isFinite(angle) || angle < 0 || angle > 180) return; // not in range
    snapAngle = angle;
    try { localStorage.setItem("dip_and_bite_snap_angle", snapAngle); } catch (error) {} // save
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
    areaValue.textContent = Number(a.toFixed(4)); // no trailing zeros
}
// save
areaSlider.addEventListener("input", function () {
    setA(Number(areaSlider.value));
    try { localStorage.setItem(AREA_KEY, a); } catch (error) {}
});



// ------------------------ START ------------------------

// restore settings from last time
try {
    const saved = Number(localStorage.getItem("dip_and_bite_snap_angle"));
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
