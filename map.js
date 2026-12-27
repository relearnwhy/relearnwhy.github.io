/* The path page: the grade in the URL hash (#g5), drawn from curriculum-data.js. */
(function () {
  var C = window.RelearnCurriculum;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  function lessonsOf(grade) { return [].concat.apply([], grade.units.map(function (u) { return u.lessons || []; })); }
  function stageOf(n) { return C.stages.filter(function (s) { return n >= s.first && n <= s.last; })[0]; }

  var all = [].concat.apply([], C.grades.map(lessonsOf));
  var open = all.filter(function (l) { return C.finished[l.id]; }).length;
  $("count").textContent = open + " of " + all.length + " lessons " + (open === 1 ? "is" : "are") + " open.";

  $("scale").innerHTML = C.stages.map(function (s) {
    return '<div class="stage"><p>' + esc(s.name) + "</p><ol>" + C.grades.slice(s.first - 1, s.last).map(function (g) {
      return '<li><a href="#g' + g.n + '" data-g="' + g.n + '"><span class="sr">Grade </span><span class="g-n">' + g.n +
        '</span><span class="g-title">' + esc(g.title) + "</span></a></li>";
    }).join("") + "</ol></div>";
  }).join("");

  /* "Your place": the same progress test as the home page. */
  var steps = Relearn.STEPS, at = 0;
  while (at < steps.length - 1 && Relearn.done(steps[at])) at++;
  var NAMES = { predict: "Predict", watch: "Watch", lab: "Test it", practice: "Practise", build: "Build" };
  var passed = Relearn.done("practice");
  $("place").innerHTML = '<div><h2 id="place-title" class="eyebrow">Your place</h2>' + (at === 0
    ? "<p>The path starts at grade 1. Lessons open as they are finished and checked. The first finished lesson is in grade 5.</p></div>" +
      '<a class="btn btn-primary" href="falling.html#predict">Open the grade 5 lesson</a>'
    : "<p><b>Do heavy things fall faster?</b> Grade 5. " + (passed ? "You passed this lesson." : "You are on step " + (at + 1) + " of 5: " + NAMES[steps[at]] + ".") +
      '</p></div><a class="btn btn-primary" href="falling.html#' + steps[at] + '">' + (passed ? "Open the lesson again" : "Continue the lesson") + "</a>");
  $("place").hidden = false;

  function row(l) {
    var page = C.finished[l.id];
    var inner = '<span class="q">' + esc(l.q) + (l.build ? ' <span class="build">Build</span>' : "") + "</span>" +
      '<span class="state">' + (page ? "Open" : "Being made") + "</span>";
    return page ? '<li class="is-open"><a href="' + esc(page) + '">' + inner + "</a></li>" : "<li><div>" + inner + "</div></li>";
  }

  /* Grades 7 to 12 run to 200 lessons a page, so their units fold. The first starts open:
     the only lesson that can hold the reader's place today is in grade 5. */
  function unit(u, i, fold) {
    var label = !u.question ? "Course " + u.n : (u.n === "P" ? "" : "Unit " + u.n + " · ") + esc(u.title);
    var h = "<h3>" + esc(u.question || u.title) + "</h3>" + (u.learn ? '<p class="learn">' + esc(u.learn) + "</p>" : "");
    var list = u.lessons ? "<ol>" + u.lessons.map(row).join("") + "</ol>" : '<p class="note">Lesson list being written</p>';
    if (!fold || !u.lessons) return '<article class="panel unit"><p class="panel-title">' + label + "</p>" + h + list + "</article>";
    return '<details class="panel unit fold"' + (i === 0 ? " open" : "") + '><summary><p class="panel-title">' + label +
      '</p><span class="fold-n">' + plural(u.lessons.length, "lesson") + "</span>" + h + "</summary>" + list + "</details>";
  }

  function show(n) {
    var g = C.grades[n - 1], stage = stageOf(n), lessons = lessonsOf(g);
    var kind = g.units[0].question ? "unit" : "course";
    var listed = g.units.filter(function (u) { return u.lessons; }).length;
    $("grade").innerHTML = '<header class="grade-head"><p class="eyebrow">' + esc(stage.name) + " stage</p><h2>Grade " + n + ": " + esc(g.title) + "</h2>" +
      '<p class="lede">By the end of the ' + esc(stage.name) + " stage (grades " + stage.first + " to " + stage.last + ") the learner can " +
      esc(stage.can.charAt(0).toLowerCase() + stage.can.slice(1)) + ".</p>" +
      '<p class="note">' + plural(lessons.length, "lesson") + " in " + (listed === g.units.length ? plural(listed, kind) + "."
        : listed + " of " + plural(g.units.length, kind) + ". The rest are being written.") + "</p></header>" +
      g.units.map(function (u, i) { return unit(u, i, n > 6); }).join("");
    [].forEach.call(document.querySelectorAll("#scale a"), function (a) {
      if (+a.dataset.g !== n) return a.removeAttribute("aria-current");
      a.setAttribute("aria-current", "true");
      var box = $("scale"); // on narrow screens the scale scrolls sideways: keep the selection in view
      box.scrollLeft += a.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - a.offsetWidth) / 2;
    });
    document.title = "Grade " + n + ": " + g.title + " | Relearn Why";
  }

  $("ideas").innerHTML = C.ideas.map(function (text, i) {
    var tagged = [];
    C.grades.forEach(function (g) {
      lessonsOf(g).forEach(function (l) {
        if ((l.ideas || []).indexOf(i + 1) < 0) return;
        var page = C.finished[l.id];
        tagged.push("<li><a class=\"g-link\" href=\"#g" + g.n + '">Grade ' + g.n + "</a> " +
          (page ? '<a href="' + esc(page) + '">' + esc(l.q) + "</a>" : "<span>" + esc(l.q) + "</span>") + "</li>");
      });
    });
    return '<li class="panel"><h3><span class="idea-n">' + (i + 1) + "</span> " + esc(text) + "</h3><ul>" + tagged.join("") + "</ul></li>";
  }).join("");

  $("climb-list").innerHTML = window.RelearnClimbs.map(function (c) {
    return '<li class="panel"><h3><a href="' + esc(c.href) + '">' + esc(c.title) + ": " + esc(c.question) + "</a></h3></li>";
  }).join("");
  $("climbs").hidden = false;

  function fromHash() {
    var m = /^#g(\d+)$/.exec(location.hash);
    return m && C.grades[m[1] - 1] ? +m[1] : 0;
  }
  window.addEventListener("hashchange", function () {
    var n = fromHash();
    if (!n) return;
    show(n);
    if ($("grade").getBoundingClientRect().top < 0) $("grade").scrollIntoView();
  });
  show(fromHash() || (at > 0 ? 5 : 1));
  if (location.hash === "#climbs") $("climbs").scrollIntoView();
})();
