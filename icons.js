/* The things that get dropped: one drawing each, used as page icons and on the lab canvas. Colours match the video. */
(function () {
  var INK = "#F3EFE4", MUTED = "#8E97AB", BG = "#101522";
  var art = {
    bowling: '<circle cx="24" cy="24" r="21" fill="#5AB0FF"/><circle cx="18" cy="15" r="2.6" fill="' + BG + '"/><circle cx="25" cy="11.5" r="2.6" fill="' + BG + '"/><circle cx="31" cy="16" r="2.6" fill="' + BG + '"/>',
    tennis: '<circle cx="24" cy="24" r="13" fill="#D7F25A"/><path d="M30 13.5c-5 6-5 15 0 21" fill="none" stroke="' + BG + '" stroke-width="1.8"/>',
    hammer: '<rect x="21.5" y="12" width="5" height="32" rx="2" fill="#B98A5A"/><rect x="10" y="5" width="28" height="12" rx="2.5" fill="' + MUTED + '"/>',
    feather: '<g transform="rotate(14 24 24)"><ellipse cx="24" cy="20" rx="6.5" ry="17" fill="' + INK + '"/><path d="M24 4v41" stroke="' + MUTED + '" stroke-width="1.6"/></g>',
    coin: '<circle cx="24" cy="24" r="12" fill="#E0B64A"/><circle cx="24" cy="24" r="8" fill="none" stroke="#8A6A14" stroke-width="1.6"/>',
    paper_flat: '<rect x="5" y="20" width="38" height="5" rx="1" fill="' + INK + '"/>',
    paper_ball: '<path d="M24 11l6 3 6-1 1 7 4 5-5 4 0 7-7-1-5 4-4-5-7-1 2-7-4-5 6-3 1-7z" fill="' + INK + '"/><path d="M19 20l6 3-3 6m7-10l3 6" fill="none" stroke="' + MUTED + '" stroke-width="1.2"/>'
  };
  var things = {
    bowling: { name: "Bowling ball", mass: "7 kg" },
    tennis: { name: "Tennis ball", mass: "58 g" },
    hammer: { name: "Hammer", mass: "1.3 kg" },
    feather: { name: "Feather", mass: "1 g" },
    coin: { name: "Coin", mass: "6 g" },
    paper_flat: { name: "Flat sheet of paper", mass: "5 g" },
    paper_ball: { name: "Crumpled paper ball", mass: "5 g" }
  };
  var images = {};
  function svg(name, size) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="' + size + '" height="' + size + '" aria-hidden="true">' + art[name] + "</svg>";
  }
  Relearn.THINGS = things;
  /* Inline SVG markup for a page icon. */
  Relearn.icon = function (name, size) { return svg(name, size || 28); };
  /* The same drawing as an Image, for ctx.drawImage(img, x, y, w, h) on a canvas. */
  Relearn.image = function (name) {
    if (!images[name]) {
      images[name] = new Image();
      images[name].src = "data:image/svg+xml," + encodeURIComponent(svg(name, 96));
    }
    return images[name];
  };
  Object.keys(things).forEach(Relearn.image); // start loading so the first drop has them
})();
