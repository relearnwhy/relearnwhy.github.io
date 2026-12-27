/* One learner's progress through this lesson, shared by every step. */
(function () {
  // shortcut: progress lives in this browser only, move it to accounts on the site backend when the real site is built
  var KEY = "relearn:S5.1.5:v2";
  var blank = {
    prediction: { balls: null, moon: null, sure: 2, lockedAt: null },   // balls, moon: "A" | "B" | "C"; sure: 1 to 3
    watch: { furthest: 0, done: false, answers: {} },                   // answers: pause id -> what they chose
    lab: { missions: {}, runs: [], balls: null },                                  // missions: id -> true once done
    practice: { best: 0, passed: false, passedAt: null, attempts: 0 }
  };
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { saved = {}; }
  var state = {};
  Object.keys(blank).forEach(function (k) { state[k] = Object.assign({}, blank[k], saved[k]); });

  window.Relearn = {
    state: state,
    STEPS: ["predict", "watch", "lab", "practice", "build"],
    MISSIONS_NEEDED: 3,
    /* Call after changing Relearn.state. Saves, then tells every step to redraw what depends on it. */
    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep going unsaved */ }
      document.dispatchEvent(new CustomEvent("relearn:change"));
    },
    done: function (step) {
      if (step === "predict") return !!state.prediction.lockedAt;
      if (step === "watch") return !!state.watch.done;
      if (step === "lab") return Object.keys(state.lab.missions).length >= this.MISSIONS_NEEDED;
      return !!state.practice.passed; // practice and build
    },
    go: function (step) { location.hash = step; },
    /* Jump the video to a time in seconds, e.g. from a "watch this part again" link. The watch step listens. */
    seek: function (t) { this.go("watch"); document.dispatchEvent(new CustomEvent("relearn:seek", { detail: { t: t } })); },
    /* Forget everything for this lesson and start again. */
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) { /* nothing saved */ } location.hash = "predict"; location.reload(); }
  };
})();
