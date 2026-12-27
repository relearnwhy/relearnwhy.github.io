/* Step 5: what the learner found, the question to carry, and the next build. Redrawn on every change. */
(function () {
  var root = document.getElementById("build-root");
  var SAID = { A: "The bowling ball lands first", B: "The tennis ball lands first", C: "They land together" };
  var SURE = { 1: "You said you were guessing.", 2: "You said you were fairly sure.", 3: "You said you were certain." };

  // How far behind the tennis ball is when the bowling ball lands, from a 2 m drop.
  var tFall = RelearnModel.path("bowling", 2);
  var tennis = RelearnModel.path("tennis", 2);
  var gap = ((2 - tennis.y[tFall.t.length - 1]) * 100).toFixed(1);
  var pull = Math.round(RelearnModel.OBJECTS.bowling[0] / RelearnModel.OBJECTS.tennis[0] / 10) * 10;

  function card(title, body) {
    return '<article class="panel bd-card"><h3 class="panel-title">' + title + "</h3>" + body + "</article>";
  }

  function render() {
    var s = Relearn.state, p = s.prediction, pr = s.practice;
    var missions = Object.keys(s.lab.missions).length;

    var prediction = SAID[p.balls]
      ? '<p class="bd-big">' + SAID[p.balls] + '</p><p class="note">' + (SURE[p.sure] || "") + "</p>" +
        "<p>What happened: they land together as near as the eye can tell. The tennis ball finishes " + gap + "\u00a0cm behind because of the air.</p>" +
        '<p class="bd-verdict' + (p.balls === "C" ? " is-right" : "") + '">' + (p.balls === "C" ? "You were right." : "Most people say the same.") + "</p>"
      : '<p>You did not make a prediction.</p><a class="bd-link" href="#predict">Make a prediction</a>';

    var passedOn = pr.passed && new Date(pr.passedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

    var next = pr.passed
      ? '<div class="bd-next-body"><div><h4>What to gather</h4><ul class="bd-gather">' +
          "<li>A phone that can film in slow motion</li><li>A metre stick or tape measure</li><li>A ball</li><li>A plain wall</li></ul></div>" +
          '<div><h4>What you will do</h4><ol class="bd-steps">' +
          "<li>Stand the stick against the wall.</li><li>Film the ball falling beside it.</li><li>Step through the film frame by frame and read off the height.</li></ol></div></div>" +
          '<p class="note">This lesson is not published yet.</p>'
      : '<p>Pass the practice to unlock this.</p><a class="btn" href="#practice">Go to the practice</a>';

    root.className = "bd";
    root.innerHTML =
      '<section aria-label="What you found"><h3 class="bd-heading">What you found</h3><div class="bd-found">' +
        card("Your prediction", prediction) +
        card("Your experiments", '<p class="readout"><b>' + missions + " of 5 done</b></p>" +
          '<div class="bd-meter" aria-hidden="true">' + [0, 1, 2, 3, 4].map(function (i) { return "<i" + (i < missions ? ' class="is-on"' : "") + "></i>"; }).join("") + "</div>" +
          '<a class="bd-link" href="#lab">Back to the lab</a>') +
        card("Your practice", '<p class="readout"><b>' + pr.best + " of 8</b><span>best score, right first time</span></p>" +
          '<p class="bd-verdict' + (pr.passed ? " is-right" : "") + '">' + (pr.passed ? "Passed on " + passedOn : "Not passed yet") + "</p>" +
          '<a class="bd-link" href="#practice">Go to the practice</a>') +
      "</div></section>" +

      '<section class="bd-question"><h3 class="panel-title">The question to carry with you</h3>' +
        '<p class="bd-ask">Earth pulls about ' + pull + " times harder on the bowling ball. So why doesn't it win?</p>" +
        '<p class="note">The answer is the start of the next unit.</p></section>' +

      '<section class="panel bd-next' + (pr.passed ? "" : " is-locked") + '">' +
        '<p class="panel-title">' + (pr.passed ? "Unlocked" : "Locked") + "</p>" +
        "<h3>Next lesson: measure g yourself</h3>" + next + "</section>" +

      '<div class="bd-reset"><button type="button" class="btn btn-quiet" data-act="ask">Start this lesson again</button>' +
        '<div class="bd-confirm" hidden><p id="bd-confirm-q">Clear your answers and progress for this lesson?</p>' +
        '<button type="button" class="btn" data-act="yes" aria-describedby="bd-confirm-q">Yes, clear them</button>' +
        '<button type="button" class="btn btn-primary" data-act="keep" aria-describedby="bd-confirm-q">Keep them</button></div>' +
        '<p class="sr" role="status"></p></div>';
  }

  root.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "yes") return Relearn.reset();
    var asking = b.dataset.act === "ask";
    var ask = root.querySelector('[data-act="ask"]'), row = root.querySelector(".bd-confirm");
    ask.hidden = asking;
    row.hidden = !asking;
    root.querySelector('[role="status"]').textContent = asking ? "Clear your answers and progress for this lesson?" : "Kept.";
    (asking ? row.querySelector('[data-act="keep"]') : ask).focus();
    if (asking) row.scrollIntoView({ block: "nearest" });
  });

  document.addEventListener("relearn:change", render);
  render();
})();
