const CHANGED = "nexora:theme";

// Light or dark: the choice from the account menu, or else what the device uses.
// It runs in <head>, before the page is drawn, so that dark pages do not flash white.
export const themeScript = `(function () {
  var device = matchMedia("(prefers-color-scheme: dark)");
  function set() {
    var choice = null;
    try { choice = localStorage.getItem("theme"); } catch (e) {}
    document.documentElement.dataset.theme = choice || (device.matches ? "dark" : "light");
  }
  device.addEventListener("change", set);
  addEventListener("storage", set);
  addEventListener("${CHANGED}", set);
  set();
})();`;

// After a change of the stored choice.
export function applyTheme() {
  window.dispatchEvent(new Event(CHANGED));
}
