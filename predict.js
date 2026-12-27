/* Step 1: commit to an answer before seeing anything. */
(function () {
  var root = document.getElementById("predict-root");
  var p = Relearn.state.prediction;
  var times = Math.round(7 / 0.058 / 10) * 10;
  var draft = { balls: p.balls, moon: p.moon, sure: p.sure || 2 };
  var shownLock = null;

  var BALLS = [["A", "The bowling ball"], ["B", "The tennis ball"], ["C", "They land together"]];
  var MOON = [["A", "The hammer"], ["B", "The feather"], ["C", "They land together"]];
  var SURE = [[1, "Just a guess"], [2, "Fairly sure"], [3, "Certain"]];

  function thing(name, size, x, y) {
    return '<g transform="translate(' + x + " " + y + ')">' + Relearn.icon(name, size) + "</g>";
  }

  function scene() {
    var ticks = "";
    [["2 m", 100], ["1.5 m", 175], ["1 m", 250], ["0.5 m", 325], ["0 m", 400]].forEach(function (t) {
      ticks += '<path class="pd-ink" d="M58 ' + t[1] + 'h14"/><text class="pd-muted" x="50" y="' + (t[1] + 4) + '" text-anchor="end">' + t[0] + "</text>";
    });
    for (var y = 115; y < 400; y += 15) ticks += '<path class="pd-faint" d="M65 ' + y + 'h7"/>';
    var hatch = "";
    for (var x = 70; x < 372; x += 14) hatch += "M" + x + " 401l-8 10";
    return '<svg class="pd-svg" viewBox="0 0 380 424" role="img" aria-label="A 7 kilogram bowling ball and a 58 gram tennis ball held side by side, 2 metres above the ground. The bowling ball is about ' + times + ' times heavier.">' +
      '<path class="pd-release" d="M72 100H366"/>' +
      '<path class="pd-ink" d="M72 100V400"/>' + ticks +
      '<path class="pd-drop" d="M160 160V394M300 160V394"/>' +
      thing("bowling", 84, 118, 21.25) + thing("tennis", 64, 268, 50.7) +
      '<g text-anchor="middle">' +
        '<text class="pd-muted" x="160" y="123">Bowling ball</text><text class="pd-mass is-a" x="160" y="146">7 kg</text>' +
        '<text class="pd-muted" x="300" y="123">Tennis ball</text><text class="pd-mass is-b" x="300" y="146">58 g</text>' +
        '<text class="pd-muted" x="230" y="240">about</text><text class="pd-times" x="230" y="264">' + times + ' times</text><text class="pd-muted" x="230" y="284">heavier</text>' +
      "</g>" +
      '<path class="pd-ground" d="M58 400H372"/><path class="pd-faint" d="' + hatch + '"/>' +
      "</svg>";
  }

  function choices(q, list) {
    return list.map(function (c) {
      return '<button type="button" class="choice" data-q="' + q + '" data-v="' + c[0] + '"><span class="choice-key">' + c[0] + "</span><span>" + c[1] + "</span></button>";
    }).join("");
  }

  function render() {
    var locked = !!p.lockedAt;
    shownLock = p.lockedAt;
    if (locked) draft = { balls: p.balls, moon: p.moon, sure: p.sure };
    root.innerHTML =
      '<div class="pd' + (locked ? " is-locked" : "") + '">' +
        '<figure class="pd-scene panel">' + scene() + "</figure>" +
        '<div class="pd-questions">' +
          '<div class="pd-q" role="group" aria-labelledby="pd-q1">' +
            '<h3 id="pd-q1"><span class="panel-title">Question 1</span>Both are let go at the same moment from 2 metres. Which hits the ground first?</h3>' +
            choices("balls", BALLS) +
            '<div class="pd-sure"><span class="note" id="pd-sure">How sure are you?</span><div class="seg" role="group" aria-labelledby="pd-sure">' +
              SURE.map(function (s) { return '<button type="button" data-q="sure" data-v="' + s[0] + '">' + s[1] + "</button>"; }).join("") +
            "</div></div>" +
          "</div>" +
          '<div class="pd-q" role="group" aria-labelledby="pd-q2">' +
            '<h3 id="pd-q2"><span class="pd-q-top"><span class="panel-title">Question 2</span><span class="pd-icons">' + Relearn.icon("hammer", 36) + Relearn.icon("feather", 36) + "</span></span>" +
            "On the Moon there is no air. A hammer and a feather are let go together. Which lands first?</h3>" +
            choices("moon", MOON) +
          "</div>" +
          '<div class="pd-end">' + (locked
            ? '<p class="note">Locked in on ' + new Date(p.lockedAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) + ". You cannot change it now, and that is the point.</p>" +
              '<button type="button" class="btn btn-primary btn-big" id="pd-go">Go to the video</button>'
            : '<button type="button" class="btn btn-primary btn-big" id="pd-lock">Lock in my prediction</button>' +
              '<p class="note" id="pd-need"></p>') +
          "</div>" +
        "</div>" +
      "</div>";
    mark();
  }

  function mark() {
    var locked = !!p.lockedAt;
    root.querySelectorAll("[data-q]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(draft[b.dataset.q]) === b.dataset.v);
      b.disabled = locked;
    });
    var lock = root.querySelector("#pd-lock");
    if (!lock) return;
    var left = !draft.balls + !draft.moon;
    lock.disabled = left > 0;
    root.querySelector("#pd-need").textContent = left === 2 ? "Answer both questions first." : left === 1 ? "One question left." : "You cannot change it after this.";
  }

  root.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.id === "pd-go") return Relearn.go("watch");
    if (b.id === "pd-lock") {
      Relearn.state.prediction = p = { balls: draft.balls, moon: draft.moon, sure: draft.sure, lockedAt: Date.now() };
      Relearn.save();
      return Relearn.go("watch");
    }
    draft[b.dataset.q] = b.dataset.q === "sure" ? Number(b.dataset.v) : b.dataset.v;
    mark();
  });

  // The video's first pause can also lock a prediction, so redraw when that happens.
  document.addEventListener("relearn:change", function () {
    p = Relearn.state.prediction;
    if (p.lockedAt !== shownLock) render();
  });
  render();
})();
