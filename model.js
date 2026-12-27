// Falling with air drag. Same model and numbers as ../video/model.py; keep them in step.
// dv/dt = g - (0.5 * rho * cd * area / mass) * v^2
(function (root) {
  var G_EARTH = 9.81, G_MOON = 1.62, RHO_AIR = 1.2, DT = 1e-4;

  // name: [mass kg, front area m^2, drag coefficient]
  var OBJECTS = {
    bowling: [7.0, 0.03664, 0.5],
    tennis: [0.058, 0.003526, 0.55],
    hammer: [1.32, 0.006, 1.0],
    feather: [0.001, 0.003, 1.3],
    coin: [0.0057, 0.000462, 1.1],
    paper_flat: [0.005, 0.0624, 1.2],
    paper_ball: [0.005, 0.00283, 0.5],
    bottle_full: [1.0, 0.005, 1.0],
    bottle_half: [0.5, 0.005, 1.0]
  };

  // Samples every DT until the object has fallen h metres.
  function path(name, h, g, rho) {
    if (g === undefined) g = G_EARTH;
    if (rho === undefined) rho = RHO_AIR;
    var o = OBJECTS[name], m = o[0], area = o[1], cd = o[2];
    var k = 0.5 * rho * cd * area / m;
    var t = 0, y = 0, v = 0;
    var out = { t: [0], y: [0], v: [0] };
    while (y < h) {
      v += (g - k * v * v) * DT;
      y += v * DT;
      t += DT;
      out.t.push(t);
      out.y.push(y);
      out.v.push(v);
    }
    return out;
  }

  function fallTime(name, h, g, rho) {
    var t = path(name, h, g, rho).t;
    return t[t.length - 1];
  }

  root.RelearnModel = { G_EARTH: G_EARTH, G_MOON: G_MOON, RHO_AIR: RHO_AIR, DT: DT, OBJECTS: OBJECTS, path: path, fallTime: fallTime };
  if (typeof module !== "undefined") module.exports = root.RelearnModel;
})(typeof window !== "undefined" ? window : globalThis);
