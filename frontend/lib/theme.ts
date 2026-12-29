const CHANGED = "nexora:theme";

// Light, unless the visitor chose dark with the button in the top bar.
// It runs in <head>, before the page is drawn, so that dark pages do not flash white.
export const themeScript = `(function () {
  function set() {
    var choice = null;
    try { choice = localStorage.getItem("theme"); } catch (e) {}
    document.documentElement.dataset.theme = choice === "dark" ? "dark" : "light";
  }
  addEventListener("storage", set);
  addEventListener("${CHANGED}", set);
  set();
})();`;

// After a change of the stored choice.
export function applyTheme() {
  window.dispatchEvent(new Event(CHANGED));
}
