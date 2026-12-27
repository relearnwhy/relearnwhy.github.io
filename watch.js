/* Step 2: a video player that stops and asks the learner to do things. */
(function () {
  var L = window.RELEARN_LESSON, D = L.duration, root = document.getElementById("watch-root");
  var W = Relearn.state.watch;

  function fmt(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
  function pct(t) { return (t / D * 100) + "%"; }
  function end(i) { return i + 1 < L.chapters.length ? L.chapters[i + 1].start : D; }
  function chapterAt(t) { var i = L.chapters.length - 1; while (i > 0 && t < L.chapters[i].start) i--; return i; }

  function icon(d) { return '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>"; }
  var PLAY = icon('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>');
  var PAUSE = icon('<path d="M8 5v14M16 5v14" stroke-width="3.5"/>');
  var SOUND = icon('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>');
  var MUTED = icon('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>');
  var FULL = icon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>');

  var cueIndex = 0;
  var transcript = L.chapters.map(function (c) {
    return '<h4>' + c.title + "</h4><ol>" + L.cues.filter(function (q) { return q.ch === c.n; }).map(function (q) {
      return '<li><button type="button" class="tr-line" data-t="' + q.t + '" data-i="' + cueIndex++ + '">' + q.text + "</button></li>";
    }).join("") + "</ol>";
  }).join("");

  root.innerHTML =
    '<div class="wt">' +
      '<div class="wt-main">' +
        '<div class="player" tabindex="-1" role="region" aria-label="Lesson video">' +
          '<div class="pl-stage">' +
            '<video src="lesson.mp4" poster="poster.jpg" preload="metadata" playsinline></video>' +
            '<p class="pl-caption" hidden><span></span></p>' +
            '<div class="pl-overlay" hidden></div>' +
            '<p class="pl-error" role="alert" hidden>The video could not be loaded.</p>' +
          "</div>" +
          '<div class="pl-bar">' +
            '<div class="pl-seek" role="slider" tabindex="0" aria-label="Position in the video" aria-valuemin="0" aria-valuemax="' + Math.floor(D) + '">' +
              L.chapters.map(function (c, i) { return '<span class="pl-seg" style="left:' + pct(c.start) + ";width:calc(" + pct(end(i) - c.start) + ' - 3px)"><i></i></span>'; }).join("") +
              L.pauses.map(function (p) { return '<span class="pl-diamond" style="left:' + pct(p.t) + '" data-id="' + p.id + '"></span>'; }).join("") +
              '<span class="pl-head"></span><span class="pl-tip" hidden></span>' +
            "</div>" +
            '<div class="pl-row">' +
              '<button type="button" class="btn pl-icon" data-act="play" aria-label="Play">' + PLAY + "</button>" +
              '<span class="pl-time num"><b>0:00</b> / ' + fmt(D) + "</span>" +
              '<button type="button" class="btn btn-quiet pl-icon pl-push" data-act="mute" aria-label="Mute" aria-pressed="false">' + SOUND + "</button>" +
              '<button type="button" class="btn btn-quiet pl-icon" data-act="full" aria-label="Full screen">' + FULL + "</button>" +
            "</div>" +
            '<div class="pl-row pl-options">' +
              '<div class="pl-group" role="group" aria-label="Speed">' +
                [0.75, 1, 1.25, 1.5].map(function (r) { return '<button type="button" class="chip num" data-rate="' + r + '" aria-pressed="' + (r === 1) + '">' + r + "x</button>"; }).join("") +
              "</div>" +
              '<div class="pl-group">' +
                '<button type="button" class="chip" data-act="stops" aria-pressed="true"><span class="pl-mini" aria-hidden="true"></span>Stop at questions</button>' +
                '<button type="button" class="chip" data-act="captions" aria-pressed="false">Captions</button>' +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="wt-result panel" hidden></div>' +
      "</div>" +
      '<div class="wt-side">' +
        '<section class="panel wt-chapters" aria-labelledby="wt-ch"><h3 class="panel-title" id="wt-ch">Chapters</h3><ol>' +
          L.chapters.map(function (c) {
            return '<li><button type="button" class="ch-row" data-t="' + c.start + '"><span class="ch-n num">' + c.n + '</span><span class="ch-title">' + c.title +
              '</span><span class="ch-tick" aria-hidden="true">✓</span><span class="sr ch-seen"></span><span class="ch-time num">' + fmt(c.start) + '</span><i class="ch-fill"></i></button></li>';
          }).join("") +
        "</ol></section>" +
        '<section class="panel wt-transcript" aria-labelledby="wt-tr"><h3 class="panel-title" id="wt-tr">Transcript</h3><div class="tr-box">' + transcript + "</div></section>" +
      "</div>" +
    "</div>";

  function $(s) { return root.querySelector(s); }
  function $$(s) { return root.querySelectorAll(s); }
  var player = $(".player"), video = $("video"), overlay = $(".pl-overlay"), seek = $(".pl-seek"), tip = $(".pl-tip");
  var caption = $(".pl-caption"), box = $(".tr-box"), result = $(".wt-result"), playBtn = $('[data-act="play"]');
  var segs = $$(".pl-seg i"), rows = $$(".ch-row"), lines = $$(".tr-line");

  var last = 0, fired = {}, stops = true, captions = false, cue = -1, raf = 0, lastSave = 0, dragging = false, boxHeld = false, boxTouched = 0;

  /* ---- playback ------------------------------------------------------------------------------- */
  function cardOpen() { return !overlay.hidden; }
  function play() { var r = video.play(); if (r) r.catch(function () { /* blocked or not loaded: the button stays on Play */ }); }
  function toggle() {
    if (cardOpen()) return closeCard(true);
    if (video.paused) play(); else video.pause();
  }
  function seekTo(t) {
    if (cardOpen()) closeCard(false);
    t = Math.min(D, Math.max(0, t));
    video.currentTime = t;
    last = t;
    L.pauses.forEach(function (p) { if (t < p.t) delete fired[p.id]; });
    paint(t);
  }

  function tick() {
    var now = video.currentTime;
    if (!video.seeking && !video.paused && stops) {
      for (var i = 0; i < L.pauses.length; i++) {
        var p = L.pauses[i];
        if (!fired[p.id] && last < p.t && now >= p.t && now - last < 2) { fired[p.id] = true; video.pause(); openCard(p.id); break; }
      }
    }
    if (!video.seeking) last = now;
    paint(now);
    progress(now);
  }
  function loop() { tick(); if (!video.paused) raf = requestAnimationFrame(loop); }

  function progress(now) {
    if (now > W.furthest) W.furthest = now;
    var done = !W.done && W.furthest >= D - 8;
    if (done) W.done = true;
    if (done || (W.furthest - lastSave >= 1 && Date.now() - (progress.at || 0) >= 5000)) store();
  }
  function store() {
    progress.at = Date.now();
    lastSave = W.furthest;
    Relearn.save();
  }

  function paint(now) {
    var at = chapterAt(now);
    $(".pl-time b").textContent = fmt(now);
    $(".pl-head").style.left = pct(now);
    seek.setAttribute("aria-valuenow", Math.floor(now));
    seek.setAttribute("aria-valuetext", fmt(now) + " of " + fmt(D) + ", " + L.chapters[at].title);
    L.chapters.forEach(function (c, i) {
      var f = Math.min(1, Math.max(0, (now - c.start) / (end(i) - c.start)));
      segs[i].style.width = f * 100 + "%";
      var seen = W.done || W.furthest >= end(i) - 0.5;
      rows[i].classList.toggle("is-seen", seen);
      rows[i].querySelector(".ch-seen").textContent = seen ? "watched" : "";
      if (i === at) { rows[i].setAttribute("aria-current", "true"); rows[i].querySelector(".ch-fill").style.width = f * 100 + "%"; }
      else rows[i].removeAttribute("aria-current");
    });

    var i = L.cues.length - 1;
    while (i >= 0 && L.cues[i].t > now + 0.01) i--;
    var spoken = captions && i >= 0 && now < L.cues[i].end;
    caption.hidden = !spoken;
    if (spoken) caption.firstChild.textContent = L.cues[i].text;
    if (i !== cue) {
      if (lines[cue]) lines[cue].removeAttribute("aria-current");
      cue = i;
      if (lines[cue]) { lines[cue].setAttribute("aria-current", "true"); follow(); }
    }
  }

  // Scrolls only the transcript box, and leaves it alone while the learner is using it.
  function follow() {
    if (!lines[cue] || boxHeld || Date.now() - boxTouched < 4000 || !box.clientHeight) return;
    var line = lines[cue].getBoundingClientRect(), frame = box.getBoundingClientRect();
    box.scrollTo({
      top: box.scrollTop + line.top - frame.top - (box.clientHeight - line.height) / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
  }
  box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") boxHeld = true; });
  box.addEventListener("pointerleave", function () { boxHeld = false; });
  ["wheel", "touchmove", "pointerdown", "keydown"].forEach(function (n) {
    box.addEventListener(n, function () { boxTouched = Date.now(); }, { passive: true });
  });

  video.addEventListener("play", function () {
    playBtn.innerHTML = PAUSE; playBtn.setAttribute("aria-label", "Pause");
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  });
  video.addEventListener("pause", function () {
    playBtn.innerHTML = PLAY; playBtn.setAttribute("aria-label", "Play");
    if (W.furthest > lastSave) store();
  });
  video.addEventListener("timeupdate", tick); // also covers background tabs, where animation frames stop
  video.addEventListener("seeking", function () {
    last = video.currentTime;
    L.pauses.forEach(function (p) { if (last < p.t) delete fired[p.id]; });
  });
  video.addEventListener("ended", function () { W.done = true; store(); showResult(); });
  video.addEventListener("error", function () { $(".pl-error").hidden = false; });
  video.addEventListener("click", function () { player.focus({ preventScroll: true }); toggle(); });

  /* ---- progress bar ----------------------------------------------------------------------------- */
  function timeAt(e) {
    var r = seek.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * D;
  }
  function showTip(t) {
    tip.hidden = false;
    tip.textContent = L.chapters[chapterAt(t)].title + " · " + fmt(t);
    var w = seek.clientWidth, half = tip.offsetWidth / 2;
    tip.style.left = Math.min(w - half, Math.max(half, t / D * w)) + "px";
  }
  seek.addEventListener("pointerdown", function (e) { dragging = true; seek.setPointerCapture(e.pointerId); seekTo(timeAt(e)); });
  seek.addEventListener("pointermove", function (e) { var t = timeAt(e); showTip(t); if (dragging) seekTo(t); });
  seek.addEventListener("pointerup", function () { dragging = false; });
  seek.addEventListener("pointercancel", function () { dragging = false; tip.hidden = true; });
  seek.addEventListener("pointerleave", function () { tip.hidden = true; });

  /* ---- controls and keys ------------------------------------------------------------------------ */
  function press(btn, on) { btn.setAttribute("aria-pressed", on); }
  function mute() {
    video.muted = !video.muted;
    var b = $('[data-act="mute"]');
    b.innerHTML = video.muted ? MUTED : SOUND;
    press(b, video.muted);
  }
  function full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (player.requestFullscreen) player.requestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); // iPhone has no element full screen
  }
  document.addEventListener("fullscreenchange", function () {
    $('[data-act="full"]').setAttribute("aria-label", document.fullscreenElement ? "Leave full screen" : "Full screen");
  });

  root.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var act = b.dataset.act;
    if (act === "play") toggle();
    else if (act === "mute") mute();
    else if (act === "full") full();
    else if (act === "stops") { stops = !stops; press(b, stops); seek.classList.toggle("is-nostop", !stops); }
    else if (act === "captions") { captions = !captions; press(b, captions); paint(video.currentTime); }
    else if (act === "lab") Relearn.go("lab");
    else if (b.dataset.rate) {
      video.playbackRate = video.defaultPlaybackRate = Number(b.dataset.rate);
      $$("[data-rate]").forEach(function (r) { press(r, r === b); });
    } else if (b.dataset.t) {
      boxTouched = 0;
      seekTo(Number(b.dataset.t));
      play();
    }
  });

  player.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.toLowerCase(), tag = e.target.tagName;
    if (cardOpen() && k === "escape") { e.preventDefault(); return closeCard(true); }
    if (tag === "INPUT") return;
    var onSlider = e.target === seek, t = video.currentTime;
    if (k === "k" || (k === " " && tag !== "BUTTON")) { if (!cardOpen()) toggle(); }
    else if (k === "m") mute();
    else if (k === "f") full();
    else if (cardOpen()) return;
    else if (k === "arrowleft" || (onSlider && k === "arrowdown")) seekTo(t - 5);
    else if (k === "arrowright" || (onSlider && k === "arrowup")) seekTo(t + 5);
    else if (onSlider && k === "home") seekTo(0);
    else if (onSlider && k === "end") seekTo(D);
    else return;
    e.preventDefault();
  });

  /* ---- question cards --------------------------------------------------------------------------- */
  var BALLS = { A: "The bowling ball hits first", B: "The tennis ball hits first", C: "They land together" };
  var SURE = { 1: "Just a guess", 2: "Fairly sure", 3: "Certain" };

  function button(label, value, cls) { return '<button type="button" class="btn ' + (cls || "") + '" data-v="' + value + '">' + label + "</button>"; }
  var CONTINUE = button("Continue", "continue", "btn-primary");

  function openCard(id) {
    var p = Relearn.state.prediction, body;
    if (id === "predict") {
      body = p.lockedAt
        ? '<h3>You said: ' + BALLS[p.balls].toLowerCase() + ". " + SURE[p.sure] + '.</h3><p>Hold that thought.</p><div class="card-actions">' + CONTINUE + "</div>"
        : '<h3>Before you see it: which hits the ground first?</h3><div class="card-actions">' +
          button("The bowling ball", "A") + button("The tennis ball", "B") + button("They land together", "C") + "</div>";
    } else if (id === "bottles") {
      body = "<h3>Try it now if you can</h3><p>Two bottles the same shape, one full, one half full. Drop them together onto something soft and listen.</p>" +
        '<div class="card-actions">' + button("I heard one thud", "one") + button("I heard two", "two") + button("I can't try it now", "skipped", "btn-quiet") + "</div>";
    } else if (id === "paper") {
      body = "<h3>Try it</h3><p>Two sheets of paper, one crumpled into a ball. Drop them together.</p>" +
        '<div class="card-actions card-grid">' + button("The ball landed first", "ball") + button("The flat sheet landed first", "flat") +
        button("They landed together", "together") + button("I can't try it now", "skipped", "btn-quiet") + "</div>";
    } else {
      body = '<h3 id="yt-q">A bowling ball and a marble fall for 3 seconds. Ignore the air. How fast is each one going?</h3>' +
        '<form class="card-answer" novalidate><input type="number" step="any" inputmode="decimal" aria-label="Speed in metres per second"><span>m/s</span>' +
        '<button type="submit" class="btn btn-primary">Check</button></form><p class="card-feedback" role="status"></p><div class="card-actions card-after"></div>';
    }
    overlay.innerHTML = '<div class="card panel" role="dialog" aria-label="Question from the video" data-id="' + id + '">' + body + "</div>";
    overlay.hidden = false;
    caption.classList.add("is-covered");
    var first = overlay.querySelector("input, button");
    first.focus({ preventScroll: true });
  }

  function closeCard(resume) {
    var had = overlay.contains(document.activeElement);
    overlay.hidden = true;
    overlay.innerHTML = "";
    caption.classList.remove("is-covered");
    if (had) player.focus({ preventScroll: true });
    if (resume) play();
  }

  overlay.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-v]");
    if (!b) return;
    var v = b.dataset.v, id = overlay.firstChild.dataset.id;
    if (v !== "continue") {
      if (id === "predict") {
        Object.assign(Relearn.state.prediction, { balls: v, lockedAt: Date.now() });
      } else W.answers[id] = v;
      Relearn.save();
    }
    closeCard(true);
  });

  var tries = 0;
  overlay.addEventListener("submit", function (e) {
    e.preventDefault();
    var input = overlay.querySelector("input"), say = overlay.querySelector(".card-feedback");
    if (input.value === "") { say.textContent = "Type a number first."; return input.focus(); }
    var v = Number(input.value), right = v >= 29 && v <= 30;
    tries++;
    W.answers.yourturn = { value: v, right: right };
    Relearn.save();
    say.className = "card-feedback " + (right ? "is-right" : "is-wrong");
    if (!right && tries < 2) {
      say.textContent = "Speed gained is g times the time. g is about 9.8.";
      input.select();
      return;
    }
    tries = 0;
    say.textContent = right ? "Right. And it is the same for both." : "Watch the next part for the working.";
    input.readOnly = true;
    overlay.querySelector('[type="submit"]').disabled = true;
    overlay.querySelector(".card-after").innerHTML = CONTINUE;
    overlay.querySelector('[data-v="continue"]').focus({ preventScroll: true });
  });

  /* ---- result ----------------------------------------------------------------------------------- */
  function showResult() {
    var M = window.RelearnModel, heavy = M.path("bowling", 2), light = M.path("tennis", 2);
    var n = heavy.t.length - 1;
    var gap = ((2 - light.y[n]) * 100).toFixed(1), ms = Math.round((light.t[light.t.length - 1] - heavy.t[n]) * 1000);
    var said = Relearn.state.prediction.balls;
    result.innerHTML =
      '<h3>' + (said ? "You predicted: " + BALLS[said].toLowerCase() + "." : "You did not make a prediction.") + "</h3>" +
      "<p>What happened: they land together as near as the eye can tell. The tennis ball finishes " + gap + " cm behind, " + ms + " thousandths of a second later, because of the air.</p>" +
      (said ? '<p class="note">' + (said === "C" ? "You were right." : "Most people say the same. That is why it took two thousand years to get this right.") + "</p>" : "") +
      '<button type="button" class="btn btn-primary" data-act="lab">Next: test it yourself</button>';
    result.hidden = false;
  }

  /* ---- the rest of the lesson ------------------------------------------------------------------- */
  document.addEventListener("relearn:step", function (e) { if (e.detail.from === "watch") video.pause(); });
  document.addEventListener("relearn:seek", function (e) { seekTo(e.detail.t); play(); });
  document.addEventListener("relearn:change", function () { if (W.done && result.hidden) showResult(); });

  if (W.done) showResult();
  paint(0);
})();
