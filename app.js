/* Moves between the five steps: which one shows, where the ruler marker sits, what Back and Next do. */
(function () {
  var STEPS = Relearn.STEPS;
  var NAMES = { predict: "Predict", watch: "Watch", lab: "Test it", practice: "Practise", build: "Build" };
  var HINTS = {
    predict: "Lock in your prediction to go on.",
    watch: "You can go on, but the video is not finished.",
    lab: "You can go on, but try at least three experiments first.",
    practice: "Pass the practice to finish the lesson."
  };
  var ruler = document.getElementById("ruler");
  var back = document.getElementById("nav-back"), next = document.getElementById("nav-next"), hint = document.getElementById("nav-hint");
  var shown = null;

  function current() {
    var h = location.hash.slice(1);
    if (STEPS.indexOf(h) >= 0) return h;
    for (var i = 0; i < STEPS.length; i++) if (!Relearn.done(STEPS[i])) return STEPS[i]; // pick up where they left off
    return "build";
  }

  function render() {
    var step = current(), at = STEPS.indexOf(step);
    STEPS.forEach(function (s) {
      document.getElementById("step-" + s).hidden = s !== step;
      var link = ruler.querySelector('[data-step="' + s + '"]');
      link.classList.toggle("is-done", Relearn.done(s) && s !== "build");
      if (s === step) link.setAttribute("aria-current", "step"); else link.removeAttribute("aria-current");
    });
    ruler.style.setProperty("--at", at);

    back.hidden = at === 0;
    if (at > 0) back.href = "#" + STEPS[at - 1];
    next.hidden = at === STEPS.length - 1;
    if (at < STEPS.length - 1) {
      next.href = "#" + STEPS[at + 1];
      next.textContent = "Next: " + NAMES[STEPS[at + 1]];
      var blocked = step === "predict" && !Relearn.done("predict"); // committing first is the point of step 1
      next.setAttribute("aria-disabled", blocked);
      // The other steps show their own "go on" button when they are finished; the lab has none, so this one takes over there.
      next.className = "btn " + (step === "lab" && Relearn.done("lab") ? "btn-primary" : "btn-quiet");
      hint.textContent = Relearn.done(step) ? "" : HINTS[step];
    } else {
      hint.textContent = "";
    }

    if (step !== shown) {
      var from = shown; shown = step;
      document.dispatchEvent(new CustomEvent("relearn:step", { detail: { step: step, from: from } }));
      if (from) { // not on first load
        window.scrollTo({ top: 0 });
        var h = document.getElementById("h-" + step);
        h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true });
      }
    }
  }

  next.addEventListener("click", function (e) { if (next.getAttribute("aria-disabled") === "true") e.preventDefault(); });
  window.addEventListener("hashchange", render);
  document.addEventListener("relearn:change", render);
  render();
})();
