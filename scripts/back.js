// ------------------------ BACK BUTTON ------------------------

// go back
document.querySelectorAll(".back-button").forEach(function (button) {
    button.addEventListener("click", function (event) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // opening in a new tab
        if (button.dataset.back !== "history" || !document.referrer || new URL(document.referrer).origin !== location.origin) return;
        event.preventDefault();
        history.back();
    });
});
