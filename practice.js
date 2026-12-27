/* Step 4: eight questions, one at a time. Only first-time-right answers count. */
(function () {
  var root = document.getElementById("practice-root");
  var state = Relearn.state.practice;
  var PASS = 7, G = 9.8, LETTERS = "ABCD";

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function fmt(n) { return String(Math.round(n * 100) / 100); }

  function num(text, unit, answer, slack, chapter, hint, why) {
    return { text: text, unit: unit, answer: answer, slack: slack, chapter: chapter, hint: hint, why: why };
  }
  function choice(text, options, correct, chapter, hint, why) {
    return { text: text, options: options, correct: correct, chapter: chapter, hint: hint, why: why };
  }

  function makeSet() {
    var t2 = pick([2, 3, 4, 5, 6]), rocks = pick([[2, 20], [1, 50], [5, 10]]), t7 = pick([2, 3, 4, 5, 6]);
    var v7 = (G * t7).toFixed(1), g8 = pick([2, 4, 5, 8]), t8 = pick([1.5, 2.5, 3, 4]);
    return [
      num("A ball is in free fall. How much speed does it gain each second?", "m/s", G, 0.1, 4,
        "It is the slope of the speed graph for free fall on Earth, the number we call g.",
        "In free fall the speed grows by about 9.8 m/s every second. That number is g."),
      num("A stone falls freely for " + t2 + " seconds. How fast is it going?", "m/s", G * t2, G * t2 * 0.01, 5,
        "Start with the speed it gains in one second, then count the seconds.",
        "Speed gained is g times the time: 9.8 × " + t2 + " = " + fmt(G * t2) + " m/s."),
      choice("A " + rocks[0] + " kg rock and a " + rocks[1] + " kg rock are dropped together where there is no air. Which lands first?",
        ["The " + rocks[1] + " kg rock", "The " + rocks[0] + " kg rock", "They land together"], 2, 3,
        "Think about Galileo's two stones tied together.",
        "With no air, mass makes no difference. If heavier fell faster, two stones tied together would have to fall both faster and slower, which cannot be."),
      choice("On a speed-against-time graph, a ball falling on the Moon makes a straight line. Compared with the same ball on Earth, the Moon's line is...",
        ["Steeper, because the Moon is smaller", "Shallower, because g is smaller there", "The same, because mass makes no difference", "Curved, because there is no air"], 1, 4,
        "The slope is the speed gained each second. What sets that on the Moon?",
        "The slope of the line is g. Gravity is weaker on the Moon, about 1.6 m/s every second, so the line rises less steeply."),
      choice("A flat sheet of paper falls slower than the same sheet crumpled into a ball. What changed?",
        ["Its mass", "The pull of gravity on it", "The air resistance on it"], 2, 6,
        "Crumpling adds nothing and takes nothing away. Only the shape is different.",
        "The mass and the pull of gravity stayed the same. The flat sheet has to push more air aside, so it is held back more."),
      choice("A friend says: a parachutist falls slower than a stone, so light things fall slower. Which reply shows what is wrong?",
        ["\"The parachutist is heavier than the stone, so that cannot be right.\"",
          "\"The parachute catches a lot of air. Mass is not the cause. With no air they would fall together.\"",
          "\"Gravity is weaker higher up, where parachutists are.\"",
          "\"The stone is denser, and dense things fall faster.\""], 1, 6,
        "Picture the same two falling where there is no air.",
        "The parachute raises the air resistance. Take the air away and the parachutist and the stone fall together."),
      num("Something falls freely and reaches " + v7 + " m/s. For how long has it been falling?", "s", t7, t7 * 0.02, 5,
        "Each second adds the same amount of speed. How many of those fit into the speed reached?",
        "Time is speed divided by g: " + v7 + " ÷ 9.8 = " + t7 + " s."),
      num("On a planet where g is " + g8 + " m/s every second, how fast is a dropped tool going after " + t8 + " seconds?", "m/s", g8 * t8, g8 * t8 * 0.01, 5,
        "The method is the same as on Earth. Only the speed gained each second changes.",
        "Speed gained is g times the time on any planet: " + g8 + " × " + t8 + " = " + fmt(g8 * t8) + " m/s.")
    ];
  }

  function earlier() {
    var car = pick([[150, 10], [240, 12], [90, 6]]), v = car[0] / car[1];
    return [
      choice("On a distance-against-time graph, what does a steeper line tell you?",
        ["It is moving faster", "It has gone further", "It is heavier", "It is slowing down"], 0, 0,
        "Steeper means more of one thing for each second. Which thing is on the upright axis?",
        "A steeper line covers more distance each second, so it is moving faster."),
      num("A car goes " + car[0] + " metres in " + car[1] + " seconds at a steady speed. What is its speed?", "m/s", v, v * 0.01, 0,
        "Speed is how far it goes in one second.",
        "Speed is distance divided by time: " + car[0] + " ÷ " + car[1] + " = " + v + " m/s.")
    ];
  }

  /* Returns the typed number, or NaN. Accepts a comma as the decimal mark. */
  function parse(s) { s = s.trim().replace(",", "."); return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN; }
  function close(q, x) { return Math.abs(x - q.answer) <= q.slack + 1e-9; }

  makeSet().concat(earlier()).forEach(function (q) {
    console.assert(q.options ? q.options[q.correct] : close(q, parse(fmt(q.answer))) && !close(q, q.answer * 1.1), "bad question", q);
  });

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(cls, text, onClick) {
    var b = el("button", cls, text);
    b.type = "button";
    if (onClick) b.addEventListener("click", onClick);
    return b;
  }

  var live = el("p", "sr");
  live.setAttribute("role", "status");
  var stage = el("div", "pr-stage");
  root.className = "pr";
  root.append(stage, live);
  function say(text) { live.textContent = text; }

  // Holding Enter must not run through several questions.
  root.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.repeat) e.preventDefault(); });

  var uid = 0;
  /* One question card. opts.onSettled(firstTimeRight); opts.next = {label, go} adds a Next button once settled. */
  function card(q, opts) {
    var id = "pr-q" + (++uid), tries = 0, settled = false, chosen = -1, rejected = null;
    var form = el("form", "panel pr-card");
    form.noValidate = true;
    var title = el("h3", "pr-question", q.text);
    title.id = id;
    var answer = el("div", "pr-answer"), feedback = el("div", "pr-feedback"), actions = el("div", "pr-actions");
    feedback.tabIndex = -1;
    feedback.hidden = true;
    var main = el("button", "btn btn-primary pr-main", "Check");
    main.type = "submit";
    main.disabled = true;
    actions.append(main);
    var input, buttons = [], warn;

    if (q.options) {
      answer.setAttribute("role", "group");
      answer.setAttribute("aria-labelledby", id);
      q.options.forEach(function (text, i) {
        var b = button("choice", undefined, function () {
          if (settled) return;
          chosen = i;
          buttons.forEach(function (o, j) { o.setAttribute("aria-pressed", j === i); });
          main.disabled = false;
        });
        b.setAttribute("aria-pressed", "false");
        b.append(el("span", "choice-key", LETTERS[i]), el("span", "", text));
        b.addEventListener("keydown", function (e) { // Enter on the already chosen answer checks it
          if (e.key === "Enter" && !e.repeat && chosen === i && !settled) { e.preventDefault(); form.requestSubmit(); }
        });
        buttons.push(b);
        answer.append(b);
      });
    } else {
      var row = el("div", "pr-number");
      input = el("input", "num");
      input.type = "text";
      input.inputMode = "decimal";
      input.autocomplete = "off";
      input.setAttribute("aria-labelledby", id + " " + id + "-unit");
      var unit = el("span", "pr-unit", q.unit);
      unit.id = id + "-unit";
      warn = el("p", "note", "Type a number, for example 12.5.");
      warn.hidden = true;
      input.addEventListener("input", function () {
        var x = parse(input.value);
        warn.hidden = !input.value.trim() || !isNaN(x) || input.value.trim() === "-";
        main.disabled = isNaN(x) || x === rejected;
      });
      row.append(input, unit);
      answer.append(row, warn);
    }

    function show(kind, heading, body) {
      feedback.hidden = false;
      feedback.className = "pr-feedback is-" + kind;
      feedback.replaceChildren.apply(feedback, [el("p", "pr-verdict", heading)].concat(body.map(function (t) { return el("p", "", t); })));
      say(heading + ". " + body.join(" "));
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (settled) { if (opts.next) opts.next.go(); return; }
      if (main.disabled) return;
      var right = input ? close(q, parse(input.value)) : chosen === q.correct;
      tries += 1;

      if (!right && tries === 1) {
        show("wrong", "Not quite", ["Hint: " + q.hint, "Try once more."]);
        main.disabled = true;
        if (input) {
          rejected = parse(input.value);
          input.focus();
          input.select();
        } else {
          buttons[chosen].classList.add("is-wrong");
          buttons[chosen].setAttribute("aria-pressed", "false");
          buttons[chosen].disabled = true;
          chosen = -1;
          buttons.filter(function (b) { return !b.disabled; })[0].focus();
        }
        feedback.scrollIntoView({ block: "nearest" });
        return;
      }

      settled = true;
      var body = [q.why];
      if (tries === 2) body.unshift("Correct answer: " + (input ? fmt(q.answer) + " " + q.unit : LETTERS[q.correct] + ". " + q.options[q.correct]));
      show(right ? "right" : "wrong", right ? (tries === 1 ? "Right" : "Right on the second try") : "Not quite", body);
      if (input) {
        input.readOnly = true;
        input.classList.add(right ? "is-right" : "is-wrong");
      } else {
        buttons.forEach(function (b, i) {
          b.disabled = true;
          if (i === q.correct) b.classList.add("is-right");
          else if (i === chosen) b.classList.add("is-wrong");
        });
      }
      if (opts.onSettled) opts.onSettled(right && tries === 1);
      if (opts.next) {
        main.disabled = false;
        main.textContent = opts.next.label;
        main.focus();
      } else {
        actions.remove();
        feedback.focus();
      }
    });

    form.append(title, answer, feedback, actions);
    form.focusFirst = function () { (input || buttons[0]).focus(); };
    return form;
  }

  function attempt(byUser) {
    var set = makeSet(), results = [];

    function question(i, focus) {
      var head = el("div", "pr-progress");
      var dots = el("ol", "pr-dots");
      dots.setAttribute("aria-label", "Progress");
      var items = set.map(function (_, j) {
        var li = el("li");
        li.append(el("span", "sr", ""));
        dots.append(li);
        return li;
      });
      function paint() {
        items.forEach(function (li, j) {
          var s = results[j] === true ? "right" : results[j] === false ? "wrong" : j === i ? "current" : "todo";
          li.className = "is-" + s;
          li.firstChild.textContent = "Question " + (j + 1) + ": " +
            { right: "right first time", wrong: "not right first time", current: "current", todo: "not answered yet" }[s];
        });
      }
      paint();
      head.append(dots, el("p", "pr-count num", "Question " + (i + 1) + " of " + set.length));
      var last = i === set.length - 1;
      var form = card(set[i], {
        onSettled: function (first) {
          results[i] = first;
          paint();
          if (last) record(results);
        },
        next: { label: last ? "See your score" : "Next", go: function () { if (last) result(set, results); else question(i + 1, true); } }
      });
      stage.replaceChildren(head, form);
      if (focus) { form.focusFirst(); say("Question " + (i + 1) + " of " + set.length + ". " + set[i].text); }
    }
    question(0, byUser);
  }

  function score(results) { return results.filter(Boolean).length; }

  function record(results) {
    var n = score(results);
    state.attempts += 1;
    state.best = Math.max(state.best, n);
    if (n >= PASS && !state.passed) { state.passed = true; state.passedAt = Date.now(); }
    Relearn.save();
  }

  function ring(n, total) {
    var C = 2 * Math.PI * 52;
    var box = el("div", "pr-ring" + (n >= PASS ? " is-pass" : ""));
    box.innerHTML = '<svg viewBox="0 0 120 120" width="132" height="132" aria-hidden="true">' +
      '<circle class="pr-ring-track" cx="60" cy="60" r="52"/>' +
      (n ? '<circle class="pr-ring-fill" cx="60" cy="60" r="52" transform="rotate(-90 60 60)" stroke-dasharray="' + (C * n / total) + " " + C + '"/>' : "") +
      '<text x="60" y="62" text-anchor="middle" dominant-baseline="middle">' + n + "/" + total + "</text></svg>";
    return box;
  }

  function resultCard(n, heading, message, buttons) {
    var box = el("div", "panel pr-result");
    var words = el("div", "pr-result-words");
    var h = el("h3", "pr-result-title", heading);
    h.tabIndex = -1;
    words.append(h, el("p", "", message));
    if (buttons.length) {
      var row = el("div", "pr-result-actions");
      row.append.apply(row, buttons);
      words.append(row);
    }
    box.append(ring(n, 8), words);
    return box;
  }

  function extras() {
    var box = el("section", "pr-extras");
    box.append(el("h3", "panel-title", "From earlier lessons"), el("p", "note", "Two quick ones to keep them fresh. They do not count."));
    earlier().forEach(function (q) { box.append(card(q, {})); });
    return box;
  }

  function result(set, results) {
    var n = score(results), passed = n >= PASS;
    var primary = passed
      ? button("btn btn-primary", "See what you found", function () { Relearn.go("build"); })
      : button("btn btn-primary", "Try again with new numbers", function () { attempt(true); });
    var message = passed ? "Passed. The next lesson is unlocked." : "Not yet. Seven right first time is a pass.";
    var box = resultCard(n, n + " of " + set.length + " right first time", message, passed ? [primary] : []);
    stage.replaceChildren(box);

    if (passed) stage.append(extras());
    else {
      var missed = el("section", "pr-missed");
      missed.append(el("h3", "panel-title", "Questions to look at again"));
      var list = el("ul");
      set.forEach(function (q, i) {
        if (results[i]) return;
        var chapter = RELEARN_LESSON.chapters.filter(function (c) { return c.n === q.chapter; })[0];
        var li = el("li", "panel");
        var words = el("div");
        words.append(el("p", "", q.text), el("p", "note", "Question " + (i + 1) + ". Video part: " + chapter.title));
        var watch = button("btn", "Watch that part again", function () { Relearn.seek(chapter.start); });
        watch.setAttribute("aria-label", "Watch that part again: " + chapter.title + ", for question " + (i + 1));
        li.append(words, watch);
        list.append(li);
      });
      missed.append(list, primary);
      stage.append(missed);
    }
    box.querySelector("h3").focus();
    say(n + " of " + set.length + " right first time. " + message);
  }

  if (state.passed) {
    var when = new Date(state.passedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    stage.append(resultCard(state.best, "Passed", "You passed this lesson on " + when + ". Best score: " + state.best + " of 8.",
      [button("btn btn-quiet", "Practise again", function () { attempt(true); })]), extras());
  } else {
    attempt(false);
  }
})();
