/* Step 3, the drop lab: a stage, the controls, a photo finish, a graph, five experiments and the run log. */
(function () {
  var R = Relearn, M = RelearnModel, root = document.getElementById("lab-root");
  if (!root) return;
  var lab = R.state.lab;
  if (!Array.isArray(lab.runs)) lab.runs = [];

  var css = getComputedStyle(document.documentElement);
  function token(n) { return css.getPropertyValue("--" + n).trim(); }
  var C = { bg: token("bg"), surface: token("surface"), surface2: token("surface-2"), ink: token("ink"), muted: token("muted"), amber: token("amber"), blue: token("blue"), green: token("green"), font: token("font") };
  function alpha(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; }
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  var IDS = ["bowling", "tennis", "hammer", "feather", "coin", "paper_flat", "paper_ball"];
  var PLACES = {
    earth: { name: "Earth", g: M.G_EARTH, rho: M.RHO_AIR },
    vacuum: { name: "Earth, air removed", g: M.G_EARTH, rho: 0 },
    moon: { name: "Moon", g: M.G_MOON, rho: 0 }
  };
  // Where each drawing sits inside its 48 x 48 icon [x0, y0, x1, y1], and its real height in metres.
  var BOX = {
    bowling: [3, 3, 45, 45], tennis: [11, 11, 37, 37], hammer: [10, 5, 38, 44], feather: [17.5, 3.5, 32.5, 44.5],
    coin: [12, 12, 36, 36], paper_flat: [5, 20, 43, 25], paper_ball: [11, 11, 41, 39]
  };
  var REAL = { bowling: 0.216, tennis: 0.067, hammer: 0.33, feather: 0.25, coin: 0.024, paper_flat: 0.01, paper_ball: 0.06 };
  var EXPERIMENTS = [
    { id: "balls", title: "Bowling ball and tennis ball on Earth", a: "bowling", b: "tennis", place: "earth" },
    { id: "noair", title: "The same two with the air removed", a: "bowling", b: "tennis", place: "vacuum", finding: "With the air gone they land at exactly the same moment." },
    { id: "moon", title: "Hammer and feather on the Moon", a: "hammer", b: "feather", place: "moon", finding: "Together. Apollo 15 showed this for real in 1971. <a href=\"https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html\" target=\"_blank\" rel=\"noopener\">NASA's film</a>" },
    { id: "paper", title: "Flat paper and crumpled paper", a: "paper_flat", b: "paper_ball", place: "earth", finding: "Same mass, different shape, different fall. It is the air." },
    { id: "feather", title: "Make the feather keep up with the hammer on Earth", a: "hammer", b: "feather", place: "vacuum", finding: "Take the air away and the feather keeps up." }
  ];

  var set = { a: "bowling", b: "tennis", place: "earth", h: 2, slow: false };
  var run = null;      // { p: [pathA, pathB], end: [tA, tB], t: seconds shown, falling: bool }
  var mode = "v";      // graph shows speed "v" or distance "y"
  var cursor = null;   // time picked on the graph after landing
  var frame = 0, active = false;

  function name(id) { return R.THINGS[id].name; }
  function low(id) { return name(id).toLowerCase(); }
  function length(m) { return m >= 1 ? m.toFixed(2) + " m" : (m * 100).toFixed(1) + " cm"; }

  /* ---- Markup ------------------------------------------------------------------------------ */
  function picker(slot, label, cls) {
    return '<div class="lab-field"><p class="lab-pick-title" id="lab-title-' + slot + '"><span class="' + cls + '">' + label + '</span><span class="lab-chosen" id="lab-chosen-' + slot + '"></span></p>' +
      '<div class="lab-picks lab-picks-' + slot + '" role="group" aria-labelledby="lab-title-' + slot + '">' +
      IDS.map(function (id) {
        return '<button type="button" data-slot="' + slot + '" data-thing="' + id + '" aria-label="' + name(id) + '" title="' + name(id) + '">' + R.icon(id, 30) + "</button>";
      }).join("") + "</div></div>";
  }
  function readout(id, label, cls) {
    return '<div class="readout"><b class="' + cls + '" id="lab-' + id + '"></b><span>' + label + "</span></div>";
  }
  root.innerHTML =
    '<div class="lab">' +
    '<div class="lab-left">' +
      '<section class="lab-stage" aria-label="Drop stage">' +
        '<div class="lab-view"><canvas id="lab-canvas" role="img"></canvas><span class="tag">Simulation: what the model predicts</span></div>' +
        '<div class="lab-meters">' + readout("time", "Time", "") + readout("va", "Speed of A", "is-a") + readout("vb", "Speed of B", "is-b") + "</div>" +
      "</section>" +
      '<ul class="lab-notes">' +
        '<li class="note">This is a model. It shows what the idea predicts. Compare it with your own test.</li>' +
        '<li class="note">A real feather also flutters and glides. The model leaves that out.</li>' +
        '<li class="note">Things are not drawn to scale on the main stage.</li>' +
      "</ul>" +
      '<section class="panel lab-photo" aria-labelledby="lab-h-photo">' +
        '<h3 class="panel-title" id="lab-h-photo">Photo finish</h3>' +
        '<div class="lab-photo-body"><canvas id="lab-zoom" role="img" hidden></canvas>' +
        '<div class="lab-result"><p id="lab-status" role="status"></p><dl id="lab-times"></dl></div></div>' +
      "</section>" +
    "</div>" +
    '<div class="lab-right">' +
      '<section class="panel lab-controls" aria-label="Set up the drop">' +
        picker("a", "Thing A", "is-a") + picker("b", "Thing B", "is-b") +
        '<div class="lab-field"><p class="lab-label" id="lab-where">Where</p><div class="seg lab-places" role="group" aria-labelledby="lab-where">' +
          Object.keys(PLACES).map(function (k) { return '<button type="button" data-place="' + k + '">' + PLACES[k].name + "</button>"; }).join("") +
        "</div></div>" +
        '<div class="lab-field"><p class="lab-label lab-between"><label for="lab-height">Drop height</label><output class="num" id="lab-height-out" for="lab-height"></output></p>' +
          '<input type="range" id="lab-height" min="1" max="50" step="1"></div>' +
        '<button type="button" class="chip" id="lab-slow">Slow motion, 10 times slower</button>' +
        '<button type="button" class="btn btn-primary btn-big" id="lab-drop">Drop</button>' +
      "</section>" +
      '<section class="panel lab-experiments" aria-labelledby="lab-h-exp">' +
        '<h3 class="panel-title" id="lab-h-exp">Experiments</h3>' +
        '<p class="note" id="lab-count" role="status"></p>' +
        "<ol>" + EXPERIMENTS.map(function (x) {
          return '<li data-exp="' + x.id + '"><span class="lab-tick" aria-hidden="true"></span><div><p class="lab-exp-title">' + x.title + '<span class="sr lab-exp-state"></span></p><p class="note lab-finding" hidden></p></div>' +
            '<button type="button" class="btn btn-quiet" aria-label="Set it up: ' + x.title + '">Set it up</button></li>';
        }).join("") + "</ol>" +
      "</section>" +
    "</div>" +
    '<section class="panel lab-graph" aria-labelledby="lab-h-graph">' +
      '<div class="lab-head"><h3 class="panel-title" id="lab-h-graph">Graph</h3>' +
        '<div class="seg" role="group" aria-label="What the graph shows"><button type="button" data-mode="v">Speed</button><button type="button" data-mode="y">Distance fallen</button></div></div>' +
      '<p class="lab-legend"><span><i class="lab-key-a"></i><span id="lab-leg-a"></span></span><span><i class="lab-key-b"></i><span id="lab-leg-b"></span></span></p>' +
      '<canvas id="lab-plot" role="img"></canvas>' +
      '<div class="lab-scrub" hidden><label for="lab-scrub" class="note">Read the graph at a time</label><input type="range" id="lab-scrub" min="0" max="1000" step="1"><p class="num" id="lab-at"></p></div>' +
    "</section>" +
    '<section class="panel lab-runs" aria-labelledby="lab-h-runs">' +
      '<div class="lab-head"><h3 class="panel-title" id="lab-h-runs">Your runs</h3><button type="button" class="btn btn-quiet" id="lab-clear">Clear</button></div>' +
      '<div class="lab-scroll" tabindex="0" role="region" aria-labelledby="lab-h-runs"><table><thead><tr><th>A</th><th>B</th><th>Where</th><th>Height</th><th>Time A</th><th>Time B</th><th>Gap</th></tr></thead><tbody></tbody></table></div>' +
      '<p class="note" id="lab-empty">No drops yet.</p>' +
    "</section>" +
    "</div>";

  function $(s) { return root.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(root.querySelectorAll(s)); }
  var stage = $("#lab-canvas"), zoom = $("#lab-zoom"), plot = $("#lab-plot");
  var dropBtn = $("#lab-drop"), heightIn = $("#lab-height"), scrub = $("#lab-scrub");

  /* ---- Canvas helpers ---------------------------------------------------------------------- */
  function fit(canvas) { // size the backing store to the box it is shown in; null while hidden
    var w = canvas.clientWidth, h = canvas.clientHeight, d = window.devicePixelRatio || 1;
    if (!w || !h) return null;
    var pw = Math.round(w * d), ph = Math.round(h * d);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { c: ctx, w: w, h: h };
  }
  function line(c, x1, y1, x2, y2, colour, width, dash) {
    c.strokeStyle = colour; c.lineWidth = width || 1; c.setLineDash(dash || []);
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]);
  }
  function text(c, s, x, y, colour, size, align, weight) {
    c.fillStyle = colour; c.font = (weight || 400) + " " + (size || 12) + "px " + C.font;
    c.textAlign = align || "left"; c.textBaseline = "middle"; c.fillText(s, x, y);
  }
  function nice(range, most) { // a 1, 2 or 5 step giving at most `most` intervals
    var p = Math.pow(10, Math.floor(Math.log10(range / most)));
    return [1, 2, 5, 10].map(function (m) { return m * p; }).filter(function (s) { return range / s <= most + 1e-9; })[0];
  }
  function tickLabel(v, step) { return v.toFixed(Math.max(0, -Math.floor(Math.log10(step) + 1e-9))); }
  function at(path, t) { return Math.min(Math.round(t / M.DT), path.t.length - 1); }

  /* ---- Stage ------------------------------------------------------------------------------- */
  var SPECKS = [];
  for (var i = 0; i < 46; i++) SPECKS.push([(i * 0.618034) % 1, (i * 0.754877) % 1, 0.8 + (i % 3) * 0.5]);

  function drawStage(now) {
    var f = fit(stage);
    if (!f) return;
    var c = f.c, W = f.w, H = f.h;
    var S = Math.max(44, Math.min(64, W * 0.12)); // size of one icon box
    var left = 52, floor = H - 58, top = 46 + S;
    var cx = [left + (W - left) * 0.3, left + (W - left) * 0.72];

    if (set.place === "moon") {
      for (var s = 0; s < 34; s++) { c.fillStyle = alpha(C.ink, s % 5 ? 0.28 : 0.65); c.fillRect((s * 0.618034 % 1) * W, (s * 0.414214 % 1) * (floor - 30), s % 7 ? 1.2 : 2, s % 7 ? 1.2 : 2); }
      c.fillStyle = alpha(C.muted, 0.42); c.fillRect(0, floor, W, H - floor);
      c.fillStyle = alpha(C.bg, 0.28);
      [[0.09, 9, 16], [0.47, 44, 10], [0.55, 14, 22], [0.93, 34, 14]].forEach(function (k) { c.beginPath(); c.ellipse(k[0] * W, floor + k[1], k[2], k[2] / 4, 0, 0, 7); c.fill(); });
    } else {
      c.fillStyle = alpha(C.ink, 0.05); c.fillRect(0, floor, W, H - floor);
    }
    line(c, left - 8, floor + 0.5, W, floor + 0.5, alpha(C.ink, 0.4), 1.5);

    if (set.place === "earth") { // specks stand for air
      var drift = still.matches ? 0 : (now || 0) / 1000;
      c.fillStyle = alpha(C.ink, 0.2);
      SPECKS.forEach(function (p, n) {
        var x = left + ((p[0] * (W - left) + drift * (3 + n % 4) + Math.sin(drift / 3 + n) * 6) % (W - left));
        c.beginPath(); c.arc(x, 40 + p[1] * (floor - 48) + Math.sin(drift / 2 + n * 2) * 4, p[2], 0, 7); c.fill();
      });
    } else if (set.place === "vacuum") { // glass chamber
      var gx = left + 8, gw = W - gx - 10, gy = 36;
      c.strokeStyle = alpha(C.ink, 0.34); c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(gx, floor); c.lineTo(gx, gy + 34); c.quadraticCurveTo(gx, gy, gx + 34, gy); c.lineTo(gx + gw - 34, gy); c.quadraticCurveTo(gx + gw, gy, gx + gw, gy + 34); c.lineTo(gx + gw, floor); c.stroke();
      line(c, gx + 9, gy + 40, gx + 9, floor - 40, alpha(C.ink, 0.1), 4);
      c.fillStyle = alpha(C.ink, 0.22); c.fillRect(gx - 5, floor - 4, gw + 10, 4);
    }

    // height scale
    var h = set.h, step = nice(h, 5), span = floor - top;
    function yOf(m) { return floor - (m / h) * span; }
    line(c, left - 8, top, left - 8, floor, alpha(C.ink, 0.35));
    for (var m = 0; m <= h + 1e-9; m += step / 5) line(c, left - 11, yOf(m), left - 8, yOf(m), alpha(C.ink, 0.25));
    for (var n = 0; n * step <= h + 1e-9; n++) {
      var y = yOf(n * step);
      line(c, left - 15, y, left - 8, y, alpha(C.ink, 0.55));
      if (h - n * step > step * 0.4 || h - n * step < 1e-9) text(c, (n ? tickLabel(n * step, step) : "0") + " m", left - 19, y, C.muted, 11, "right");
    }
    if (Math.abs(h / step - Math.round(h / step)) > 1e-9) text(c, h + " m", left - 19, top, C.ink, 11, "right", 700);
    line(c, left - 8, top, W - 14, top, alpha(C.amber, 0.5), 1, [3, 5]);
    text(c, "release", W - 14, top + 11, alpha(C.amber, 0.85), 11, "right");

    var gap = run ? nice(Math.max(run.end[0], run.end[1]), 8) : 0, marked = false;
    [set.a, set.b].forEach(function (id, k) {
      var x = cx[k], colour = k ? C.green : C.blue, fallen = 0;
      if (run) {
        var p = run.p[k];
        fallen = Math.min(p.y[at(p, run.t)], h);
        for (var t = gap; t < Math.min(run.t, run.end[k]); t += gap) { // marks at equal steps of time
          c.fillStyle = alpha(colour, 0.8); c.beginPath(); c.arc(x + S * 0.66, yOf(h - p.y[at(p, t)]), 2.5, 0, 7); c.fill();
          marked = true;
        }
      }
      var bottom = yOf(h - fallen);
      c.fillStyle = alpha(C.bg, 0.55); c.beginPath(); c.ellipse(x, floor + 3, S * (0.18 + 0.24 * fallen / h), 3.5, 0, 0, 7); c.fill();
      var img = R.image(id);
      if (img.complete && img.naturalWidth) c.drawImage(img, x - S / 2, bottom - BOX[id][3] / 48 * S, S, S);
      c.fillStyle = colour; c.fillRect(x - 24, floor + 14, 48, 3);
      text(c, (k ? "B  " : "A  ") + name(id), x, floor + 33, C.ink, W < 420 ? 11 : 13, "center", 600);
    });
    if (marked) text(c, "Dots mark equal steps of time", W - 12, H - 9, C.muted, 10, "right");
    stage.setAttribute("aria-label", "Drop stage, " + PLACES[set.place].name + ". A is the " + low(set.a) + ", B is the " + low(set.b) + ", released from " + h + " metres.");
  }

  /* ---- Photo finish ------------------------------------------------------------------------ */
  function result() { // who was first, by how much in time and height
    var tA = run.end[0], tB = run.end[1], together = Math.abs(tA - tB) < 0.0005;
    var first = tA <= tB ? 0 : 1, other = 1 - first, p = run.p[other];
    return { together: together, first: first, dt: Math.abs(tA - tB), gap: together ? 0 : Math.max(0, set.h - p.y[at(p, run.end[first])]) };
  }

  function drawZoom() {
    if (!run || run.falling) return;
    var r = result(), ids = [set.a, set.b];
    if (r.gap > 0.5) return;
    var f = fit(zoom);
    if (!f) return;
    var c = f.c, W = f.w, H = f.h, floor = H - 34;
    var tall = ids.map(function (id) { return REAL[id]; });
    var wide = ids.map(function (id) { var b = BOX[id]; return id === "paper_flat" ? 0.297 : REAL[id] * (b[2] - b[0]) / (b[3] - b[1]); });
    var up = ids.map(function (_, k) { return !r.together && k !== r.first ? r.gap : 0; });
    var px = Math.min((floor - 36) / Math.max(tall[0] + up[0], tall[1] + up[1]), W * 0.3 / Math.max(wide[0], wide[1]));
    c.fillStyle = alpha(C.ink, 0.05); c.fillRect(0, floor, W, H - floor);
    line(c, 0, floor + 0.5, W, floor + 0.5, alpha(C.ink, 0.4), 1.5);
    ids.forEach(function (id, k) {
      var b = BOX[id], x = W * (k ? 0.68 : 0.24), w = wide[k] * px, h = tall[k] * px, bottom = floor - up[k] * px;
      var sx = w / (b[2] - b[0]), sy = h / (b[3] - b[1]), img = R.image(id);
      if (img.complete && img.naturalWidth) c.drawImage(img, x - w / 2 - b[0] * sx, bottom - b[3] * sy, 48 * sx, 48 * sy);
      text(c, k ? "B" : "A", x, floor + 17, k ? C.green : C.blue, 13, "center", 700);
      if (up[k]) {
        var dx = W * 0.46;
        line(c, dx - 6, bottom, x, bottom, alpha(C.amber, 0.8), 1, [3, 3]);
        line(c, dx, bottom, dx, floor, C.amber, 1.5);
        line(c, dx - 4, bottom, dx + 4, bottom, C.amber, 1.5);
        line(c, dx - 4, floor, dx + 4, floor, C.amber, 1.5);
        text(c, length(r.gap), dx, Math.max(36, bottom - 10), C.amber, 12, "center", 700);
      }
    });
    var bar = [0.2, 0.1, 0.05, 0.02, 0.01].filter(function (b) { return b * px <= W * 0.4; })[0] || 0.01; // scale bar
    line(c, 12, 14, 12 + bar * px, 14, C.muted, 2);
    line(c, 12, 10, 12, 18, C.muted, 2); line(c, 12 + bar * px, 10, 12 + bar * px, 18, C.muted, 2);
    text(c, Math.round(bar * 100) + " cm", 18 + bar * px, 14, C.muted, 11);
  }

  function showResult() {
    var status = $("#lab-status"), times = $("#lab-times");
    if (!run || run.falling) {
      zoom.hidden = true; times.innerHTML = "";
      status.textContent = run ? "Falling. Watch the ground." : "Drop both things to see which one touches the ground first.";
      return;
    }
    var r = result(), ids = [set.a, set.b], a = ids[r.first], b = ids[1 - r.first];
    var far = r.gap > 0.5;
    status.textContent = r.together ? "They landed together." :
      "The " + low(b) + " landed " + r.dt.toFixed(3) + " s after the " + low(a) + (far ? ". It was still " + length(r.gap) + " up when the " + low(a) + " hit." : ", " + length(r.gap) + " behind.");
    times.innerHTML = ids.map(function (id, k) {
      var p = run.p[k];
      return "<div><dt class=\"" + (k ? "is-b" : "is-a") + "\">" + (k ? "B" : "A") + ", " + low(id) + "</dt><dd>" + run.end[k].toFixed(3) + " s</dd><dd>" + p.v[p.v.length - 1].toFixed(1) + " m/s at landing</dd></div>";
    }).join("");
    zoom.hidden = far;
    zoom.setAttribute("aria-label", "Close-up at true scale when the first one touches the ground. " + status.textContent);
    drawZoom();
  }

  /* ---- Graph ------------------------------------------------------------------------------- */
  var M_LEFT = 50, M_RIGHT = 14, M_TOP = 10, M_BOTTOM = 40;
  function drawPlot() {
    var f = fit(plot);
    if (!f) return;
    var c = f.c, W = f.w, H = f.h, pw = W - M_LEFT - M_RIGHT, ph = H - M_TOP - M_BOTTOM, base = M_TOP + ph;
    var tMax = run ? Math.max(run.end[0], run.end[1]) : 1;
    var vMax = !run ? (mode === "v" ? 10 : set.h) : mode === "y" ? set.h : Math.max(run.p[0].v[run.p[0].v.length - 1], run.p[1].v[run.p[1].v.length - 1]) * 1.08;
    var xs = nice(tMax, W < 420 ? 4 : 8), ys = nice(vMax, 5);
    var X = function (t) { return M_LEFT + t / tMax * pw; }, Y = function (v) { return base - v / vMax * ph; };
    for (var i = 0; i * xs <= tMax + 1e-9; i++) { line(c, X(i * xs), M_TOP, X(i * xs), base, alpha(C.ink, 0.07)); text(c, tickLabel(i * xs, xs), X(i * xs), base + 12, C.muted, 11, "center"); }
    for (var j = 0; j * ys <= vMax + 1e-9; j++) { line(c, M_LEFT, Y(j * ys), M_LEFT + pw, Y(j * ys), alpha(C.ink, 0.07)); text(c, tickLabel(j * ys, ys), M_LEFT - 8, Y(j * ys), C.muted, 11, "right"); }
    line(c, M_LEFT, base, M_LEFT + pw, base, alpha(C.ink, 0.4)); line(c, M_LEFT, M_TOP, M_LEFT, base, alpha(C.ink, 0.4));
    text(c, "time (s)", M_LEFT + pw / 2, H - 9, C.muted, 12, "center");
    c.save(); c.translate(12, M_TOP + ph / 2); c.rotate(-Math.PI / 2);
    text(c, mode === "v" ? "speed (m/s)" : "distance fallen (m)", 0, 0, C.muted, 12, "center"); c.restore();
    if (!run) { text(c, "Drop to draw the graph.", M_LEFT + pw / 2, M_TOP + ph / 2, C.muted, 13, "center"); return; }

    run.p.forEach(function (p, k) { // one sample per pixel is all the screen can show
      var until = Math.min(run.t, run.end[k]), n = Math.max(1, Math.ceil(until / tMax * pw));
      c.strokeStyle = k ? C.green : C.blue; c.lineWidth = 2.5; c.lineJoin = "round"; c.setLineDash(k ? [7, 6] : []);
      c.beginPath();
      for (var s = 0; s <= n; s++) {
        var t = until * s / n, v = p[mode][at(p, t)];
        if (mode === "y") v = Math.min(v, set.h);
        if (s) c.lineTo(X(t), Y(v)); else c.moveTo(X(t), Y(v));
      }
      c.stroke(); c.setLineDash([]);
    });
    if (cursor !== null && !run.falling) {
      line(c, X(cursor), M_TOP, X(cursor), base, C.amber, 1.5);
      run.p.forEach(function (p, k) {
        var v = p[mode][at(p, cursor)];
        c.fillStyle = k ? C.green : C.blue; c.beginPath(); c.arc(X(cursor), Y(mode === "y" ? Math.min(v, set.h) : v), 4.5, 0, 7); c.fill();
      });
    }
  }

  function showCursor() {
    var on = !!run && !run.falling, out = $("#lab-at");
    $(".lab-scrub").hidden = !on;
    plot.setAttribute("aria-label", "Graph of " + (mode === "v" ? "speed" : "distance fallen") + " against time for A, the " + low(set.a) + " (solid line), and B, the " + low(set.b) + " (dashed line)." + (on ? " Use the time slider below to read values." : ""));
    if (!on) return;
    var tMax = Math.max(run.end[0], run.end[1]);
    var t = cursor === null ? tMax : cursor;
    scrub.value = Math.round(t / tMax * 1000);
    var unit = mode === "v" ? " m/s" : " m";
    var vals = run.p.map(function (p) { var v = p[mode][at(p, t)]; return (mode === "y" ? Math.min(v, set.h) : v).toFixed(mode === "v" ? 1 : 2) + unit; });
    out.innerHTML = "At " + t.toFixed(3) + " s: <b class=\"is-a\">A " + vals[0] + "</b> <b class=\"is-b\">B " + vals[1] + "</b>";
    scrub.setAttribute("aria-valuetext", out.textContent);
  }

  function pick(t) { cursor = t; showCursor(); drawPlot(); }
  function fromPointer(e) {
    if (!run || run.falling) return;
    var box = plot.getBoundingClientRect(), k = (e.clientX - box.left - M_LEFT) / (box.width - M_LEFT - M_RIGHT);
    pick(Math.max(0, Math.min(1, k)) * Math.max(run.end[0], run.end[1]));
  }
  plot.addEventListener("pointermove", fromPointer);
  plot.addEventListener("pointerdown", fromPointer);
  scrub.addEventListener("input", function () { pick(scrub.value / 1000 * Math.max(run.end[0], run.end[1])); });

  /* ---- Readouts, experiments, runs --------------------------------------------------------- */
  function meters() {
    $("#lab-time").textContent = (run ? Math.min(run.t, Math.max(run.end[0], run.end[1])) : 0).toFixed(2) + " s";
    ["va", "vb"].forEach(function (id, k) { $("#lab-" + id).textContent = (run ? run.p[k].v[at(run.p[k], run.t)] : 0).toFixed(1) + " m/s"; });
  }

  function showExperiments() {
    var n = 0;
    EXPERIMENTS.forEach(function (x) {
      var li = $('[data-exp="' + x.id + '"]'), done = !!lab.missions[x.id], note = li.querySelector(".lab-finding");
      if (done) n++;
      li.classList.toggle("is-done", done);
      li.querySelector(".lab-exp-state").textContent = done ? ", done" : ", not done yet";
      note.hidden = !done;
      var words = x.finding;
      if (x.id === "balls" && lab.balls) words = "On Earth the tennis ball is " + (lab.balls.gap < 0.1 ? "a hair " : "") + "behind: " + length(lab.balls.gap) + " over " + lab.balls.h + " m.";
      if (done && words && note.innerHTML !== words) note.innerHTML = words;
    });
    $("#lab-count").textContent = n + " of 5 done. Three are enough to move on.";
  }

  function showRuns() {
    $(".lab-runs tbody").innerHTML = lab.runs.map(function (r) {
      return "<tr><td>" + name(r.a) + "</td><td>" + name(r.b) + "</td><td>" + PLACES[r.place].name + "</td><td>" + r.h + " m</td><td>" + r.ta.toFixed(3) + " s</td><td>" + r.tb.toFixed(3) + " s</td><td>" + (r.gap ? length(r.gap) : "together") + "</td></tr>";
    }).join("");
    $(".lab-scroll").hidden = !lab.runs.length;
    $("#lab-empty").hidden = !!lab.runs.length;
    $("#lab-clear").hidden = !lab.runs.length;
  }

  function record() {
    var r = result();
    lab.runs.unshift({ a: set.a, b: set.b, place: set.place, h: set.h, ta: run.end[0], tb: run.end[1], gap: r.gap });
    lab.runs.length = Math.min(lab.runs.length, 6);
    EXPERIMENTS.forEach(function (x) {
      if (x.place !== set.place || [x.a, x.b].sort().join() !== [set.a, set.b].sort().join()) return;
      lab.missions[x.id] = true;
      if (x.id === "balls") lab.balls = { gap: r.gap, h: set.h };
    });
    R.save();
    showRuns();
    showExperiments();
  }

  /* ---- Motion ------------------------------------------------------------------------------ */
  function tick(now) {
    frame = 0;
    if (run && run.falling) {
      if (run.start === null) run.start = now;
      run.t = Math.max(0, now - run.start) / 1000 / (set.slow ? 10 : 1);
      var end = Math.max(run.end[0], run.end[1]);
      if (run.t >= end) {
        run.t = end; run.falling = false;
        dropBtn.disabled = false; dropBtn.textContent = "Drop again";
        record(); showResult(); showCursor();
      }
      meters(); drawPlot();
    }
    drawStage(now);
    wake();
  }
  function wake() { // keep drawing only while something moves
    if (!frame && active && ((run && run.falling) || (set.place === "earth" && !still.matches))) frame = requestAnimationFrame(tick);
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; }

  function redraw() { drawStage(performance.now()); drawPlot(); drawZoom(); }

  function reset() { // back to the start, controls and pictures in step
    stop(); run = null; cursor = null;
    dropBtn.disabled = false; dropBtn.textContent = "Drop";
    all("[data-slot]").forEach(function (b) { b.setAttribute("aria-pressed", set[b.dataset.slot] === b.dataset.thing); });
    ["a", "b"].forEach(function (s) {
      $("#lab-chosen-" + s).textContent = name(set[s]) + ", " + R.THINGS[set[s]].mass;
      $("#lab-leg-" + s).textContent = s.toUpperCase() + ", " + low(set[s]);
    });
    all("[data-place]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.place === set.place); });
    heightIn.value = set.h; heightIn.setAttribute("aria-valuetext", set.h + " metres");
    $("#lab-height-out").textContent = set.h + " m";
    $("#lab-slow").setAttribute("aria-pressed", set.slow);
    meters(); showResult(); showCursor(); redraw(); wake();
  }

  function drop() {
    var place = PLACES[set.place];
    var p = [set.a, set.b].map(function (id) { return M.path(id, set.h, place.g, place.rho); });
    run = { p: p, end: p.map(function (q) { return q.t[q.t.length - 1]; }), t: 0, start: null, falling: true };
    cursor = null; active = true;
    dropBtn.disabled = true; dropBtn.textContent = "Falling";
    showResult(); showCursor(); meters();
    var box = $(".lab-stage").getBoundingClientRect(); // on a phone the button sits above the stage
    if (box.bottom > window.innerHeight || box.top < 0) $(".lab-stage").scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
    stop(); wake();
  }

  /* ---- Events ------------------------------------------------------------------------------ */
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.thing) { set[b.dataset.slot] = b.dataset.thing; reset(); }
    else if (b.dataset.place) { set.place = b.dataset.place; reset(); }
    else if (b.dataset.mode) { mode = b.dataset.mode; all("[data-mode]").forEach(function (m) { m.setAttribute("aria-pressed", m === b); }); showCursor(); drawPlot(); }
    else if (b.id === "lab-slow") { set.slow = !set.slow; reset(); }
    else if (b === dropBtn) drop();
    else if (b.id === "lab-clear") { lab.runs = []; R.save(); showRuns(); }
    else if (b.closest("[data-exp]")) {
      var id = b.closest("[data-exp]").dataset.exp, x = EXPERIMENTS.filter(function (q) { return q.id === id; })[0];
      set.a = x.a; set.b = x.b; set.place = x.place; reset();
      dropBtn.focus();
    }
  });
  heightIn.addEventListener("input", function () { set.h = +heightIn.value; reset(); });

  document.addEventListener("relearn:step", function (e) {
    if (e.detail.from === "lab") { active = false; stop(); if (run && run.falling) reset(); }
    if (e.detail.step === "lab") { active = true; requestAnimationFrame(redraw); wake(); }
  });
  var sizes = new ResizeObserver(redraw);
  [stage, plot, zoom].forEach(function (c) { sizes.observe(c); });
  IDS.forEach(function (id) { R.image(id).addEventListener("load", redraw); });

  all("[data-mode]").forEach(function (m) { m.setAttribute("aria-pressed", m.dataset.mode === mode); });
  showExperiments(); showRuns(); reset();
})();
