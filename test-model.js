// Run: node test-model.js
var assert = require("assert");
var M = require("./model.js");

var noAir = M.fallTime("bowling", 2, M.G_EARTH, 0);
assert(Math.abs(noAir - Math.sqrt(2 * 2 / M.G_EARTH)) < 1e-3);
assert(Math.abs(M.fallTime("tennis", 2, M.G_EARTH, 0) - noAir) < 1e-9); // no air: mass makes no difference

var tb = M.fallTime("bowling", 2), tennis = M.path("tennis", 2), tt = tennis.t[tennis.t.length - 1];
var gapCm = (tt - tb) * tennis.v[tennis.v.length - 1] * 100;
assert(gapCm > 2.0 && gapCm < 2.8);
assert((tt - tb) * 1000 > 3 && (tt - tb) * 1000 < 5);
assert(Math.abs(M.fallTime("hammer", 1.6, M.G_MOON, 0) - M.fallTime("feather", 1.6, M.G_MOON, 0)) < 1e-9);
assert(M.fallTime("paper_flat", 2) > 2 * M.fallTime("paper_ball", 2));

console.log("ok  no-air 2 m: " + noAir.toFixed(3) + " s   tennis behind bowling: " + gapCm.toFixed(1) + " cm, " + ((tt - tb) * 1000).toFixed(1) + " ms");
Object.keys(M.OBJECTS).forEach(function (n) {
  console.log(n, M.fallTime(n, 2).toFixed(4));
});
