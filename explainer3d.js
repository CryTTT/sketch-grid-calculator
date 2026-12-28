/**
 * Sketch Grid — 3D Motion Graphics Explainer Engine (Three.js r147)
 * Deterministic timeline (setTime) for both 60fps live WebGL playback and 1080p MP4 export.
 * All measurements strictly in centimeters (cm).
 */
(function (root, factory) {
  root.SketchExplainer3D = factory(root.THREE, root.GridMath);
})(typeof self !== "undefined" ? self : this, function (THREE, GM) {
  "use strict";

  const DURATION = 38.0;
  const SCALE = 0.1; // 10 cm = 1.0 Three.js world unit

  function clamp01(x) {
    return x < 0 ? 0 : x > 1 ? 1 : x;
  }

  function prog(t, t0, t1) {
    if (t1 <= t0) return t >= t0 ? 1 : 0;
    return clamp01((t - t0) / (t1 - t0));
  }

  function easeInOutCubic(x) {
    x = clamp01(x);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutCubic(x) {
    x = clamp01(x);
    return 1 - Math.pow(1 - x, 3);
  }

  function easeOutQuint(x) {
    x = clamp01(x);
    return 1 - Math.pow(1 - x, 5);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function fmt(v) {
    if (GM && GM.fmtCm) return GM.fmtCm(v);
    const r = Math.round(v * 100) / 100;
    const s = r.toFixed(2);
    return s.endsWith("0") ? r.toFixed(1) : s;
  }

  /**
   * Build 6 dynamic chapter metadata entries from the current grid result
   */
  function getChapters(res) {
    const sq = fmt(res.squareCm);
    const ml = fmt(res.marginLeftCm);
    const mt = fmt(res.marginTopCm);
    const em = res.easyMarking;
    return [
      {
        id: 1,
        start: 0.0,
        end: 5.5,
        step: "01 / 06",
        title: "Verify 1:1 Print Scale",
        desc: "Print the A4 strip sheet at 100% Actual Size and verify the 10.0 cm check bar with your scale.",
        badge: "10.0 cm Check Bar"
      },
      {
        id: 2,
        start: 5.5,
        end: 11.0,
        step: "02 / 06",
        title: "Cut Out Strip A & Margin Gauges",
        desc: `Cut along the dashed lines for Strip A (${fmt(em.stripLengthCm)} cm = ${em.stripSquares} squares) and the exact margin gauges.`,
        badge: `${fmt(em.stripLengthCm)} cm Strip · ${ml} & ${mt} cm`
      },
      {
        id: 3,
        start: 11.0,
        end: 18.0,
        step: "03 / 06",
        title: "Mark All Four Margins",
        desc: `Align the gauges flush to the sheet edges to mark ${ml} cm (L/R) and ${mt} cm (T/B), then draw the outer frame.`,
        badge: `Margins: ${ml} cm L/R · ${mt} cm T/B`
      },
      {
        id: 4,
        start: 18.0,
        end: 26.0,
        step: "04 / 06",
        title: `Slide Strip A Across (${em.stripRepeatsX}× = ${res.inputs.cols} Cols)`,
        desc: `Align 0 on the left border, tick ${em.stripSquares} squares (${fmt(em.stripLengthCm)} cm), slide & repeat across top and bottom edges.`,
        badge: `${res.inputs.cols} Cols · +${sq} cm`
      },
      {
        id: 5,
        start: 26.0,
        end: 32.0,
        step: "05 / 06",
        title: `Rotate 90° for Rows (${em.stripRepeatsY}× = ${res.inputs.rows} Rows)`,
        desc: `Rotate the exact same strip vertically, slide ${em.stripRepeatsY}× down the left edge, and copy to the right edge.`,
        badge: `${res.inputs.rows} Rows · +${sq} cm`
      },
      {
        id: 6,
        start: 32.0,
        end: 38.0,
        step: "06 / 06",
        title: "Connect Lines & Verify Diagonal",
        desc: `Connect matching edge ticks to form ${res.inputs.cols * res.inputs.rows} exact ${sq} × ${sq} cm squares. Verify diagonal = ${fmt(res.diagonalCm)} cm.`,
        badge: `Diagonal ${fmt(res.diagonalCm)} cm ✓`
      }
    ];
  }

  /**
   * High-res CanvasTexture for the A4 Printed Ruler Sheet (21.0 x 29.7 cm)
   */
  function createA4PrintTexture(res) {
    const w = 1050;
    const h = 1485; // exact 21.0 : 29.7 ratio (50 px per cm)
    const PX = 50;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    // Subtle paper edge hairline
    ctx.strokeStyle = "#e2e0d8";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    const em = res.easyMarking;
    const sq = res.squareCm;
    const stripLen = em.stripLengthCm;

    function drawStrip(xCm, label) {
      const yTop = 1.2;
      const sw = 3.6;
      ctx.save();
      ctx.strokeStyle = "#333330";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 7]);
      ctx.strokeRect(xCm * PX, yTop * PX, sw * PX, stripLen * PX);
      ctx.setLineDash([]);

      for (let i = 0; i <= em.stripSquares; i++) {
        const y = (yTop + i * sq) * PX;
        ctx.strokeStyle = "#141413";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(xCm * PX, y);
        ctx.lineTo((xCm + 1.0) * PX, y);
        ctx.moveTo((xCm + sw - 1.0) * PX, y);
        ctx.lineTo((xCm + sw) * PX, y);
        ctx.stroke();

        ctx.fillStyle = "#141413";
        ctx.font = "700 18px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${i} (${fmt(i * sq)})`, (xCm + sw / 2) * PX, y + (i === 0 ? 22 : -8));
      }

      ctx.save();
      ctx.translate((xCm + sw / 2) * PX, (yTop + stripLen / 2) * PX);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#77746b";
      ctx.font = "600 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, 0, 5);
      ctx.restore();
      ctx.restore();
    }

    drawStrip(1.0, `STRIP A · ${em.stripSquares} × ${fmt(sq)} cm`);
    drawStrip(5.1, `STRIP B · ${em.stripSquares} × ${fmt(sq)} cm`);

    // 10.0 cm Calibration Bar at top-right (x: 9.8..19.8 cm, y: 2.2 cm)
    const calX = 9.8 * PX;
    const calY = 2.6 * PX;
    ctx.fillStyle = "#141413";
    ctx.font = "700 20px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("PRINTER 1:1 CHECK BAR (10.0 cm)", calX, calY - 26);

    ctx.strokeStyle = "#141413";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(calX, calY);
    ctx.lineTo(calX + 10 * PX, calY);
    ctx.stroke();

    for (let c = 0; c <= 10; c++) {
      const tx = calX + c * PX;
      ctx.beginPath();
      ctx.moveTo(tx, calY);
      ctx.lineTo(tx, calY + (c % 5 === 0 ? 34 : 22));
      ctx.stroke();
      ctx.font = "700 16px monospace";
      ctx.textAlign = "center";
      ctx.fillText(String(c), tx, calY + 54);
    }

    // Margin Gauges (x: 9.8 cm, y: 5.8 cm & 9.2 cm)
    ctx.fillStyle = "#141413";
    ctx.font = "700 20px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("1:1 MARGIN GAUGES", calX, 5.4 * PX);

    const gauges = [
      { name: `L / R MARGIN: ${fmt(res.marginLeftCm)} cm`, wCm: res.marginLeftCm, yCm: 6.2 },
      { name: `T / B MARGIN: ${fmt(res.marginTopCm)} cm`, wCm: res.marginTopCm, yCm: 9.4 }
    ];
    gauges.forEach(function (g) {
      ctx.fillStyle = "#57554f";
      ctx.font = "700 17px monospace";
      ctx.textAlign = "left";
      ctx.fillText(g.name, calX, g.yCm * PX - 12);

      ctx.fillStyle = "rgba(200, 75, 40, 0.14)";
      ctx.fillRect(calX, g.yCm * PX, g.wCm * PX, 2.0 * PX);
      ctx.strokeStyle = "#c84b28";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(calX, g.yCm * PX, g.wCm * PX, 2.0 * PX);
      ctx.setLineDash([]);
    });

    // Summary Box
    ctx.strokeStyle = "#cfccc2";
    ctx.lineWidth = 2;
    ctx.strokeRect(calX, 13.0 * PX, 10.0 * PX, 7.6 * PX);
    ctx.fillStyle = "#141413";
    ctx.font = "700 22px sans-serif";
    ctx.fillText("SKETCH GRID SETUP", calX + 20, 13.8 * PX);
    ctx.font = "600 18px monospace";
    ctx.fillStyle = "#44423d";
    ctx.fillText(`Sheet: ${fmt(res.inputs.sheetWidthCm)} × ${fmt(res.inputs.sheetHeightCm)} cm`, calX + 20, 14.8 * PX);
    ctx.fillText(`Grid:  ${res.inputs.cols} × ${res.inputs.rows} (${fmt(sq)} cm)`, calX + 20, 15.6 * PX);
    ctx.fillText(`Area:  ${fmt(res.gridWidthCm)} × ${fmt(res.gridHeightCm)} cm`, calX + 20, 16.4 * PX);
    ctx.fillText(`Diag:  ${fmt(res.diagonalCm)} cm`, calX + 20, 17.2 * PX);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * High-res CanvasTexture for Cut-Out Strip A (3.6 cm wide x stripLen cm long)
   */
  function createStripTexture(res) {
    const em = res.easyMarking;
    const sq = res.squareCm;
    const stripLen = em.stripLengthCm;
    const PX = 64;
    const w = Math.round(3.6 * PX);
    const h = Math.round(stripLen * PX);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#fdf6e7";
    ctx.fillRect(0, 0, w, h);

    // Subtle accent outer crisp edge
    ctx.strokeStyle = "#c84b28";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    for (let i = 0; i <= em.stripSquares; i++) {
      const y = Math.min(h - 3, Math.max(3, i * sq * PX));
      const isEnd = i === 0 || i === em.stripSquares;
      ctx.strokeStyle = isEnd ? "#c84b28" : "#161615";
      ctx.lineWidth = isEnd ? 5 : 4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w * 0.34, y);
      ctx.moveTo(w * 0.66, y);
      ctx.lineTo(w, y);
      ctx.stroke();

      ctx.strokeStyle = "rgba(22,22,21,0.16)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(w * 0.34, y);
      ctx.lineTo(w * 0.66, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = isEnd ? "#c84b28" : "#161615";
      ctx.font = "700 22px monospace";
      ctx.textAlign = "center";
      const labelY = i === 0 ? 28 : i === em.stripSquares ? h - 14 : y - 10;
      ctx.fillText(`${fmt(i * sq)}`, w / 2, labelY);
    }

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "rgba(22, 22, 21, 0.38)";
    ctx.font = "700 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`STRIP A · ${em.stripSquares} × ${fmt(sq)} cm`, 0, 7);
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * High-res CanvasTexture for a Margin Gauge Cutout (exact widthCm x 5.2 cm)
   */
  function createMarginGaugeTexture(widthCm, labelText) {
    const PX = 140;
    const w = Math.max(120, Math.round(widthCm * PX));
    const h = Math.round(5.2 * PX);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#fff7f4";
    ctx.fillRect(0, 0, w, h);

    // Subtle vermilion hatching
    ctx.strokeStyle = "rgba(200, 75, 40, 0.16)";
    ctx.lineWidth = 3;
    for (let d = -h; d < w + h; d += 26) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + h, h);
      ctx.stroke();
    }

    ctx.strokeStyle = "#c84b28";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "#9e3315";
    ctx.font = "700 40px monospace";
    ctx.textAlign = "center";
    ctx.fillText(labelText, 0, 14);
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Brushed Steel 30 cm Scale Texture
   */
  function createSteelRulerTexture() {
    const w = 1500;
    const h = 190;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#d8dad6");
    grad.addColorStop(0.5, "#eceee9");
    grad.addColorStop(1, "#c8cac4");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Brushed lines
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // 0..30 cm ticks (left pad 30px, 48px per cm -> 1440px)
    const startX = 30;
    const pxPerCm = 48;
    ctx.strokeStyle = "#1b1c1a";
    ctx.fillStyle = "#1b1c1a";
    for (let mm = 0; mm <= 300; mm++) {
      const x = startX + (mm / 10) * pxPerCm;
      const isCm = mm % 10 === 0;
      const isHalf = mm % 5 === 0 && !isCm;
      const tickH = isCm ? 46 : isHalf ? 32 : 18;
      ctx.lineWidth = isCm ? 2.6 : 1.4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, tickH);
      ctx.stroke();
      if (isCm) {
        ctx.font = "700 22px monospace";
        ctx.textAlign = "center";
        ctx.fillText(String(mm / 10), x, 76);
      }
    }

    ctx.fillStyle = "#5c5b55";
    ctx.font = "600 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("STAINLESS STEEL  ·  30 cm", w / 2, 145);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Subtle studio drafting mat dot-grid texture
   */
  function createDeskTexture() {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#dedad0";
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = "#c5c0b4";
    const step = 32;
    for (let x = step / 2; x < size; x += step) {
      for (let y = step / 2; y < size; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 22);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Tactile 3D Hexagonal Drafting Pencil (tip at local origin 0,0,0!)
   */
  function createDraftingPencil() {
    const group = new THREE.Group();
    const tilt = new THREE.Group();
    // Tilt naturally at 30 deg from vertical so tip sits precisely at (0,0,0)
    tilt.rotation.z = -0.52;
    tilt.rotation.x = 0.22;

    // Graphite tip (height 0.14)
    const tipGeo = new THREE.ConeGeometry(0.022, 0.14, 12);
    tipGeo.rotateX(Math.PI);
    tipGeo.translate(0, 0.07, 0);
    const tipMesh = new THREE.Mesh(
      tipGeo,
      new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.45, metalness: 0.15 })
    );
    tilt.add(tipMesh);

    // Cedar wood cone (0.14 -> 0.44)
    const woodGeo = new THREE.CylinderGeometry(0.072, 0.022, 0.30, 12);
    woodGeo.translate(0, 0.29, 0);
    const woodMesh = new THREE.Mesh(
      woodGeo,
      new THREE.MeshStandardMaterial({ color: 0xdab488, roughness: 0.72 })
    );
    tilt.add(woodMesh);

    // Hexagonal matte obsidian shaft (0.44 -> 2.10)
    const shaftGeo = new THREE.CylinderGeometry(0.074, 0.074, 1.66, 6);
    shaftGeo.translate(0, 1.27, 0);
    const shaftMesh = new THREE.Mesh(
      shaftGeo,
      new THREE.MeshStandardMaterial({ color: 0x20201f, roughness: 0.42, metalness: 0.08 })
    );
    shaftMesh.castShadow = true;
    tilt.add(shaftMesh);

    // Brushed brass ferrule (2.10 -> 2.28)
    const ferGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.18, 16);
    ferGeo.translate(0, 2.19, 0);
    const ferMesh = new THREE.Mesh(
      ferGeo,
      new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 0.3, metalness: 0.85 })
    );
    tilt.add(ferMesh);

    // Vermilion eraser cap (2.28 -> 2.44)
    const erGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.16, 16);
    erGeo.translate(0, 2.36, 0);
    const erMesh = new THREE.Mesh(
      erGeo,
      new THREE.MeshStandardMaterial({ color: 0xc84b28, roughness: 0.6 })
    );
    tilt.add(erMesh);

    group.add(tilt);
    return group;
  }

  /**
   * Main Controller Factory
   */
  function create(container, res, options) {
    const opts = options || {};
    const onUpdateHud = typeof opts.onUpdateHud === "function" ? opts.onUpdateHud : function () {};

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: Boolean(opts.preserveDrawingBuffer)
    });
    renderer.setPixelRatio(opts.pixelRatio || Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe0dcd2);
    scene.fog = new THREE.Fog(0xe0dcd2, 18, 36);

    const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 100);
    camera.position.set(0, 8.2, 7.6);
    camera.lookAt(0, 0, 0);

    // Three-point Architectural Studio Lighting
    const hemi = new THREE.HemisphereLight(0xfffdf8, 0xd8d2c6, 0.85);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffaf2, 0.92);
    key.position.set(6.5, 12.5, 7.2);
    key.castShadow = true;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 28;
    const dShadow = 7.5;
    key.shadow.camera.left = -dShadow;
    key.shadow.camera.right = dShadow;
    key.shadow.camera.top = dShadow;
    key.shadow.camera.bottom = -dShadow;
    key.shadow.bias = -0.0004;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xdce8f8, 0.32);
    rim.position.set(-7.5, 5.0, -6.5);
    scene.add(rim);

    // Drafting Studio Tabletop
    const deskTex = createDeskTexture();
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ map: deskTex, roughness: 0.92, metalness: 0.0 })
    );
    desk.rotation.x = -Math.PI / 2;
    desk.position.y = 0;
    desk.receiveShadow = true;
    scene.add(desk);

    // Geometry constants from `res` (10 cm = 1 world unit)
    const sheetW = res.inputs.sheetWidthCm * SCALE;
    const sheetH = res.inputs.sheetHeightCm * SCALE;
    const ml = res.marginLeftCm * SCALE;
    const mr = res.marginRightCm * SCALE;
    const mt = res.marginTopCm * SCALE;
    const mb = res.marginBottomCm * SCALE;
    const gw = res.gridWidthCm * SCALE;
    const gh = res.gridHeightCm * SCALE;
    const sq = res.squareCm * SCALE;
    const cols = res.inputs.cols;
    const rows = res.inputs.rows;
    const em = res.easyMarking;
    const stripW = 3.6 * SCALE;
    const stripLen = em.stripLengthCm * SCALE;

    // World coordinates of A1 outer frame corners (sheet centered at 0,0)
    const sheetLeft = -sheetW / 2;
    const sheetRight = sheetW / 2;
    const sheetTop = -sheetH / 2;
    const sheetBottom = sheetH / 2;
    const gx0 = sheetLeft + ml;
    const gx1 = gx0 + gw;
    const gz0 = sheetTop + mt;
    const gz1 = gz0 + gh;

    // ------------------------------------------------------------
    // 1. Dynamic CanvasTexture for the A1 Sheet (2048 px wide!)
    // ------------------------------------------------------------
    const a1Canvas = document.createElement("canvas");
    a1Canvas.width = 2048;
    a1Canvas.height = Math.round(2048 * (sheetH / sheetW));
    const a1Ctx = a1Canvas.getContext("2d");
    const a1Tex = new THREE.CanvasTexture(a1Canvas);
    a1Tex.anisotropy = 8;
    a1Tex.encoding = THREE.sRGBEncoding;

    const a1Geo = new THREE.BoxGeometry(sheetW, 0.022, sheetH);
    const a1EdgeMat = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.85 });
    const a1TopMat = new THREE.MeshStandardMaterial({ map: a1Tex, roughness: 0.86, metalness: 0.0 });
    const a1Mesh = new THREE.Mesh(a1Geo, [a1EdgeMat, a1EdgeMat, a1TopMat, a1EdgeMat, a1EdgeMat, a1EdgeMat]);
    a1Mesh.position.set(0, 0.011, 0);
    a1Mesh.castShadow = true;
    a1Mesh.receiveShadow = true;
    scene.add(a1Mesh);

    function drawA1Surface(st) {
      const cw = a1Canvas.width;
      const ch = a1Canvas.height;
      const px = cw / res.inputs.sheetWidthCm; // px per cm
      const ctx = a1Ctx;

      // Crisp white heavy drawing paper
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, cw, ch);

      // Paper outer border line
      ctx.strokeStyle = "#d5d2c8";
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, cw - 3, ch - 3);

      const x0 = res.marginLeftCm * px;
      const y0 = res.marginTopCm * px;
      const wPx = res.gridWidthCm * px;
      const hPx = res.gridHeightCm * px;
      const sqPx = res.squareCm * px;

      // Animated subtle hatched margin gaps
      if (st.marginAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = st.marginAlpha;
        ctx.fillStyle = "rgba(200, 75, 40, 0.11)";
        ctx.fillRect(0, 0, cw, y0);
        ctx.fillRect(0, y0 + hPx, cw, ch - (y0 + hPx));
        ctx.fillRect(0, y0, x0, hPx);
        ctx.fillRect(x0 + wPx, y0, cw - (x0 + wPx), hPx);

        // Diagonal vermilion architectural hatch in margin region
        ctx.beginPath();
        ctx.rect(0, 0, cw, y0);
        ctx.rect(0, y0 + hPx, cw, ch - (y0 + hPx));
        ctx.rect(0, y0, x0, hPx);
        ctx.rect(x0 + wPx, y0, cw - (x0 + wPx), hPx);
        ctx.clip();
        ctx.strokeStyle = "rgba(200, 75, 40, 0.28)";
        ctx.lineWidth = 2.2;
        for (let d = -ch; d < cw + ch; d += 22) {
          ctx.beginPath();
          ctx.moveTo(d, 0);
          ctx.lineTo(d + ch, ch);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Corner margin tick marks (Scene 3)
      ctx.strokeStyle = "#1a1a18";
      ctx.lineWidth = 4.5;
      if (st.leftMarginTick > 0) {
        const len = 34 * st.leftMarginTick;
        ctx.beginPath();
        ctx.moveTo(x0, 14);
        ctx.lineTo(x0, 14 + len);
        ctx.moveTo(x0, ch - 14);
        ctx.lineTo(x0, ch - 14 - len);
        ctx.stroke();
      }
      if (st.topMarginTick > 0) {
        const len = 34 * st.topMarginTick;
        ctx.beginPath();
        ctx.moveTo(14, y0);
        ctx.lineTo(14 + len, y0);
        ctx.moveTo(cw - 14, y0);
        ctx.lineTo(cw - 14 - len, y0);
        ctx.stroke();
      }
      if (st.otherMarginTicks > 0) {
        const len = 34 * st.otherMarginTicks;
        ctx.beginPath();
        ctx.moveTo(x0 + wPx, 14);
        ctx.lineTo(x0 + wPx, 14 + len);
        ctx.moveTo(x0 + wPx, ch - 14);
        ctx.lineTo(x0 + wPx, ch - 14 - len);
        ctx.moveTo(14, y0 + hPx);
        ctx.lineTo(14 + len, y0 + hPx);
        ctx.moveTo(cw - 14, y0 + hPx);
        ctx.lineTo(cw - 14 - len, y0 + hPx);
        ctx.stroke();
      }

      // Outer drawing frame (draws smoothly around perimeter)
      if (st.frameDraw > 0.001) {
        const perim = 2 * (wPx + hPx);
        let rem = perim * st.frameDraw;
        ctx.strokeStyle = "#161615";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        const segs = [
          [x0 + wPx, y0, wPx],
          [x0 + wPx, y0 + hPx, hPx],
          [x0, y0 + hPx, wPx],
          [x0, y0, hPx]
        ];
        let cx = x0, cy = y0;
        for (let k = 0; k < segs.length && rem > 0; k++) {
          const [tx, ty, slen] = segs[k];
          const take = Math.min(rem, slen);
          const f = take / slen;
          const nx = lerp(cx, tx, f);
          const ny = lerp(cy, ty, f);
          ctx.lineTo(nx, ny);
          cx = nx;
          cy = ny;
          rem -= take;
        }
        ctx.stroke();
      }

      // Edge ticks for Columns (top & bottom)
      ctx.strokeStyle = "#c84b28";
      ctx.lineWidth = 4.5;
      for (let i = 0; i <= st.topColsCount; i++) {
        const tx = x0 + i * sqPx;
        ctx.beginPath();
        ctx.moveTo(tx, y0 - 20);
        ctx.lineTo(tx, y0 + 18);
        ctx.stroke();
      }
      for (let i = 0; i <= st.botColsCount; i++) {
        const tx = x0 + i * sqPx;
        ctx.beginPath();
        ctx.moveTo(tx, y0 + hPx - 18);
        ctx.lineTo(tx, y0 + hPx + 20);
        ctx.stroke();
      }

      // Edge ticks for Rows (left & right)
      for (let j = 0; j <= st.leftRowsCount; j++) {
        const ty = y0 + j * sqPx;
        ctx.beginPath();
        ctx.moveTo(x0 - 20, ty);
        ctx.lineTo(x0 + 18, ty);
        ctx.stroke();
      }
      for (let j = 0; j <= st.rightRowsCount; j++) {
        const ty = y0 + j * sqPx;
        ctx.beginPath();
        ctx.moveTo(x0 + wPx - 18, ty);
        ctx.lineTo(x0 + wPx + 20, ty);
        ctx.stroke();
      }

      // Full internal vertical grid lines (Scene 6)
      if (st.vLinesProg > 0.001) {
        ctx.strokeStyle = "rgba(22, 22, 21, 0.58)";
        ctx.lineWidth = 2.6;
        for (let i = 1; i < cols; i++) {
          const lineP = clamp01((st.vLinesProg * cols - (i - 1)) * 0.65);
          if (lineP <= 0) continue;
          const tx = x0 + i * sqPx;
          ctx.beginPath();
          ctx.moveTo(tx, y0);
          ctx.lineTo(tx, y0 + hPx * easeOutCubic(lineP));
          ctx.stroke();
        }
      }

      // Full internal horizontal grid lines (Scene 6)
      if (st.hLinesProg > 0.001) {
        ctx.strokeStyle = "rgba(22, 22, 21, 0.58)";
        ctx.lineWidth = 2.6;
        for (let j = 1; j < rows; j++) {
          const lineP = clamp01((st.hLinesProg * rows - (j - 1)) * 0.7);
          if (lineP <= 0) continue;
          const ty = y0 + j * sqPx;
          ctx.beginPath();
          ctx.moveTo(x0, ty);
          ctx.lineTo(x0 + wPx * easeOutCubic(lineP), ty);
          ctx.stroke();
        }
      }

      // Subtle column / row numbers & first-square badge once grid completes
      if (st.labelsAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = st.labelsAlpha;
        ctx.fillStyle = "#57554f";
        ctx.font = "700 22px monospace";
        ctx.textAlign = "center";
        for (let i = 0; i < cols; i++) {
          ctx.fillText(String(i + 1), x0 + (i + 0.5) * sqPx, y0 - 24);
        }
        ctx.textAlign = "right";
        for (let j = 0; j < rows; j++) {
          ctx.fillText(String(j + 1), x0 - 10, y0 + (j + 0.5) * sqPx + 8);
        }

        // Highlight first square (5.4 x 5.4 cm)
        ctx.fillStyle = "rgba(200, 75, 40, 0.14)";
        ctx.fillRect(x0, y0, sqPx, sqPx);
        ctx.strokeStyle = "#c84b28";
        ctx.lineWidth = 4;
        ctx.strokeRect(x0, y0, sqPx, sqPx);
        ctx.fillStyle = "#9e3315";
        ctx.font = "700 24px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${fmt(res.squareCm)}cm`, x0 + sqPx / 2, y0 + sqPx / 2 + 8);
        ctx.restore();
      }

      // Pythagoras Diagonal Check (Scene 6)
      if (st.diagProg > 0.001) {
        const dp = easeOutCubic(st.diagProg);
        ctx.save();
        ctx.strokeStyle = "#c84b28";
        ctx.lineWidth = 5.5;
        ctx.setLineDash([22, 14]);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + wPx * dp, y0 + hPx * dp);
        ctx.stroke();

        // Faint second diagonal
        ctx.globalAlpha = 0.32 * dp;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x0 + wPx, y0);
        ctx.lineTo(x0 + wPx * (1 - dp), y0 + hPx * dp);
        ctx.stroke();
        ctx.setLineDash([]);

        // Corner verification circles
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#c84b28";
        ctx.beginPath();
        ctx.arc(x0, y0, 11, 0, Math.PI * 2);
        ctx.fill();
        if (dp > 0.92) {
          ctx.beginPath();
          ctx.arc(x0 + wPx, y0 + hPx, 11, 0, Math.PI * 2);
          ctx.fill();

          // Clean pill directly centered on diagonal
          const bx = x0 + wPx / 2;
          const by = y0 + hPx / 2;
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = "#c84b28";
          ctx.lineWidth = 4;
          const pw = 420, ph = 64;
          ctx.beginPath();
          ctx.roundRect(bx - pw / 2, by - ph / 2, pw, ph, 32);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#c84b28";
          ctx.font = "700 30px monospace";
          ctx.textAlign = "center";
          ctx.fillText(`Diagonal ${fmt(res.diagonalCm)} cm ✓`, bx, by + 11);
        }
        ctx.restore();
      }

      a1Tex.needsUpdate = true;
    }

    // ------------------------------------------------------------
    // 2. A4 Printed Sheet Prop (21.0 x 29.7 cm)
    // ------------------------------------------------------------
    const a4W = 21.0 * SCALE;
    const a4H = 29.7 * SCALE;
    const a4Tex = createA4PrintTexture(res);
    const a4TopMat = new THREE.MeshStandardMaterial({
      map: a4Tex,
      roughness: 0.82,
      transparent: true,
      opacity: 1
    });
    const a4SideMat = new THREE.MeshStandardMaterial({
      color: 0xe6e4dc,
      roughness: 0.85,
      transparent: true,
      opacity: 1
    });
    const a4Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(a4W, 0.014, a4H),
      [a4SideMat, a4SideMat, a4TopMat, a4SideMat, a4SideMat, a4SideMat]
    );
    a4Mesh.position.set(0, 0.008, 0);
    a4Mesh.castShadow = true;
    a4Mesh.receiveShadow = true;
    scene.add(a4Mesh);

    // Glowing vermilion 10.0 cm verification bar overlay (Scene 1)
    const verifyBarMat = new THREE.MeshBasicMaterial({
      color: 0xc84b28,
      transparent: true,
      opacity: 0
    });
    const verifyBar = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.045), verifyBarMat);
    verifyBar.rotation.x = -Math.PI / 2;
    scene.add(verifyBar);

    // ------------------------------------------------------------
    // 3. Cut-Out Strip A Prop (3.6 cm x stripLengthCm)
    // ------------------------------------------------------------
    const stripTex = createStripTexture(res);
    const stripMat = new THREE.MeshStandardMaterial({
      map: stripTex,
      roughness: 0.78,
      transparent: true,
      opacity: 1
    });
    const stripEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xdedbd0,
      roughness: 0.8,
      transparent: true,
      opacity: 1
    });
    // Build Strip A with its LOCAL pivot at the "0" tick end (z = 0 -> +stripLen)
    const stripGroup = new THREE.Group();
    const stripMeshGeo = new THREE.BoxGeometry(stripW, 0.016, stripLen);
    stripMeshGeo.translate(0, 0.008, stripLen / 2);
    const stripMesh = new THREE.Mesh(stripMeshGeo, [
      stripEdgeMat, stripEdgeMat, stripMat, stripEdgeMat, stripEdgeMat, stripEdgeMat
    ]);
    stripMesh.castShadow = true;
    stripMesh.receiveShadow = true;
    stripGroup.add(stripMesh);
    scene.add(stripGroup);

    // ------------------------------------------------------------
    // 4. Cut-Out Margin Gauge Props (L/R and T/B)
    // ------------------------------------------------------------
    const gaugeLen = 5.2 * SCALE;
    const gaugeLRGeo = new THREE.BoxGeometry(ml, 0.018, gaugeLen);
    const gaugeLRMat = new THREE.MeshStandardMaterial({
      map: createMarginGaugeTexture(res.marginLeftCm, `${fmt(res.marginLeftCm)} cm`),
      roughness: 0.78,
      transparent: true,
      opacity: 1
    });
    const gaugeLR = new THREE.Mesh(gaugeLRGeo, gaugeLRMat);
    gaugeLR.castShadow = true;
    scene.add(gaugeLR);

    const gaugeTBGeo = new THREE.BoxGeometry(mt, 0.018, gaugeLen);
    const gaugeTBMat = new THREE.MeshStandardMaterial({
      map: createMarginGaugeTexture(res.marginTopCm, `${fmt(res.marginTopCm)} cm`),
      roughness: 0.78,
      transparent: true,
      opacity: 1
    });
    const gaugeTB = new THREE.Mesh(gaugeTBGeo, gaugeTBMat);
    gaugeTB.castShadow = true;
    scene.add(gaugeTB);

    // ------------------------------------------------------------
    // 5. Brushed Aluminum 30 cm Scale (Scene 1)
    // ------------------------------------------------------------
    const rulerW = 31.2 * SCALE;
    const rulerD = 3.2 * SCALE;
    const rulerTex = createSteelRulerTexture();
    const rulerTopMat = new THREE.MeshStandardMaterial({
      map: rulerTex,
      roughness: 0.32,
      metalness: 0.72,
      transparent: true,
      opacity: 1
    });
    const rulerMetalMat = new THREE.MeshStandardMaterial({
      color: 0xc2c5bf,
      roughness: 0.32,
      metalness: 0.8,
      transparent: true,
      opacity: 1
    });
    const steelRuler = new THREE.Mesh(
      new THREE.BoxGeometry(rulerW, 0.032, rulerD),
      [rulerMetalMat, rulerMetalMat, rulerTopMat, rulerMetalMat, rulerMetalMat, rulerMetalMat]
    );
    steelRuler.castShadow = true;
    steelRuler.receiveShadow = true;
    scene.add(steelRuler);

    // ------------------------------------------------------------
    // 6. Tactile 3D Drafting Pencil
    // ------------------------------------------------------------
    const pencil = createDraftingPencil();
    pencil.visible = false;
    scene.add(pencil);

    // Camera Interpolation Helper
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();

    function getCameraPose(t) {
      // Smooth piecewise camera keyframes tuned for zero HUD overlap and hero framing
      const keys = [
        { t: 0.0, pos: [0.35, 3.6, 3.3], look: [0.22, 0.0, -0.55] },
        { t: 2.2, pos: [0.62, 2.45, 1.45], look: [0.42, 0.0, -1.05] }, // close on 10 cm check bar
        { t: 5.5, pos: [0.05, 3.7, 2.8], look: [0.0, 0.0, -0.35] },    // close on A4 during cut & lift
        { t: 8.2, pos: [0.0, 4.4, 3.6], look: [0.0, 0.2, -0.25] },     // pieces hovering clearly
        { t: 10.8, pos: [0.0, 8.2, 6.9], look: [0.0, 0.0, -0.35] },    // full A1 arrives cleanly
        { t: 11.8, pos: [-2.7, 3.7, 0.35], look: [-3.35, 0.0, -2.55] },// top-left corner placed cleanly center-right below HUD
        { t: 15.0, pos: [-2.5, 3.9, 0.5], look: [-3.2, 0.0, -2.45] },
        { t: 17.8, pos: [0.0, 8.6, 7.2], look: [0.0, 0.0, -0.35] },    // full outer frame reveal
        { t: 19.0, pos: [-1.4, 5.5, 2.1], look: [-1.4, 0.0, -2.35] },  // track Strip A across top with full pencil visible
        { t: 23.8, pos: [1.5, 5.5, 2.1], look: [1.5, 0.0, -2.35] },
        { t: 25.8, pos: [0.0, 7.4, 6.2], look: [0.0, 0.0, 0.8] },      // bottom edge copy
        { t: 27.0, pos: [-1.2, 5.9, 3.6], look: [-2.5, 0.0, -0.6] },   // rotate 90° left edge (clean below HUD)
        { t: 30.8, pos: [-1.0, 6.1, 4.3], look: [-2.1, 0.0, 0.3] },
        { t: 32.8, pos: [0.0, 9.1, 7.7], look: [0.0, 0.0, -0.45] },    // grand hero A1 grid with generous breathing room
        { t: 38.0, pos: [0.55, 8.8, 7.4], look: [0.0, 0.0, -0.45] }    // gentle drift hold
      ];

      let k0 = keys[0];
      let k1 = keys[keys.length - 1];
      for (let i = 0; i < keys.length - 1; i++) {
        if (t >= keys[i].t && t <= keys[i + 1].t) {
          k0 = keys[i];
          k1 = keys[i + 1];
          break;
        }
      }
      const f = easeInOutCubic(prog(t, k0.t, k1.t));
      camPos.set(
        lerp(k0.pos[0], k1.pos[0], f),
        lerp(k0.pos[1], k1.pos[1], f),
        lerp(k0.pos[2], k1.pos[2], f)
      );
      camLook.set(
        lerp(k0.look[0], k1.look[0], f),
        lerp(k0.look[1], k1.look[1], f),
        lerp(k0.look[2], k1.look[2], f)
      );
    }

    const chapters = getChapters(res);

    // ------------------------------------------------------------
    // Deterministic Frame Evaluator (t in [0, DURATION])
    // ------------------------------------------------------------
    function setTime(t) {
      t = Math.max(0, Math.min(DURATION, t));

      // 1. Update Camera
      getCameraPose(t);
      camera.position.copy(camPos);
      camera.lookAt(camLook);

      // 2. Default state for A1 procedural drawing
      const a1State = {
        marginAlpha: 0,
        leftMarginTick: 0,
        topMarginTick: 0,
        otherMarginTicks: 0,
        frameDraw: 0,
        topColsCount: -1,
        botColsCount: -1,
        leftRowsCount: -1,
        rightRowsCount: -1,
        vLinesProg: 0,
        hLinesProg: 0,
        labelsAlpha: 0,
        diagProg: 0
      };

      // Default visibility
      a1Mesh.visible = false;
      a4Mesh.visible = false;
      steelRuler.visible = false;
      verifyBar.visible = false;
      stripGroup.visible = false;
      gaugeLR.visible = false;
      gaugeTB.visible = false;
      pencil.visible = false;

      let dynamicBadge = null;

      // Exact positions of Strip A & Gauges ON the A4 print sheet (for seamless lift-off!)
      // On A4 (21.0 x 29.7 cm centered at 0,0):
      // Strip A sits at x = -10.5 + 1.0 + 1.8 = -7.7 cm -> -0.77, z = -14.85 + 1.2 = -13.65 cm -> -1.365
      const a4StripX = (-21.0 / 2 + 1.0 + 1.8) * SCALE;
      const a4StripZ = (-29.7 / 2 + 1.2) * SCALE;
      const a4CalX0 = (-21.0 / 2 + 9.8) * SCALE;
      const a4CalZ = (-29.7 / 2 + 2.6) * SCALE;
      const a4GaugeLRX = (-21.0 / 2 + 9.8 + res.marginLeftCm / 2) * SCALE;
      const a4GaugeLRZ = (-29.7 / 2 + 6.2 + 1.0) * SCALE;
      const a4GaugeTBX = (-21.0 / 2 + 9.8 + res.marginTopCm / 2) * SCALE;
      const a4GaugeTBZ = (-29.7 / 2 + 9.4 + 1.0) * SCALE;

      // ==========================================================
      // SCENE 1 (0.0 -> 5.5s): A4 Print & 10.0 cm Scale Verification
      // ==========================================================
      if (t < 5.5) {
        a4Mesh.visible = true;
        a4Mesh.position.set(0, 0.008, 0);
        a4TopMat.opacity = 1;
        a4SideMat.opacity = 1;

        steelRuler.visible = true;
        const enter = easeOutQuint(prog(t, 0.9, 2.3));
        // Ruler 0 cm mark is at local x = -1.56 + 0.062 = -1.498 -> align ruler 0 cm with a4CalX0!
        const targetRulerX = a4CalX0 + rulerW / 2 - 0.062;
        const targetRulerZ = a4CalZ + rulerD / 2 + 0.02;
        steelRuler.position.set(
          lerp(targetRulerX + 2.6, targetRulerX, enter),
          lerp(0.32, 0.028, enter),
          targetRulerZ
        );
        rulerTopMat.opacity = clamp01(enter * 1.4);
        rulerMetalMat.opacity = rulerTopMat.opacity;

        // Animated 10.0 cm verification bar sweep
        const vp = easeOutCubic(prog(t, 2.4, 3.9));
        if (vp > 0.01) {
          verifyBar.visible = true;
          verifyBar.scale.x = Math.max(0.01, vp);
          verifyBar.position.set(a4CalX0 + (1.0 * vp) / 2, 0.022, a4CalZ);
          verifyBarMat.opacity = 0.85;
          if (vp > 0.95) dynamicBadge = "10.0 cm = 1:1 Verified ✓";
        }
      }

      // ==========================================================
      // SCENE 2 (5.5 -> 11.0s): Cut Out Strip A & Gauges -> Reveal A1
      // ==========================================================
      else if (t < 11.0) {
        // Steel ruler exits cleanly
        const rExit = easeInOutCubic(prog(t, 5.5, 6.4));
        if (rExit < 1) {
          steelRuler.visible = true;
          const targetRulerX = a4CalX0 + rulerW / 2 - 0.062;
          steelRuler.position.set(lerp(targetRulerX, targetRulerX + 3.2, rExit), lerp(0.028, 0.4, rExit), a4CalZ + rulerD / 2 + 0.02);
          rulerTopMat.opacity = 1 - rExit;
          rulerMetalMat.opacity = 1 - rExit;
        }

        const lift = easeInOutCubic(prog(t, 6.5, 8.3));
        const swap = easeInOutCubic(prog(t, 7.8, 10.2));

        // A4 fades & glides out as A1 glides in
        if (swap < 1) {
          a4Mesh.visible = true;
          a4Mesh.position.set(lerp(0, -3.5, swap), 0.008, lerp(0, 1.5, swap));
          a4TopMat.opacity = 1 - swap;
          a4SideMat.opacity = 1 - swap;
        }

        // A1 sheet glides smoothly onto the studio table
        if (swap > 0.05) {
          a1Mesh.visible = true;
          const a1In = easeOutQuint(prog(t, 7.9, 10.4));
          a1Mesh.position.set(lerp(4.5, 0, a1In), 0.011, 0);
        }

        // Cut-out Strip A & Margin Gauges lift cleanly in 3D space!
        stripGroup.visible = true;
        stripGroup.position.set(
          lerp(a4StripX, -0.9, swap),
          lerp(0.014, 0.85, lift),
          lerp(a4StripZ, -1.3, swap)
        );
        stripGroup.rotation.set(0, lerp(0, Math.PI / 2, swap), 0);

        gaugeLR.visible = true;
        gaugeLR.position.set(
          lerp(a4GaugeLRX, sheetLeft + ml / 2, swap),
          lerp(0.016, 0.72, lift),
          lerp(a4GaugeLRZ, gz0 + 0.4, swap)
        );
        gaugeLR.rotation.set(0, 0, 0);

        gaugeTB.visible = true;
        gaugeTB.position.set(
          lerp(a4GaugeTBX, gx0 + 0.65, swap),
          lerp(0.016, 0.72, lift),
          lerp(a4GaugeTBZ, sheetTop + mt / 2, swap)
        );
        gaugeTB.rotation.set(0, lerp(0, -Math.PI / 2, swap), 0);
      }

      // ==========================================================
      // SCENE 3 (11.0 -> 18.0s): Mark Exact Margins & Draw Outer Frame
      // ==========================================================
      else if (t < 18.0) {
        a1Mesh.visible = true;
        a1Mesh.position.set(0, 0.011, 0);

        // Keep Strip A parked neatly above sheet waiting for Scene 4
        stripGroup.visible = true;
        stripGroup.position.set(gx0, 1.35, gz0 - 1.2);
        stripGroup.rotation.set(0, Math.PI / 2, 0);

        // 1) Left margin gauge drops flush to Left edge (11.0 -> 12.1s)
        const lrDrop = easeOutCubic(prog(t, 11.0, 12.0));
        const lrLift = easeInOutCubic(prog(t, 14.8, 15.6));
        if (lrLift < 1) {
          gaugeLR.visible = true;
          gaugeLR.position.set(
            sheetLeft + ml / 2,
            lerp(0.72, 0.032, lrDrop) + lrLift * 1.4,
            gz0 + 0.32
          );
          gaugeLR.rotation.set(0, 0, 0);
          gaugeLRMat.opacity = 1 - lrLift;
        }

        // Pencil taps Left margin tick (12.1 -> 13.0s)
        if (t >= 11.9 && t < 13.3) {
          pencil.visible = true;
          const pTap = prog(t, 12.1, 13.0);
          const dip = Math.sin(pTap * Math.PI);
          pencil.position.set(gx0, 0.035 + (1 - dip) * 0.25, sheetTop + 0.22);
          a1State.leftMarginTick = clamp01(prog(t, 12.35, 12.85));
          dynamicBadge = `Left Margin = ${fmt(res.marginLeftCm)} cm`;
        } else if (t >= 13.3) {
          a1State.leftMarginTick = 1;
        }

        // 2) Top margin gauge drops flush to Top edge (12.8 -> 13.8s)
        const tbDrop = easeOutCubic(prog(t, 12.8, 13.8));
        const tbLift = easeInOutCubic(prog(t, 14.9, 15.7));
        if (tbLift < 1) {
          gaugeTB.visible = true;
          gaugeTB.position.set(
            gx0 + 0.65,
            lerp(0.72, 0.032, tbDrop) + tbLift * 1.4,
            sheetTop + mt / 2
          );
          gaugeTB.rotation.set(0, -Math.PI / 2, 0);
          gaugeTBMat.opacity = 1 - tbLift;
        }

        // Pencil taps Top margin tick (13.9 -> 14.8s)
        if (t >= 13.7 && t < 15.1) {
          pencil.visible = true;
          const pTap = prog(t, 13.9, 14.8);
          const dip = Math.sin(pTap * Math.PI);
          pencil.position.set(sheetLeft + 0.22, 0.035 + (1 - dip) * 0.25, gz0);
          a1State.topMarginTick = clamp01(prog(t, 14.15, 14.65));
          dynamicBadge = `Top Margin = ${fmt(res.marginTopCm)} cm`;
        } else if (t >= 15.1) {
          a1State.topMarginTick = 1;
        }

        // 3) All 4 margins illuminate + Outer drawing frame draws smoothly (15.1 -> 17.8s)
        a1State.otherMarginTicks = easeOutCubic(prog(t, 15.0, 15.7));
        a1State.marginAlpha = easeOutCubic(prog(t, 15.1, 16.5));
        a1State.frameDraw = easeInOutCubic(prog(t, 15.4, 17.7));

        if (t >= 15.4 && t < 17.75) {
          pencil.visible = true;
          const f = a1State.frameDraw;
          const perim = 2 * (gw + gh);
          let rem = perim * f;
          let px = gx0, pz = gz0;
          const segs = [
            [gx1, gz0, gw],
            [gx1, gz1, gh],
            [gx0, gz1, gw],
            [gx0, gz0, gh]
          ];
          for (let k = 0; k < segs.length; k++) {
            const [tx, tz, slen] = segs[k];
            if (rem <= slen) {
              px = lerp(px, tx, rem / slen);
              pz = lerp(pz, tz, rem / slen);
              break;
            }
            px = tx;
            pz = tz;
            rem -= slen;
          }
          pencil.position.set(px, 0.032, pz);
          dynamicBadge = `Outer Frame ${fmt(res.gridWidthCm)} × ${fmt(res.gridHeightCm)} cm`;
        }
      }

      // ==========================================================
      // SCENE 4 (18.0 -> 26.0s): Slide Strip A Across Top & Bottom (3x = 15 Cols)
      // ==========================================================
      else if (t < 26.0) {
        a1Mesh.visible = true;
        a1Mesh.position.set(0, 0.011, 0);
        a1State.marginAlpha = 1;
        a1State.leftMarginTick = 1;
        a1State.topMarginTick = 1;
        a1State.otherMarginTicks = 1;
        a1State.frameDraw = 1;

        stripGroup.visible = true;
        // Horizontal Strip A: local +Z points along +X when rotation.y = +PI/2
        stripGroup.rotation.set(0, Math.PI / 2, 0);

        const stripZTop = gz0 - stripW / 2 - 0.015;
        const stripZBot = gz1 + stripW / 2 + 0.015;
        const passes = em.stripRepeatsX; // 3 passes for 15 cols with 5-sq strip
        const topStart = 18.7;
        const topEnd = 24.1;
        const passDur = (topEnd - topStart) / passes;

        if (t < topStart) {
          // Descend onto Pass 1 (Col 0)
          const d = easeOutCubic(prog(t, 18.0, topStart));
          stripGroup.position.set(gx0, lerp(1.35, 0.025, d), lerp(gz0 - 1.2, stripZTop, d));
        } else if (t < topEnd) {
          const local = t - topStart;
          const pIdx = Math.min(passes - 1, Math.floor(local / passDur));
          const pFrac = (local - pIdx * passDur) / passDur;

          const curStartCell = pIdx * em.stripSquares;
          const prevStartCell = Math.max(0, (pIdx - 1) * em.stripSquares);
          const countInPass = Math.min(em.stripSquares, cols - curStartCell);

          // First 22% of pass (for pass >= 1): smooth hop & slide!
          if (pIdx > 0 && pFrac < 0.24) {
            const slideP = easeInOutCubic(pFrac / 0.24);
            const sx = lerp(gx0 + prevStartCell * sq, gx0 + curStartCell * sq, slideP);
            const hop = Math.sin(slideP * Math.PI) * 0.22;
            stripGroup.position.set(sx, 0.025 + hop, stripZTop);
            a1State.topColsCount = curStartCell;
          } else {
            stripGroup.position.set(gx0 + curStartCell * sq, 0.025, stripZTop);
            const tickP = pIdx > 0 ? (pFrac - 0.24) / 0.76 : pFrac;
            const exactIdx = tickP * countInPass;
            const doneCount = Math.floor(exactIdx);
            const sub = exactIdx - doneCount;
            a1State.topColsCount = Math.min(cols, curStartCell + doneCount);

            // Animated pencil tapping each tick cleanly!
            const targetCol = Math.min(cols, curStartCell + doneCount + 1);
            pencil.visible = true;
            const dip = Math.sin(sub * Math.PI);
            pencil.position.set(
              gx0 + targetCol * sq,
              0.032 + (1 - dip) * 0.16,
              gz0
            );
          }
          dynamicBadge = `Top Pass ${pIdx + 1}/${passes} · Cols ${curStartCell + 1}–${Math.min(cols, curStartCell + countInPass)}`;
        } else {
          // Slide cleanly down to Bottom Edge and stamp matching 15 ticks (24.1 -> 26.0s)
          a1State.topColsCount = cols;
          const glide = easeInOutCubic(prog(t, 24.1, 24.8));
          const stamp = prog(t, 24.8, 25.95);
          if (glide < 1) {
            stripGroup.position.set(
              lerp(gx0 + (passes - 1) * em.stripSquares * sq, gx0, glide),
              0.025 + Math.sin(glide * Math.PI) * 0.35,
              lerp(stripZTop, stripZBot, glide)
            );
          } else {
            const botX = lerp(gx0, gx0 + (passes - 1) * em.stripSquares * sq, easeInOutCubic(stamp));
            stripGroup.position.set(botX, 0.025, stripZBot);
            a1State.botColsCount = Math.floor(stamp * cols);
            pencil.visible = true;
            pencil.position.set(gx0 + a1State.botColsCount * sq, 0.045, gz1);
          }
          dynamicBadge = `Bottom Edge · Matching ${cols} Ticks`;
        }
      }

      // ==========================================================
      // SCENE 5 (26.0 -> 32.0s): Rotate 90° for Left & Right (2x = 10 Rows)
      // ==========================================================
      else if (t < 32.0) {
        a1Mesh.visible = true;
        a1Mesh.position.set(0, 0.011, 0);
        a1State.marginAlpha = 1;
        a1State.leftMarginTick = 1;
        a1State.topMarginTick = 1;
        a1State.otherMarginTicks = 1;
        a1State.frameDraw = 1;
        a1State.topColsCount = cols;
        a1State.botColsCount = cols;

        stripGroup.visible = true;
        const stripXLeft = gx0 - stripW / 2 - 0.015;
        const stripXRight = gx1 + stripW / 2 + 0.015;
        const passes = em.stripRepeatsY; // 2 passes for 10 rows
        const rotEnd = 27.1;
        const leftEnd = 30.4;
        const passDur = (leftEnd - rotEnd) / passes;

        if (t < rotEnd) {
          // Lift, rotate 90° to vertical (rotation.y = 0 -> local +Z runs down +Z!)
          const rp = easeInOutCubic(prog(t, 26.0, rotEnd));
          const startX = gx0 + (em.stripRepeatsX - 1) * em.stripSquares * sq;
          stripGroup.position.set(
            lerp(startX, stripXLeft, rp),
            0.025 + Math.sin(rp * Math.PI) * 0.55,
            lerp(gz1 + stripW / 2, gz0, rp)
          );
          stripGroup.rotation.set(0, lerp(Math.PI / 2, 0, rp), 0);
          dynamicBadge = "Rotate Strip A 90°";
        } else if (t < leftEnd) {
          stripGroup.rotation.set(0, 0, 0);
          const local = t - rotEnd;
          const pIdx = Math.min(passes - 1, Math.floor(local / passDur));
          const pFrac = (local - pIdx * passDur) / passDur;
          const curStartRow = pIdx * em.stripSquares;
          const prevStartRow = Math.max(0, (pIdx - 1) * em.stripSquares);
          const countInPass = Math.min(em.stripSquares, rows - curStartRow);

          if (pIdx > 0 && pFrac < 0.25) {
            const slideP = easeInOutCubic(pFrac / 0.25);
            stripGroup.position.set(
              stripXLeft,
              0.025 + Math.sin(slideP * Math.PI) * 0.22,
              lerp(gz0 + prevStartRow * sq, gz0 + curStartRow * sq, slideP)
            );
            a1State.leftRowsCount = curStartRow;
          } else {
            stripGroup.position.set(stripXLeft, 0.025, gz0 + curStartRow * sq);
            const tickP = pIdx > 0 ? (pFrac - 0.25) / 0.75 : pFrac;
            const exactIdx = tickP * countInPass;
            const doneCount = Math.floor(exactIdx);
            const sub = exactIdx - doneCount;
            a1State.leftRowsCount = Math.min(rows, curStartRow + doneCount);

            const targetRow = Math.min(rows, curStartRow + doneCount + 1);
            pencil.visible = true;
            pencil.position.set(gx0, 0.032 + (1 - Math.sin(sub * Math.PI)) * 0.16, gz0 + targetRow * sq);
          }
          dynamicBadge = `Left Pass ${pIdx + 1}/${passes} · Rows ${curStartRow + 1}–${Math.min(rows, curStartRow + countInPass)}`;
        } else {
          // Copy to Right Edge & exit Strip A cleanly
          a1State.leftRowsCount = rows;
          stripGroup.rotation.set(0, 0, 0);
          const glide = easeInOutCubic(prog(t, 30.4, 31.0));
          const stamp = prog(t, 31.0, 31.85);
          if (glide < 1) {
            stripGroup.position.set(
              lerp(stripXLeft, stripXRight, glide),
              0.025 + Math.sin(glide * Math.PI) * 0.35,
              lerp(gz0 + (passes - 1) * em.stripSquares * sq, gz0, glide)
            );
          } else {
            const exit = easeInOutCubic(prog(t, 31.6, 32.0));
            stripGroup.position.set(
              stripXRight + exit * 1.4,
              0.025 + exit * 0.8,
              lerp(gz0, gz0 + (passes - 1) * em.stripSquares * sq, easeInOutCubic(stamp))
            );
            a1State.rightRowsCount = Math.floor(stamp * rows);
          }
          dynamicBadge = `Right Edge · Matching ${rows} Ticks`;
        }
      }

      // ==========================================================
      // SCENE 6 (32.0 -> 38.0s): Connect Grid & Verify Diagonal
      // ==========================================================
      else {
        a1Mesh.visible = true;
        a1Mesh.position.set(0, 0.011, 0);
        a1State.marginAlpha = 1;
        a1State.leftMarginTick = 1;
        a1State.topMarginTick = 1;
        a1State.otherMarginTicks = 1;
        a1State.frameDraw = 1;
        a1State.topColsCount = cols;
        a1State.botColsCount = cols;
        a1State.leftRowsCount = rows;
        a1State.rightRowsCount = rows;

        a1State.vLinesProg = prog(t, 32.1, 34.0);
        a1State.hLinesProg = prog(t, 33.4, 35.1);
        a1State.labelsAlpha = easeOutCubic(prog(t, 34.4, 35.5));
        a1State.diagProg = prog(t, 35.0, 36.7);

        if (t >= 36.4) {
          dynamicBadge = `Diagonal ${fmt(res.diagonalCm)} cm · 90° Verified ✓`;
        }
      }

      drawA1Surface(a1State);
      renderer.render(scene, camera);

      // Find active chapter & notify HUD
      let activeChap = chapters[0];
      for (let i = 0; i < chapters.length; i++) {
        if (t >= chapters[i].start && t <= chapters[i].end) {
          activeChap = chapters[i];
          break;
        }
      }
      onUpdateHud({
        time: t,
        duration: DURATION,
        progress: t / DURATION,
        chapter: activeChap,
        badge: dynamicBadge || activeChap.badge
      });
    }

    function resize(width, height) {
      const w = Math.max(100, width || container.clientWidth || 900);
      const h = Math.max(100, height || container.clientHeight || Math.round(w * 9 / 16));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }

    // Live Playback Loop State
    let playing = false;
    let currentTime = 0;
    let lastTs = null;
    let rafId = null;

    function tick(ts) {
      if (!playing) return;
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      currentTime += dt;
      if (currentTime >= DURATION) {
        currentTime = DURATION;
        setTime(currentTime);
        playing = false;
        if (typeof opts.onPlayStateChange === "function") opts.onPlayStateChange(false);
        return;
      }
      setTime(currentTime);
      rafId = requestAnimationFrame(tick);
    }

    function play() {
      if (currentTime >= DURATION - 0.05) currentTime = 0;
      playing = true;
      lastTs = null;
      if (typeof opts.onPlayStateChange === "function") opts.onPlayStateChange(true);
      rafId = requestAnimationFrame(tick);
    }

    function pause() {
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      if (typeof opts.onPlayStateChange === "function") opts.onPlayStateChange(false);
    }

    function seek(t) {
      currentTime = Math.max(0, Math.min(DURATION, t));
      setTime(currentTime);
    }

    function dispose() {
      pause();
      renderer.dispose();
    }

    resize();
    setTime(0);

    return {
      DURATION,
      chapters,
      setTime,
      seek,
      play,
      pause,
      isPlaying: function () { return playing; },
      getTime: function () { return currentTime; },
      resize,
      dispose
    };
  }

  return {
    DURATION,
    getChapters,
    create
  };
});
