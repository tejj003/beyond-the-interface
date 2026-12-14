"use strict";

function createGlyphMotion() {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const duration = 1950;
  let active = null;
  let frame = 0;
  let mark = 0;
  let progress = 1;

  // A deterministic field lets the motion settle into the same still on every replay.
  function grain(column, row) {
    const value = Math.sin(column * 41.73 + row * 62.19) * 7193.23;
    return value - Math.floor(value);
  }

  function strength(scene, x, y) {
    const angle = Math.atan2(y, x);
    switch (scene) {
      case "aperture": {
        const radius = Math.hypot((x + y * .37) * 1.11, (y + .045) * .91);
        const fold = radius - .035 * Math.sin(angle * 3 + .45) - .04 * Math.cos(angle * 2);
        const band = Math.max(0, 1 - Math.abs(fold - .65) * 3.6);
        const ridges = .27 + .73 * Math.pow(Math.abs(Math.cos(fold * 44 + angle * 1.12)), 2);
        const opening = .28 + .72 * Math.min(1, Math.abs(angle - 1.7) * 2.9);
        return band * ridges * opening;
      }
      case "wave": {
        const center = .44 * Math.sin(x * 3.1 - .45) - x * .19;
        const distance = Math.abs(y - center);
        return Math.max(0, 1 - distance * 2.65) * (.28 + .72 * Math.pow(Math.abs(Math.cos(distance * 22 + x)), 2));
      }
      case "signal": {
        const first = Math.hypot(x + .34, (y - x * .25) * 1.17);
        const second = Math.hypot(x - .40, (y + x * .28) * 1.17);
        const halo = (radius, phase) => Math.max(0, 1 - Math.abs(radius - .46) * 4.4) * (.24 + .76 * Math.abs(Math.cos(radius * 33 + phase)));
        return Math.max(halo(first, .1), .91 * halo(second, .7));
      }
      case "orbit": {
        const radius = Math.hypot(x + y * .24, y * 1.2);
        const arcs = .34 + .66 * Math.pow(Math.abs(Math.sin(angle * 1.5 - .5)), .8);
        return Math.max(0, 1 - Math.abs(radius - .59) * 3.7) * Math.abs(Math.cos(radius * 31 + angle)) * arcs;
      }
      case "register": {
        const flow = Math.max(0, 1 - Math.abs(x + .3 * Math.sin(y * 4)) * .97);
        const bands = .24 + .76 * Math.pow(Math.abs(Math.cos((y - x * .59) * 10.8)), 1.7);
        return flow * bands;
      }
      default:
        return 0;
    }
  }

  function draw() {
    if (!active) return;
    const { canvas, context, scene } = active;
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 1 || height < 1) return;

    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const pixelsWide = Math.round(width * ratio);
    const pixelsHigh = Math.round(height * ratio);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }

    const palette = getComputedStyle(canvas);
    const blue = palette.getPropertyValue("--field-blue").trim() || "#727dff";
    const light = palette.getPropertyValue("--field-light").trim() || "#eef1ff";
    const accent = palette.getPropertyValue("--field-accent").trim() || blue;
    const fit = Math.min(width, height);
    const gap = Math.max(7, Math.min(17, fit / 34));
    const columns = Math.floor(width / gap) - 1;
    const rows = Math.floor(height / gap) - 1;
    const left = (width - (columns - 1) * gap) / 2;
    const top = (height - (rows - 1) * gap) / 2;
    const scan = progress * 3.4 - 1.65;
    const unsettled = (1 - progress) ** 2;
    const spread = 1 - unsettled * .18;
    const tilt = unsettled * .24;
    const fieldWidth = (scene === "register" ? width : fit) * .5;

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.font = `500 ${Math.round(gap * .82)}px "SF Mono", Menlo, Consolas, monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const px = left + column * gap;
        const py = top + row * gap;
        const x = (px - width / 2) / fieldWidth;
        const y = (py - height / 2) / (fit * .5);
        const noise = grain(column, row);
        const value = strength(scene, (x + y * tilt) / spread, (y - x * tilt) / spread);
        const distance = scan - (x * .77 + y * .24 + noise * .12);
        const revealed = progress === 1 ? 1 : Math.min(1, Math.max(0, distance * 3.4));
        const shimmer = progress === 1 ? 0 : Math.max(0, 1 - Math.abs(distance - .03) * 7) * value;
        const bright = value > .66 || shimmer > .28;

        context.fillStyle = bright ? (noise > .28 ? light : accent) : blue;
        context.globalAlpha = Math.min(1, .115 + revealed * value * .88 + shimmer * .4);
        let glyph = "·";
        if (revealed * value > .63 || shimmer > .4) glyph = noise > .89 ? "✦" : noise > .34 ? "●" : "○";
        else if (revealed * value > .3) glyph = noise > .48 ? "•" : "◦";
        else if (revealed * value > .16 && noise > .65) glyph = "+";
        context.fillText(glyph, px, py);
      }
    }
    context.globalAlpha = 1;
  }

  function animate(now) {
    progress = Math.min(1, (now - mark) / duration);
    draw();
    frame = progress < 1 ? requestAnimationFrame(animate) : 0;
  }

  const resize = new ResizeObserver(draw);

  function show(slide) {
    cancelAnimationFrame(frame);
    frame = 0;
    resize.disconnect();
    active = null;
    const canvas = slide.querySelector("[data-glyph]");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const scene = canvas.dataset.glyph;
    active = { canvas, context, scene };
    canvas.dataset.painted = "true";
    resize.observe(canvas);
    progress = reducedMotion.matches || canvas.hasAttribute("data-still") ? 1 : 0;
    draw();
    if (progress < 1) {
      mark = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  reducedMotion.addEventListener("change", () => {
    cancelAnimationFrame(frame);
    frame = 0;
    progress = 1;
    draw();
  });

  return { show };
}
