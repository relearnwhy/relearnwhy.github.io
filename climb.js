/* A climb page: predict before reading, light the current level, remember the level reached (this browser only). */
(function () {
  var levels = [].slice.call(document.querySelectorAll(".level"));
  var marks = [].slice.call(document.querySelectorAll(".marks a"));
  var KEY = "relearn:climb:" + document.body.dataset.climb;
  var opened = [];
  try { opened = JSON.parse(localStorage.getItem(KEY)).open.filter(function (n) { return n >= 1 && n <= levels.length; }); } catch (e) { opened = []; }

  /* The page arrives fully open; only a running script closes the levels not yet answered. */
  levels.forEach(function (level) {
    var n = +level.dataset.level, button = level.querySelector(".predict button"), body = level.querySelector(".level-body");
    if (opened.indexOf(n) >= 0) return;
    body.hidden = true;
    button.hidden = false;
    button.addEventListener("click", function () {
      body.hidden = false;
      button.hidden = true;
      body.focus({ preventScroll: true }); // keyboard and screen readers carry on into the story
      opened.push(n);
      try { localStorage.setItem(KEY, JSON.stringify({ open: opened })); } catch (e) { /* private mode: keep going unsaved */ }
      light();
    });
  });

  /* "back" from a source may point into a level not answered yet: show it, without counting it as answered. */
  [].forEach.call(document.querySelectorAll(".back"), function (a) {
    a.addEventListener("click", function () {
      var body = document.querySelector(a.getAttribute("href")).closest(".level-body");
      if (!body || !body.hidden) return;
      body.hidden = false;
      body.parentNode.querySelector(".predict button").hidden = true;
    });
  });

  var reached = Math.max.apply(null, [0].concat(opened));
  if (reached > 1) {
    var resume = document.getElementById("resume");
    resume.href = "#level-" + reached;
    resume.textContent = "Continue at level " + reached;
    resume.hidden = false;
  }

  function light() {
    var at = 1;
    levels.forEach(function (l) { if (l.getBoundingClientRect().top <= 200) at = +l.dataset.level; });
    marks.forEach(function (a, i) {
      a.classList.toggle("is-below", i + 1 < at);
      if (i + 1 === at) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
    });
  }
  addEventListener("scroll", light, { passive: true });
  addEventListener("resize", light);
  addEventListener("hashchange", light);
  light();
})();
