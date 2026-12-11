/* Hidden night-mode architectural lighting easter egg for the Porto header banner.
 * Stays completely dormant in light mode and at rest in dark mode so the drawing
 * remains untouched until the pointer explores it (or clicks to keep lights on).
 */
(function () {
  "use strict";

  var SCENE_W = 1344;
  var SCENE_H = 438;
  var MASK_SCALE = 0.5;
  var MASK_W = Math.round(SCENE_W * MASK_SCALE);
  var MASK_H = Math.round(SCENE_H * MASK_SCALE);

  var UPPER_X0 = 480;
  var UPPER_Y0 = 182;
  var UPPER_X1 = 1310;
  var UPPER_Y1 = 114;
  var UPPER_ANGLE = Math.atan2(UPPER_Y1 - UPPER_Y0, UPPER_X1 - UPPER_X0);

  var LOWER_X0 = 744;
  var LOWER_Y0 = 307;
  var LOWER_X1 = 1236;
  var LOWER_Y1 = 309;

  var ARCH_P0 = [743, 290];
  var ARCH_P1 = [984, 32];
  var ARCH_P2 = [1234, 280];

  var CATENARY_MASTS = [
    [694, 149], [758, 141], [823, 134], [897, 126],
    [975, 118], [1056, 111], [1145, 103], [1235, 96]
  ];

  // Warm nocturnal palette tuned to sit cleanly against #15181d dark paper.
  var WINDOW_COLORS = [
    [255, 214, 116], // warm incandescent honey
    [255, 188, 78],  // classic tungsten gold
    [255, 164, 58],  // deep cozy amber
    [255, 228, 152], // soft cream lamp
    [250, 178, 82]   // warm sodium tint
  ];

  function upperRailY(x) {
    return UPPER_Y0 + ((x - UPPER_X0) / (UPPER_X1 - UPPER_X0)) * (UPPER_Y1 - UPPER_Y0);
  }

  function lowerDeckY(x) {
    return LOWER_Y0 + ((x - LOWER_X0) / (LOWER_X1 - LOWER_X0)) * (LOWER_Y1 - LOWER_Y0);
  }

  function archPoint(t) {
    var u = 1 - t;
    return [
      u * u * ARCH_P0[0] + 2 * u * t * ARCH_P1[0] + t * t * ARCH_P2[0],
      u * u * ARCH_P0[1] + 2 * u * t * ARCH_P1[1] + t * t * ARCH_P2[1]
    ];
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Deterministic pseudo-random so window warmth and star placement never jitter on reload.
  function hash(seed) {
    var s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function buildSceneLights() {
    var windows = [];
    var idx = 0;

    function addWindow(x, y, w, h, group, baseBrightness, colorIdx) {
      idx += 1;
      var h1 = hash(idx * 1.37);
      var h2 = hash(idx * 2.91);
      var h3 = hash(idx * 5.13);
      var col = WINDOW_COLORS[colorIdx !== undefined ? colorIdx : Math.floor(h1 * WINDOW_COLORS.length)];
      windows.push({
        x: x,
        y: y,
        w: w,
        h: h,
        group: group,
        color: col,
        baseBrightness: baseBrightness * (0.72 + 0.36 * h2),
        // Staggered activation distance and speed make rooms wake up organically instead of all at once.
        radiusJitter: 0.8 + 0.42 * h3,
        phase: h1 * Math.PI * 2,
        flickerRate: 0.7 + h2 * 1.4,
        pinnedLit: h3 > 0.24,
        energy: 0
      });
    }

    // Bell tower arched belfry openings
    addWindow(87, 73, 4.2, 6.2, "palace", 1.0, 1);
    addWindow(87, 94, 4.6, 6.5, "palace", 0.95, 2);
    addWindow(87, 118, 4.4, 5.6, "palace", 0.85, 1);

    // Paço Episcopal (Baroque palace facade + cupola lantern)
    addWindow(214, 66, 5.2, 5.2, "palace", 1.05, 3);
    var palaceRows = [84, 101, 116];
    var palaceXs = [156, 168, 180, 192, 204, 216, 228];
    for (var r = 0; r < palaceRows.length; r++) {
      for (var c = 0; c < palaceXs.length; c++) {
        var px = palaceXs[c];
        var py = palaceRows[r] + (px - 156) * 0.06;
        addWindow(px, py, 3.6, 5.4, "palace", r === 1 ? 0.92 : 0.78, (r + c) % 3 === 0 ? 0 : 1);
      }
    }
    var wingRows = [95, 109, 121];
    var wingXs = [108, 118, 128, 138, 146];
    for (var wr = 0; wr < wingRows.length; wr++) {
      for (var wc = 0; wc < wingXs.length; wc++) {
        addWindow(wingXs[wc], wingRows[wr] - wc * 2.3, 3.0, 4.8, "palace", 0.78, 1);
      }
    }

    // Terraced hillside houses between Palace and Ribeira
    var hillsideCoords = [
      [52, 148], [64, 148], [78, 152], [90, 152], [105, 145], [120, 142],
      [142, 142], [154, 142], [166, 142], [179, 142], [192, 143], [205, 144],
      [142, 156], [154, 156], [166, 156], [179, 156], [192, 157], [205, 158],
      [138, 214], [150, 214], [168, 218], [180, 218],
      [262, 191], [275, 191], [290, 192], [305, 192], [318, 193],
      [262, 206], [278, 206], [295, 207], [312, 207],
      [272, 143], [288, 143], [306, 146], [324, 150], [344, 154], [362, 158],
      [348, 203], [360, 204], [372, 206], [384, 208],
      [412, 224], [422, 224],
      [446, 208], [458, 208], [470, 208], [482, 208], [494, 208], [506, 208],
      [446, 222], [458, 222], [470, 222], [482, 222], [494, 222], [506, 222],
      [452, 236], [468, 236], [484, 236], [500, 236],
      [458, 154], [470, 154], [484, 156], [496, 156],
      [526, 158], [542, 159], [562, 158], [578, 158],
      [548, 224], [558, 224], [548, 240], [558, 240]
    ];
    for (var hi = 0; hi < hillsideCoords.length; hi++) {
      addWindow(hillsideCoords[hi][0], hillsideCoords[hi][1], 2.8, 4.0, "hill", 0.84);
    }

    // Ribeira narrow waterfront townhouses
    var ribeiraCoords = [
      [45, 280], [62, 280], [77, 281], [52, 297], [70, 297],
      [48, 232], [62, 232], [55, 250],
      [96, 256], [105, 256], [96, 272], [106, 272], [96, 289], [106, 289],
      [120, 265], [128, 265], [120, 282], [128, 282], [120, 297],
      [140, 260], [149, 260], [140, 277], [149, 277], [140, 294],
      [160, 262], [171, 262], [182, 262], [193, 262], [203, 262],
      [160, 278], [171, 278], [182, 278], [193, 278], [203, 278],
      [165, 294], [180, 294], [196, 294],
      [216, 254], [226, 254], [216, 271], [226, 271], [216, 288], [226, 288],
      [238, 268], [247, 268], [238, 285], [247, 285],
      [259, 266], [269, 266], [259, 283], [269, 283], [259, 297],
      [284, 280], [294, 280], [284, 296], [294, 296],
      [306, 282], [316, 282], [306, 296], [316, 296],
      [326, 282], [336, 282], [346, 282], [356, 282], [366, 282],
      [326, 296], [338, 296], [350, 296], [364, 296],
      [382, 282], [392, 282], [382, 296], [392, 296],
      [405, 282], [416, 282], [427, 282],
      [405, 296], [416, 296], [427, 296],
      [447, 267], [457, 267], [447, 283], [457, 283], [447, 298],
      [469, 273], [481, 273], [493, 273], [469, 289], [481, 289], [493, 289],
      [506, 279], [517, 279], [506, 294], [517, 294],
      [556, 290], [566, 290], [561, 304]
    ];
    for (var ri = 0; ri < ribeiraCoords.length; ri++) {
      addWindow(ribeiraCoords[ri][0], ribeiraCoords[ri][1], 2.9, 4.4, "ribeira", 0.96);
    }

    // Distant Vila Nova de Gaia houses visible through the iron bridge arch
    var gaiaCoords = [
      [776, 272], [790, 272], [804, 274], [824, 266], [838, 268],
      [856, 276], [866, 286], [872, 276], [888, 272], [918, 278], [936, 276],
      [1028, 264], [1042, 266], [1058, 272], [1062, 286], [1074, 274], [1092, 276]
    ];
    for (var gi = 0; gi < gaiaCoords.length; gi++) {
      addWindow(gaiaCoords[gi][0], gaiaCoords[gi][1], 2.4, 3.4, "gaia", 0.62, 2);
    }

    // Cais da Ribeira arched waterfront cafes & taverns
    var arcadeCoords = [
      [42, 323], [58, 323], [74, 323], [96, 323], [112, 323], [128, 323],
      [146, 323], [174, 323], [190, 323], [206, 323], [224, 323], [240, 323],
      [256, 323], [274, 323], [290, 323], [314, 323], [344, 323], [370, 322],
      [392, 322], [412, 321], [434, 320], [452, 319], [470, 318]
    ];
    var arcades = [];
    for (var ai = 0; ai < arcadeCoords.length; ai++) {
      var ah = hash(900 + ai * 3.1);
      arcades.push({
        x: arcadeCoords[ai][0],
        y: arcadeCoords[ai][1],
        phase: ah * Math.PI * 2,
        warmth: 0.78 + 0.3 * ah,
        energy: 0
      });
    }

    // Bridge deck & arch light nodes
    var upperLamps = [];
    var upperCount = 29;
    for (var ui = 0; ui < upperCount; ui++) {
      var ux = 492 + (ui / (upperCount - 1)) * (1302 - 492);
      upperLamps.push({ x: ux, y: upperRailY(ux) + 1.5, energy: 0 });
    }

    var lowerLamps = [];
    var lowerCount = 21;
    for (var li = 0; li < lowerCount; li++) {
      var lx = 748 + (li / (lowerCount - 1)) * (1232 - 748);
      lowerLamps.push({ x: lx, y: lowerDeckY(lx) - 1.5, energy: 0 });
    }

    var archNodes = [];
    var archCount = 19;
    for (var ni = 0; ni < archCount; ni++) {
      var pt = archPoint(ni / (archCount - 1));
      archNodes.push({ x: pt[0], y: pt[1], energy: 0 });
    }

    // Sparse delicate sky stars strictly above the Porto skyline silhouette
    var starCoords = [
      [36, 22], [116, 16], [192, 28], [268, 18], [326, 46], [388, 24],
      [444, 58], [504, 28], [566, 62], [622, 22], [678, 52], [734, 24],
      [796, 48], [858, 18], [916, 44], [978, 22], [1038, 38], [1096, 16],
      [1156, 36], [1222, 18], [1278, 34], [1316, 20]
    ];
    var stars = [];
    for (var si = 0; si < starCoords.length; si++) {
      var sh = hash(1400 + si * 4.7);
      stars.push({
        x: starCoords[si][0],
        y: starCoords[si][1],
        radius: 0.75 + sh * 0.75,
        phase: sh * Math.PI * 2,
        rate: 0.6 + hash(1500 + si) * 1.1,
        warm: sh > 0.55
      });
    }

    return {
      windows: windows,
      arcades: arcades,
      upperLamps: upperLamps,
      lowerLamps: lowerLamps,
      archNodes: archNodes,
      stars: stars
    };
  }

  function buildInkGoldSprite(img) {
    var sprite = document.createElement("canvas");
    sprite.width = SCENE_W;
    sprite.height = SCENE_H;
    var sctx = sprite.getContext("2d");
    sctx.drawImage(img, 0, 0, SCENE_W, SCENE_H);

    var imageData;
    try {
      imageData = sctx.getImageData(0, 0, SCENE_W, SCENE_H);
    } catch (_err) {
      return null;
    }

    var data = imageData.data;
    for (var y = 0; y < SCENE_H; y++) {
      // Softly attenuate ink gold over the Douro water so live animated ripples lead below the quay.
      var waterFade = y <= 336 ? 1 : y >= 372 ? 0.28 : 1 - 0.72 * ((y - 336) / 36);
      var rowOffset = y * SCENE_W * 4;
      for (var x = 0; x < SCENE_W; x++) {
        var i = rowOffset + x * 4;
        var luma = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        var ink = (246 - luma) / 184;
        if (ink <= 0) {
          data[i + 3] = 0;
          continue;
        }
        if (ink > 1) ink = 1;
        var shaped = Math.pow(ink, 1.14);
        data[i] = 255;
        data[i + 1] = Math.round(170 + 48 * shaped);
        data[i + 2] = Math.round(52 + 56 * shaped);
        data[i + 3] = Math.round(255 * Math.min(1, shaped * 1.18) * waterFade);
      }
    }

    sctx.putImageData(imageData, 0, 0);
    return sprite;
  }

  function init() {
    var frame = document.querySelector(".site-banner-frame");
    if (!frame) return;
    var img = frame.querySelector("img");
    var canvas = frame.querySelector(".site-banner-lights");
    if (!img || !canvas) return;

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    var reducedMotion = reducedMotionQuery.matches;
    if (reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener("change", function (e) {
        reducedMotion = e.matches;
      });
    }

    var maskCanvas = document.createElement("canvas");
    maskCanvas.width = MASK_W;
    maskCanvas.height = MASK_H;
    var maskCtx = maskCanvas.getContext("2d");

    var litInkCanvas = document.createElement("canvas");
    litInkCanvas.width = SCENE_W;
    litInkCanvas.height = SCENE_H;
    var litInkCtx = litInkCanvas.getContext("2d");

    var inkSprite = null;
    var inkAttempted = false;

    function ensureInkSprite() {
      if (inkSprite || inkAttempted) return;
      if (!img.complete || img.naturalWidth === 0) return;
      inkAttempted = true;
      inkSprite = buildInkGoldSprite(img);
    }

    var scene = buildSceneLights();

    var state = {
      hovering: false,
      pinned: false,
      inViewport: true,
      pointerX: 980,
      pointerY: 220,
      smoothX: 980,
      smoothY: 220,
      pointerPresence: 0,
      pinnedBlend: 0,
      bridgeEnergy: 0,
      bridgeOriginX: 980,
      bridgeWaveRadius: 0,
      bridgeHoverSeconds: 0,
      palaceEnergy: 0,
      rabeloEnergy: 0,
      pierEnergy: 0,
      pillarsEnergy: 0,
      metro: {
        active: false,
        x: 470,
        direction: 1,
        speed: 78,
        cooldown: 0,
        lastMastIdx: -1
      },
      sparks: []
    };

    var rafId = 0;
    var lastTime = 0;

    function isDark() {
      return document.body.classList.contains("dark");
    }

    function isOverBridge(x, y) {
      return x > 625 && y > 82 && y < 342;
    }

    function launchMetro(preferDirection) {
      if (reducedMotion || state.metro.active) return;
      var dir = preferDirection || -state.metro.direction;
      state.metro.active = true;
      state.metro.direction = dir;
      state.metro.x = dir > 0 ? 464 : 1326;
      state.metro.speed = 76;
      state.metro.lastMastIdx = -1;
    }

    function scheduleFrame() {
      if (rafId || !isDark() || document.hidden || !state.inViewport) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    function clearCanvas() {
      ctx.clearRect(0, 0, SCENE_W, SCENE_H);
    }

    function stopAndClear() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      state.hovering = false;
      state.pinned = false;
      state.pointerPresence = 0;
      state.pinnedBlend = 0;
      state.bridgeEnergy = 0;
      state.bridgeWaveRadius = 0;
      state.bridgeHoverSeconds = 0;
      state.palaceEnergy = 0;
      state.rabeloEnergy = 0;
      state.pierEnergy = 0;
      state.pillarsEnergy = 0;
      state.metro.active = false;
      state.sparks.length = 0;
      for (var i = 0; i < scene.windows.length; i++) scene.windows[i].energy = 0;
      for (var a = 0; a < scene.arcades.length; a++) scene.arcades[a].energy = 0;
      for (var u = 0; u < scene.upperLamps.length; u++) scene.upperLamps[u].energy = 0;
      for (var l = 0; l < scene.lowerLamps.length; l++) scene.lowerLamps[l].energy = 0;
      for (var n = 0; n < scene.archNodes.length; n++) scene.archNodes[n].energy = 0;
      clearCanvas();
    }

    function pointerToScene(event) {
      var rect = frame.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return [
        clamp(((event.clientX - rect.left) / rect.width) * SCENE_W, 0, SCENE_W),
        clamp(((event.clientY - rect.top) / rect.height) * SCENE_H, 0, SCENE_H)
      ];
    }

    frame.addEventListener("pointerenter", function (event) {
      if (!isDark() || event.pointerType === "touch") return;
      var pos = pointerToScene(event);
      if (!pos) return;
      state.hovering = true;
      state.pointerX = pos[0];
      state.pointerY = pos[1];
      if (state.pointerPresence < 0.05) {
        state.smoothX = pos[0];
        state.smoothY = pos[1];
      }
      if (isOverBridge(pos[0], pos[1]) && state.bridgeEnergy < 0.25) {
        state.bridgeOriginX = pos[0];
        state.bridgeWaveRadius = 40;
      }
      scheduleFrame();
    });

    frame.addEventListener("pointermove", function (event) {
      if (!isDark() || event.pointerType === "touch") return;
      var pos = pointerToScene(event);
      if (!pos) return;
      if (!state.hovering) {
        state.smoothX = pos[0];
        state.smoothY = pos[1];
      }
      state.hovering = true;
      state.pointerX = pos[0];
      state.pointerY = pos[1];
      if (isOverBridge(pos[0], pos[1]) && state.bridgeEnergy < 0.15) {
        state.bridgeOriginX = pos[0];
        state.bridgeWaveRadius = 40;
      }
      scheduleFrame();
    });

    frame.addEventListener("pointerleave", function () {
      state.hovering = false;
      state.bridgeHoverSeconds = 0;
      if (isDark()) scheduleFrame();
    });

    frame.addEventListener("click", function (event) {
      if (!isDark()) return;
      state.pinned = !state.pinned;
      if (state.pinned) {
        var pos = pointerToScene(event);
        state.bridgeOriginX = pos ? pos[0] : 980;
        state.bridgeWaveRadius = Math.max(state.bridgeWaveRadius, 80);
        state.metro.cooldown = 0.65;
      }
      scheduleFrame();
    });

    var themeObserver = new MutationObserver(function () {
      if (!isDark()) {
        stopAndClear();
      }
    });
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (isDark() && (state.hovering || state.pinned || state.pointerPresence > 0.01)) {
        scheduleFrame();
      }
    });

    if ("IntersectionObserver" in window) {
      var visObserver = new IntersectionObserver(function (entries) {
        state.inViewport = entries[0] ? entries[0].isIntersecting : true;
        if (!state.inViewport && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (state.inViewport && isDark() && (state.hovering || state.pinned || state.pointerPresence > 0.01)) {
          scheduleFrame();
        }
      });
      visObserver.observe(frame);
    }

    function updateSimulation(dt) {
      var lerpPointer = reducedMotion ? 1 : 1 - Math.exp(-dt * 11);
      state.smoothX += (state.pointerX - state.smoothX) * lerpPointer;
      state.smoothY += (state.pointerY - state.smoothY) * lerpPointer;

      var maxDelta = 0;
      function stepToward(current, target, rate) {
        var next = current + (target - current) * (1 - Math.exp(-dt * rate));
        if (Math.abs(next - target) < 0.002) next = target;
        var delta = Math.abs(next - current);
        if (delta > maxDelta) maxDelta = delta;
        return next;
      }

      var presenceTarget = state.hovering ? 1 : 0;
      state.pointerPresence = stepToward(state.pointerPresence, presenceTarget, state.hovering ? 5.5 : 2.6);

      var pinTarget = state.pinned ? 1 : 0;
      state.pinnedBlend = stepToward(state.pinnedBlend, pinTarget, state.pinned ? 2.6 : 3.4);

      var hoveringBridge = state.hovering && isOverBridge(state.smoothX, state.smoothY);
      var bridgeTarget = Math.max(hoveringBridge ? 1 : 0, state.pinnedBlend * 0.86);
      if (state.hovering && !hoveringBridge && state.smoothX > 470) {
        // Gentle bridge spill when hovering near the west approach ramp
        var approachGlow = smoothstep(470, 650, state.smoothX) * 0.55;
        if (approachGlow > bridgeTarget) bridgeTarget = approachGlow;
      }
      var idleDecay = !state.hovering && !state.pinned;
      state.bridgeEnergy = stepToward(state.bridgeEnergy, bridgeTarget, bridgeTarget > state.bridgeEnergy ? 2.6 : (idleDecay ? 2.8 : 1.45));

      if (hoveringBridge || state.pinned) {
        if (hoveringBridge) {
          state.bridgeOriginX += (state.smoothX - state.bridgeOriginX) * (1 - Math.exp(-dt * 2.5));
        }
        var prevWave = state.bridgeWaveRadius;
        state.bridgeWaveRadius = Math.min(920, state.bridgeWaveRadius + dt * (reducedMotion ? 2000 : 520));
        if (Math.abs(state.bridgeWaveRadius - prevWave) > 0.5) maxDelta = Math.max(maxDelta, 0.05);
      } else if (state.bridgeEnergy < 0.02) {
        state.bridgeWaveRadius = 0;
      }

      // Monumental Paço Episcopal + Bell Tower zone
      var palaceDist = Math.hypot(state.smoothX - 160, state.smoothY - 96);
      var palaceHover = state.pointerPresence * smoothstep(235, 65, palaceDist);
      var palaceTarget = Math.max(palaceHover, state.pinnedBlend * 0.78);
      state.palaceEnergy = stepToward(state.palaceEnergy, palaceTarget, palaceTarget > state.palaceEnergy ? 3.2 : (idleDecay ? 2.9 : 1.5));

      // Rabelo boat & wooden pier & twin historic pillars
      var rabeloTarget = Math.max(
        state.pointerPresence * smoothstep(210, 45, Math.hypot(state.smoothX - 498, state.smoothY - 350)),
        state.pinnedBlend * 0.9
      );
      state.rabeloEnergy = stepToward(state.rabeloEnergy, rabeloTarget, rabeloTarget > state.rabeloEnergy ? 4.0 : (idleDecay ? 3.0 : 1.6));

      var pierTarget = Math.max(
        state.pointerPresence * smoothstep(190, 40, Math.hypot(state.smoothX - 325, state.smoothY - 344)),
        state.pinnedBlend * 0.85
      );
      state.pierEnergy = stepToward(state.pierEnergy, pierTarget, pierTarget > state.pierEnergy ? 4.0 : (idleDecay ? 3.0 : 1.6));

      var pillarsTarget = Math.max(
        state.pointerPresence * smoothstep(185, 45, Math.hypot(state.smoothX - 696, state.smoothY - 278)),
        state.bridgeEnergy * 0.75,
        state.pinnedBlend * 0.85
      );
      state.pillarsEnergy = stepToward(state.pillarsEnergy, pillarsTarget, 3.2);

      // Per-window proximity and lingering warmth
      var maxActive = Math.max(
        state.pointerPresence,
        state.pinnedBlend,
        state.bridgeEnergy,
        state.palaceEnergy,
        state.rabeloEnergy,
        state.pierEnergy,
        state.pillarsEnergy
      );

      var winDownRate = idleDecay ? 2.9 : 1.35;
      for (var i = 0; i < scene.windows.length; i++) {
        var win = scene.windows[i];
        var d = Math.hypot(win.x - state.smoothX, win.y - state.smoothY);
        var radius = (win.group === "gaia" ? 175 : 190) * win.radiusJitter;
        var prox = state.pointerPresence * smoothstep(radius, 28, d);
        var target = prox;

        if (win.group === "palace") {
          target = Math.max(target, state.palaceEnergy * (win.pinnedLit ? 0.95 : 0.45));
        } else if (win.group === "gaia") {
          target = Math.max(target, state.bridgeEnergy * (win.pinnedLit ? 0.72 : 0.3));
        } else {
          if (win.pinnedLit) {
            target = Math.max(target, state.pinnedBlend * 0.76);
          } else {
            target = Math.max(target, state.pinnedBlend * 0.18);
          }
        }

        win.energy = stepToward(win.energy, target, target > win.energy ? 3.8 : winDownRate);
        if (win.energy > maxActive) maxActive = win.energy;
      }

      // Ribeira waterfront arcades
      var arcDownRate = idleDecay ? 3.0 : 1.45;
      for (var a = 0; a < scene.arcades.length; a++) {
        var arc = scene.arcades[a];
        var ad = Math.hypot(arc.x - state.smoothX, arc.y - state.smoothY);
        var arcTarget = Math.max(
          state.pointerPresence * smoothstep(205, 35, ad),
          state.pinnedBlend * 0.86
        );
        arc.energy = stepToward(arc.energy, arcTarget, arcTarget > arc.energy ? 4.2 : arcDownRate);
        if (arc.energy > maxActive) maxActive = arc.energy;
      }

      // Bridge lamp wave propagation outward from cursor entry point
      var nodeDownRate = idleDecay ? 3.0 : 1.6;
      function updateBridgeNodes(list, extraHoverBoost) {
        for (var k = 0; k < list.length; k++) {
          var node = list[k];
          var waveDist = Math.abs(node.x - state.bridgeOriginX);
          var waveFront = smoothstep(state.bridgeWaveRadius + 90, state.bridgeWaveRadius - 60, waveDist);
          var localProx = state.pointerPresence * smoothstep(160, 25, Math.hypot(node.x - state.smoothX, node.y - state.smoothY));
          var target = Math.max(state.bridgeEnergy * waveFront, localProx * extraHoverBoost);
          node.energy = stepToward(node.energy, target, target > node.energy ? 5.2 : nodeDownRate);
          if (node.energy > maxActive) maxActive = node.energy;
        }
      }

      updateBridgeNodes(scene.upperLamps, 0.95);
      updateBridgeNodes(scene.lowerLamps, 1.0);
      updateBridgeNodes(scene.archNodes, 0.9);

      // Porto Metro crossing on the upper deck (easter egg triggered by bridge linger or pinned night mode)
      if (!reducedMotion) {
        if (state.metro.cooldown > 0) {
          state.metro.cooldown -= dt;
        }
        if (hoveringBridge) {
          state.bridgeHoverSeconds += dt;
          if (state.bridgeHoverSeconds > 1.05 && !state.metro.active && state.metro.cooldown <= 0) {
            launchMetro(state.smoothX < 960 ? 1 : -1);
          }
        } else {
          state.bridgeHoverSeconds = Math.max(0, state.bridgeHoverSeconds - dt * 2);
        }

        if (state.pinned && !state.metro.active && state.metro.cooldown <= 0) {
          launchMetro();
        }

        if (state.metro.active) {
          state.metro.x += state.metro.direction * state.metro.speed * dt;
          maxActive = Math.max(maxActive, 1);

          // Occasional delicate pantograph spark when passing an overhead catenary mast
          for (var m = 0; m < CATENARY_MASTS.length; m++) {
            if (m !== state.metro.lastMastIdx && Math.abs(state.metro.x - CATENARY_MASTS[m][0]) < 4.5) {
              state.metro.lastMastIdx = m;
              if (Math.random() < 0.42) {
                state.sparks.push({
                  x: CATENARY_MASTS[m][0],
                  y: CATENARY_MASTS[m][1] + 2,
                  life: 0.14,
                  maxLife: 0.14
                });
              }
            }
          }

          if (state.metro.x > 1348 || state.metro.x < 448) {
            state.metro.active = false;
            state.metro.cooldown = state.pinned ? 12.5 : 4.5;
          }
        }

        for (var sp = state.sparks.length - 1; sp >= 0; sp--) {
          state.sparks[sp].life -= dt;
          if (state.sparks[sp].life <= 0) {
            state.sparks.splice(sp, 1);
          } else {
            maxActive = Math.max(maxActive, 0.5);
          }
        }
      }

      return { maxActive: maxActive, maxDelta: maxDelta };
    }

    function paintFloodlightMask() {
      maskCtx.clearRect(0, 0, MASK_W, MASK_H);
      maskCtx.globalCompositeOperation = "lighter";

      function addRadial(x, y, radius, alpha) {
        if (alpha <= 0.005) return;
        var mx = x * MASK_SCALE;
        var my = y * MASK_SCALE;
        var mr = radius * MASK_SCALE;
        var g = maskCtx.createRadialGradient(mx, my, 0, mx, my, mr);
        g.addColorStop(0, "rgba(255,255,255," + clamp(alpha, 0, 1).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(255,255,255," + (clamp(alpha, 0, 1) * 0.42).toFixed(3) + ")");
        g.addColorStop(1, "rgba(255,255,255,0)");
        maskCtx.fillStyle = g;
        maskCtx.beginPath();
        maskCtx.arc(mx, my, mr, 0, Math.PI * 2);
        maskCtx.fill();
      }

      // Soft cursor architectural lantern
      if (state.pointerPresence > 0.01) {
        addRadial(state.smoothX, state.smoothY, 175, state.pointerPresence * 0.85);
      }

      // Ponte Luís I golden floodlight wash along the arch, decks, and monumental piers
      if (state.bridgeEnergy > 0.01) {
        for (var i = 0; i < scene.archNodes.length; i++) {
          var an = scene.archNodes[i];
          if (an.energy > 0.02) {
            addRadial(an.x, an.y, 38, an.energy * 0.36);
          }
        }
        for (var u = 0; u < scene.upperLamps.length; u += 2) {
          var ul = scene.upperLamps[u];
          if (ul.energy > 0.02) {
            addRadial(ul.x, ul.y + 5, 30, ul.energy * 0.30);
          }
        }
        for (var l = 0; l < scene.lowerLamps.length; l += 2) {
          var ll = scene.lowerLamps[l];
          if (ll.energy > 0.02) {
            addRadial(ll.x, ll.y, 30, ll.energy * 0.36);
          }
        }
        // West and east stone piers + vertical iron lattice towers
        var westE = scene.archNodes[0].energy;
        var eastE = scene.archNodes[scene.archNodes.length - 1].energy;
        if (westE > 0.02) {
          addRadial(736, 282, 54, westE * 0.74);
          addRadial(742, 214, 52, westE * 0.68);
        }
        if (eastE > 0.02) {
          addRadial(1268, 280, 56, eastE * 0.76);
          addRadial(1268, 192, 56, eastE * 0.72);
        }
      }

      // Paço Episcopal & Bell Tower facade wash
      if (state.palaceEnergy > 0.01) {
        addRadial(174, 102, 118, state.palaceEnergy * 0.72);
        addRadial(87, 88, 60, state.palaceEnergy * 0.65);
      }

      // Twin historic suspension-bridge pillars
      if (state.pillarsEnergy > 0.01) {
        addRadial(696, 282, 52, state.pillarsEnergy * 0.65);
      }

      // Gentle citywide architectural wash when full night mode is pinned
      if (state.pinnedBlend > 0.01) {
        addRadial(140, 275, 165, state.pinnedBlend * 0.42);
        addRadial(330, 275, 175, state.pinnedBlend * 0.42);
        addRadial(500, 255, 150, state.pinnedBlend * 0.38);
      }

      maskCtx.globalCompositeOperation = "source-over";
    }

    function drawGlowDot(x, y, coreR, haloR, r, g, b, alpha) {
      if (alpha <= 0.005) return;
      var grad = ctx.createRadialGradient(x, y, 0, x, y, haloR);
      grad.addColorStop(0, "rgba(" + r + "," + g + "," + b + "," + clamp(alpha * 0.65, 0, 1).toFixed(3) + ")");
      grad.addColorStop(0.35, "rgba(" + r + "," + g + "," + b + "," + clamp(alpha * 0.22, 0, 1).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(" + r + "," + g + "," + b + ",0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, haloR, 0, Math.PI * 2);
      ctx.fill();

      if (coreR > 0) {
        ctx.fillStyle = "rgba(255,244,212," + clamp(alpha * 0.95, 0, 1).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(x, y, coreR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawSkyAtmosphereAndStars(t) {
      var globalNight = Math.max(state.pointerPresence * 0.72, state.pinnedBlend, state.bridgeEnergy * 0.85);
      if (globalNight < 0.01) return;

      // Subtle warm atmospheric haze radiating behind illuminated architecture
      if (state.bridgeEnergy > 0.02) {
        var bg = ctx.createRadialGradient(984, 240, 20, 984, 240, 310);
        bg.addColorStop(0, "rgba(255, 178, 66, " + (state.bridgeEnergy * 0.095).toFixed(3) + ")");
        bg.addColorStop(0.6, "rgba(255, 148, 42, " + (state.bridgeEnergy * 0.032).toFixed(3) + ")");
        bg.addColorStop(1, "rgba(255, 148, 42, 0)");
        ctx.fillStyle = bg;
        ctx.fillRect(620, 40, 724, 320);
      }

      if (state.pointerPresence > 0.02) {
        var cg = ctx.createRadialGradient(state.smoothX, state.smoothY, 0, state.smoothX, state.smoothY, 170);
        cg.addColorStop(0, "rgba(255, 190, 82, " + (state.pointerPresence * 0.085).toFixed(3) + ")");
        cg.addColorStop(0.55, "rgba(255, 158, 52, " + (state.pointerPresence * 0.028).toFixed(3) + ")");
        cg.addColorStop(1, "rgba(255, 158, 52, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(state.smoothX, state.smoothY, 170, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pinpoint stars strictly in the clear upper sky
      for (var s = 0; s < scene.stars.length; s++) {
        var star = scene.stars[s];
        var twinkle = reducedMotion ? 0.8 : 0.55 + 0.45 * Math.sin(t * star.rate + star.phase);
        var localLift = state.pointerPresence * smoothstep(380, 70, Math.abs(star.x - state.smoothX));
        var starAlpha = Math.max(localLift * 0.55, state.pinnedBlend * 0.48, state.bridgeEnergy * 0.34) * twinkle;
        if (starAlpha < 0.02) continue;

        ctx.fillStyle = star.warm
          ? "rgba(255, 238, 198, " + starAlpha.toFixed(3) + ")"
          : "rgba(218, 232, 250, " + starAlpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawWindowsAndArcades(t) {
      // Illuminated building windows
      for (var i = 0; i < scene.windows.length; i++) {
        var w = scene.windows[i];
        if (w.energy < 0.015) continue;

        var breathe = reducedMotion ? 1 : 0.93 + 0.07 * Math.sin(t * w.flickerRate + w.phase);
        var a = w.energy * w.baseBrightness * breathe;
        var c = w.color;

        // Soft warm spill around the window frame
        var haloR = w.group === "palace" ? 13 : w.group === "gaia" ? 7 : 10;
        var grad = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, haloR);
        grad.addColorStop(0, "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (a * 0.42).toFixed(3) + ")");
        grad.addColorStop(1, "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(w.x, w.y, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp illuminated window pane
        ctx.fillStyle = "rgba(" + c[0] + "," + Math.min(255, c[1] + 24) + "," + Math.min(255, c[2] + 45) + "," + clamp(a * 0.95, 0, 1).toFixed(3) + ")";
        ctx.fillRect(w.x - w.w * 0.5, w.y - w.h * 0.5, w.w, w.h);
      }

      // Cais da Ribeira arched waterfront cafes
      for (var k = 0; k < scene.arcades.length; k++) {
        var arc = scene.arcades[k];
        if (arc.energy < 0.015) continue;
        var flicker = reducedMotion ? 1 : 0.91 + 0.09 * Math.sin(t * 2.1 + arc.phase);
        var aa = arc.energy * arc.warmth * flicker;

        // Warm tavern glow spilling outward across the arched doorway
        var ag = ctx.createRadialGradient(arc.x, arc.y, 1, arc.x, arc.y + 1, 16);
        ag.addColorStop(0, "rgba(255, 198, 92, " + (aa * 0.72).toFixed(3) + ")");
        ag.addColorStop(0.45, "rgba(255, 152, 48, " + (aa * 0.28).toFixed(3) + ")");
        ag.addColorStop(1, "rgba(255, 132, 32, 0)");
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(arc.x, arc.y, 16, 0, Math.PI * 2);
        ctx.fill();

        // Small arched tavern doorway core
        ctx.fillStyle = "rgba(255, 224, 146, " + clamp(aa * 0.85, 0, 1).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(arc.x, arc.y - 0.5, 2.3, Math.PI, 0);
        ctx.lineTo(arc.x + 2.3, arc.y + 3.2);
        ctx.lineTo(arc.x - 2.3, arc.y + 3.2);
        ctx.closePath();
        ctx.fill();
      }
    }

    function drawWaterfrontAndBridgeLights(t) {
      // Wooden pier bollard lanterns
      if (state.pierEnergy > 0.015) {
        var pf = reducedMotion ? 1 : 0.94 + 0.06 * Math.sin(t * 1.9);
        drawGlowDot(277, 340, 1.5, 14, 255, 196, 86, state.pierEnergy * pf);
        drawGlowDot(384, 349, 1.3, 12, 255, 188, 76, state.pierEnergy * 0.88 * pf);
      }

      // Moored Rabelo boat bobbing bow lantern
      if (state.rabeloEnergy > 0.015) {
        var bob = reducedMotion ? 0 : Math.sin(t * 1.75) * 0.75;
        var rf = reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(t * 3.1 + 1.2);
        drawGlowDot(468, 352 + bob, 1.7, 17, 255, 184, 68, state.rabeloEnergy * rf);
        drawGlowDot(532, 352 - bob * 0.6, 1.0, 9, 255, 152, 54, state.rabeloEnergy * 0.55);
      }

      // Twin historic Ponte Pênsil stone pillars
      if (state.pillarsEnergy > 0.015) {
        drawGlowDot(686, 273, 1.2, 16, 255, 188, 78, state.pillarsEnergy * 0.82);
        drawGlowDot(706, 273, 1.2, 16, 255, 188, 78, state.pillarsEnergy * 0.82);
      }

      // Ponte Luís I arch floodlights & pier portals
      for (var n = 0; n < scene.archNodes.length; n++) {
        var node = scene.archNodes[n];
        if (node.energy < 0.015) continue;
        drawGlowDot(node.x, node.y, 1.0, 17, 255, 182, 62, node.energy * 0.56);
      }

      // Lower roadway golden string of lamps
      for (var l = 0; l < scene.lowerLamps.length; l++) {
        var ll = scene.lowerLamps[l];
        if (ll.energy < 0.015) continue;
        drawGlowDot(ll.x, ll.y, 1.35, 12, 255, 202, 92, ll.energy * 0.92);
      }

      // Upper deck lamps + subtle catenary mast accents
      for (var u = 0; u < scene.upperLamps.length; u++) {
        var ul = scene.upperLamps[u];
        if (ul.energy < 0.015) continue;
        drawGlowDot(ul.x, ul.y, 1.15, 10, 255, 208, 104, ul.energy * 0.84);
      }

      if (state.bridgeEnergy > 0.02) {
        for (var m = 0; m < CATENARY_MASTS.length; m++) {
          var mx = CATENARY_MASTS[m][0];
          var my = CATENARY_MASTS[m][1];
          var mw = smoothstep(state.bridgeWaveRadius + 60, state.bridgeWaveRadius - 60, Math.abs(mx - state.bridgeOriginX));
          var ma = state.bridgeEnergy * mw * 0.55;
          if (ma > 0.02) {
            drawGlowDot(mx, my + 2, 0.85, 7, 255, 224, 150, ma);
          }
        }

        // West & east stone pier medallions and Gaia arched gateway
        var westE = scene.archNodes[0].energy;
        var eastE = scene.archNodes[scene.archNodes.length - 1].energy;
        if (westE > 0.02) {
          drawGlowDot(731, 283, 1.4, 20, 255, 186, 68, westE * 0.8);
        }
        if (eastE > 0.02) {
          drawGlowDot(1268, 275, 1.4, 22, 255, 186, 68, eastE * 0.82);
          drawGlowDot(1287, 298, 2.2, 18, 255, 178, 62, eastE * 0.95);
        }
      }
    }

    function drawPortoMetro() {
      if (!state.metro.active) return;
      var mx = state.metro.x;
      // Fade cleanly into and out of the bridge margins
      var edgeFade = smoothstep(452, 502, mx) * smoothstep(1340, 1292, mx);
      if (edgeFade <= 0.01) return;

      var my = upperRailY(mx) - 2.4;
      var dir = state.metro.direction;

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(UPPER_ANGLE);

      // Soft warm ambient halo around the illuminated tram
      var ambient = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
      ambient.addColorStop(0, "rgba(255, 214, 118, " + (0.38 * edgeFade).toFixed(3) + ")");
      ambient.addColorStop(1, "rgba(255, 184, 68, 0)");
      ctx.fillStyle = ambient;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();

      // Forward headlight beam cone along the upper deck track
      var beamX = dir * 21;
      var beamTipX = dir * 56;
      var beamGrad = ctx.createLinearGradient(beamX, 0, beamTipX, 0);
      beamGrad.addColorStop(0, "rgba(255, 246, 210, " + (0.58 * edgeFade).toFixed(3) + ")");
      beamGrad.addColorStop(1, "rgba(255, 220, 130, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(beamX, -1.6);
      ctx.lineTo(beamTipX, -5.8);
      ctx.lineTo(beamTipX, 4.4);
      ctx.lineTo(beamX, 1.6);
      ctx.closePath();
      ctx.fill();

      // Subtle dark tram silhouette bar so the lit passenger windows read crisply
      ctx.fillStyle = "rgba(28, 24, 20, " + (0.55 * edgeFade).toFixed(3) + ")";
      ctx.fillRect(-20.5, -2.5, 41, 4.3);

      // Lit warm-gold passenger cabin windows (two articulated Metro do Porto cars)
      ctx.fillStyle = "rgba(255, 242, 194, " + (0.96 * edgeFade).toFixed(3) + ")";
      var winPositions = [-17.5, -13.0, -8.5, -4.0, 2.0, 6.5, 11.0, 15.5];
      for (var w = 0; w < winPositions.length; w++) {
        ctx.fillRect(winPositions[w], -1.6, 3.0, 2.2);
      }

      // Bright headlight pearl at front and tiny ruby marker at rear
      ctx.fillStyle = "rgba(255, 252, 232, " + (0.98 * edgeFade).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(dir * 20.5, -0.3, 1.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 86, 68, " + (0.85 * edgeFade).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(-dir * 20.5, -0.3, 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Overhead catenary pantograph electrical sparks
      for (var s = 0; s < state.sparks.length; s++) {
        var sp = state.sparks[s];
        var ratio = sp.life / sp.maxLife;
        var sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, 11 * ratio + 3);
        sg.addColorStop(0, "rgba(235, 248, 255, " + (0.95 * ratio).toFixed(3) + ")");
        sg.addColorStop(0.35, "rgba(148, 214, 255, " + (0.48 * ratio).toFixed(3) + ")");
        sg.addColorStop(1, "rgba(110, 185, 255, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 11 * ratio + 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawRiverReflections(t) {
      function drawShimmerColumn(x, waterlineY, strength, spread, depth, r, g, b) {
        if (strength < 0.025) return;
        var bands = 14;
        for (var i = 0; i < bands; i++) {
          var frac = i / (bands - 1);
          var y = waterlineY + frac * depth;
          if (y > SCENE_H - 4) break;
          var wave1 = reducedMotion ? 0 : Math.sin(t * 2.15 - i * 0.72 + x * 0.035);
          var wave2 = reducedMotion ? 0 : Math.cos(t * 1.35 + i * 1.15 - x * 0.022);
          var dx = (wave1 * 3.8 + wave2 * 2.1) * (0.35 + frac * 0.9);
          var shimmer = reducedMotion ? 0.8 : 0.62 + 0.38 * Math.sin(t * 2.7 + i * 1.4 + x * 0.05);
          var w = spread * (1.05 - frac * 0.32) * (0.72 + 0.28 * Math.abs(wave1));
          var a = strength * (1 - frac * 0.62) * shimmer * 0.56;
          if (a < 0.008) continue;

          ctx.fillStyle = "rgba(" + r + "," + g + "," + b + "," + a.toFixed(3) + ")";
          ctx.fillRect(x + dx - w * 0.5, y, w, 1.9 + frac * 0.9);
        }
      }

      // Ribeira waterfront arcades reflecting into the Douro below the quay wall
      for (var k = 0; k < scene.arcades.length; k += 2) {
        var arc = scene.arcades[k];
        if (arc.energy > 0.04) {
          var quayY = arc.x < 260 ? 356 : arc.x < 395 ? 364 : 356;
          drawShimmerColumn(arc.x, quayY, arc.energy * 0.82, 16, 56, 255, 184, 72);
        }
      }

      // Pier & Rabelo boat dedicated reflections
      if (state.pierEnergy > 0.03) {
        drawShimmerColumn(277, 362, state.pierEnergy * 0.9, 10, 48, 255, 194, 86);
        drawShimmerColumn(384, 362, state.pierEnergy * 0.72, 9, 44, 255, 186, 76);
      }
      if (state.rabeloEnergy > 0.03) {
        drawShimmerColumn(468, 360, state.rabeloEnergy * 1.05, 12, 54, 255, 182, 66);
      }

      // Twin pillars & West / East stone piers
      if (state.pillarsEnergy > 0.03) {
        drawShimmerColumn(696, 356, state.pillarsEnergy * 0.72, 16, 54, 255, 182, 70);
      }

      // Bridge lower deck & golden arch reflections across the Douro channel
      for (var l = 0; l < scene.lowerLamps.length; l += 2) {
        var ll = scene.lowerLamps[l];
        if (ll.energy > 0.03) {
          drawShimmerColumn(ll.x, 344, ll.energy * 0.84, 20, 68, 255, 184, 68);
        }
      }

      var westE = scene.archNodes[0].energy;
      var eastE = scene.archNodes[scene.archNodes.length - 1].energy;
      if (westE > 0.03) {
        drawShimmerColumn(736, 350, westE * 0.95, 22, 64, 255, 178, 62);
      }
      if (eastE > 0.03) {
        drawShimmerColumn(1268, 368, eastE * 0.75, 22, 52, 255, 178, 62);
      }

      // Gliding reflection from the Porto Metro crossing overhead
      if (state.metro.active) {
        var mx = state.metro.x;
        var mf = smoothstep(720, 770, mx) * smoothstep(1250, 1210, mx);
        if (mf > 0.02) {
          drawShimmerColumn(mx, 342, mf * 1.1, 34, 72, 255, 224, 134);
        }
      }
    }

    function render(now) {
      var t = now * 0.001;
      clearCanvas();

      ensureInkSprite();

      // 1. Subtle nocturnal horizon atmosphere and pinpoint sky stars
      drawSkyAtmosphereAndStars(t);

      // 2. Ink-masked golden architectural floodlight along real hand-drawn strokes
      if (inkSprite) {
        paintFloodlightMask();
        litInkCtx.globalCompositeOperation = "source-over";
        litInkCtx.clearRect(0, 0, SCENE_W, SCENE_H);
        litInkCtx.drawImage(maskCanvas, 0, 0, SCENE_W, SCENE_H);
        litInkCtx.globalCompositeOperation = "source-in";
        litInkCtx.drawImage(inkSprite, 0, 0);
        litInkCtx.globalCompositeOperation = "source-over";
        ctx.drawImage(litInkCanvas, 0, 0);
      }

      // 3. Illuminated windows, Ribeira cafes, harbor lamps, bridge lights, metro, river shimmer
      drawWindowsAndArcades(t);
      drawWaterfrontAndBridgeLights(t);
      drawPortoMetro();
      drawRiverReflections(t);
    }

    function tick(now) {
      rafId = 0;
      if (!isDark() || document.hidden || !state.inViewport) {
        if (!isDark()) clearCanvas();
        return;
      }

      var dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;

      var sim = updateSimulation(dt);
      render(now);

      var needsNextFrame;
      if (reducedMotion) {
        needsNextFrame = sim.maxDelta > 0.001;
      } else {
        needsNextFrame = state.hovering || state.pinned || state.metro.active || state.sparks.length > 0 || sim.maxActive > 0.003;
      }
      if (needsNextFrame) {
        rafId = requestAnimationFrame(tick);
      } else if (sim.maxActive <= 0.003) {
        clearCanvas();
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
