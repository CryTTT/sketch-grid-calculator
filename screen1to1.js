/**
 * Sketch Grid — 1:1 On-Screen Calibration & Paper-Marking Light Table
 * Lets users with no printer calibrate their exact display (using a physical 10.0 cm ruler
 * or diagonal inch preset) and mark exact margins & grid ticks straight off the screen.
 */
(function (root, factory) {
  root.Screen1to1 = factory(root.GridMath);
})(typeof self !== "undefined" ? self : this, function (GM) {
  "use strict";

  const STORAGE_KEY = "sketchGrid_screenCal_v1";
  const DEFAULT_PX_PER_CM = 96 / 2.54; // 37.7953 fallback before calibration

  const COMMON_DIAGONALS = [
    { label: '13.3"', inches: 13.3 },
    { label: '14"', inches: 14.0 },
    { label: '15.6"', inches: 15.6 },
    { label: '16"', inches: 16.0 },
    { label: '24"', inches: 24.0 },
    { label: '27"', inches: 27.0 }
  ];

  function getScreenInfo() {
    const sw = window.screen ? window.screen.width : window.innerWidth;
    const sh = window.screen ? window.screen.height : window.innerHeight;
    const dpr = window.devicePixelRatio || 1;
    const physW = Math.round(sw * dpr);
    const physH = Math.round(sh * dpr);
    const sig = `${sw}x${sh}@${dpr.toFixed(2)}`;
    return { sw, sh, dpr, physW, physH, sig };
  }

  function estimatePxPerCmFromDiagonal(diagInches) {
    const info = getScreenInfo();
    const cssDiagPx = Math.hypot(info.sw, info.sh);
    const physDiagCm = Number(diagInches) * 2.54;
    if (!(physDiagCm > 0)) return DEFAULT_PX_PER_CM;
    return Math.round((cssDiagPx / physDiagCm) * 100) / 100;
  }

  function loadCalibration() {
    const info = getScreenInfo();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.pxPerCm > 15 && parsed.pxPerCm < 150) {
          return {
            pxPerCm: Number(parsed.pxPerCm),
            calibrated: Boolean(parsed.calibrated),
            sameScreen: parsed.sig === info.sig,
            diagInches: parsed.diagInches || ""
          };
        }
      }
    } catch (_) {}
    return {
      pxPerCm: Math.round(DEFAULT_PX_PER_CM * 100) / 100,
      calibrated: false,
      sameScreen: true,
      diagInches: ""
    };
  }

  function saveCalibration(pxPerCm, calibrated, diagInches) {
    const info = getScreenInfo();
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          pxPerCm: Math.round(pxPerCm * 100) / 100,
          calibrated: Boolean(calibrated),
          sig: info.sig,
          diagInches: diagInches || ""
        })
      );
    } catch (_) {}
  }

  /**
   * True 1:1 physical-scale 10.0 cm (or 8.56 cm card) calibration bar SVG.
   * Rendered in exact CSS px — never stretched by viewBox.
   */
  function buildCalibrationRulerSvg(pxPerCm, mode) {
    const isCard = mode === "card";
    const targetCm = isCard ? 8.56 : 10.0;
    const padX = 16;
    const barW = targetCm * pxPerCm;
    const totalW = Math.ceil(barW + padX * 2);
    const totalH = isCard ? 86 : 74;

    if (isCard) {
      // Standard ISO/IEC 7810 ID-1 card: 8.56 cm x 5.398 cm
      const cardH = Math.min(64, 5.398 * pxPerCm * 0.34);
      return `
        <svg width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" style="display:block;flex-shrink:0;" role="img" aria-label="8.56 cm standard card calibration guide">
          <rect x="${padX}" y="12" width="${barW.toFixed(2)}" height="${cardH.toFixed(2)}" rx="6" fill="rgba(200, 75, 40, 0.1)" stroke="#c84b28" stroke-width="2" />
          <line x1="${padX}" y1="4" x2="${padX}" y2="${(cardH + 22).toFixed(2)}" stroke="#c84b28" stroke-width="1.5" />
          <line x1="${(padX + barW).toFixed(2)}" y1="4" x2="${(padX + barW).toFixed(2)}" y2="${(cardH + 22).toFixed(2)}" stroke="#c84b28" stroke-width="1.5" />
          <text x="${(padX + barW / 2).toFixed(2)}" y="${(12 + cardH / 2 + 5).toFixed(2)}" text-anchor="middle" font-size="13" font-weight="700" fill="#c84b28" class="mono">Standard Bank / ID Card = 8.56 cm</text>
        </svg>
      `;
    }

    let ticks = "";
    for (let mm = 0; mm <= 100; mm++) {
      const x = padX + (mm / 10) * pxPerCm;
      const isCm = mm % 10 === 0;
      const isHalf = mm % 5 === 0 && !isCm;
      const isEnd = mm === 0 || mm === 100;
      const h = isCm ? 26 : isHalf ? 18 : 11;
      const stroke = isEnd ? "#c84b28" : "#161615";
      const sw = isEnd ? 2.2 : isCm ? 1.6 : 1;
      ticks += `<line x1="${x.toFixed(2)}" y1="10" x2="${x.toFixed(2)}" y2="${10 + h}" stroke="${stroke}" stroke-width="${sw}" />`;
      if (isCm) {
        ticks += `<text x="${x.toFixed(2)}" y="54" text-anchor="middle" font-size="12" font-weight="${isEnd ? 700 : 600}" fill="${stroke}" class="mono">${mm / 10}</text>`;
      }
    }

    return `
      <svg width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" style="display:block;flex-shrink:0;" role="img" aria-label="10.0 cm physical calibration scale">
        <line x1="${padX}" y1="10" x2="${(padX + barW).toFixed(2)}" y2="10" stroke="#161615" stroke-width="2" />
        ${ticks}
        <text x="${(padX + barW / 2).toFixed(2)}" y="70" text-anchor="middle" font-size="11" font-weight="600" fill="#6b6961" class="mono">Hold your physical ruler here — 0 to 10 must match exact 10.0 cm</text>
      </svg>
    `;
  }

  /**
   * True 1:1 physical-scale Grid Marking Strip SVG (auto-fits maximum whole squares to screen width!)
   */
  function buildGridStripSvg(res, pxPerCm, maxAvailPx) {
    const sqCm = res.squareCm;
    const padX = 34;
    const usablePx = Math.max(sqCm * pxPerCm, (maxAvailPx || 720) - padX * 2);
    const maxAxis = Math.max(res.inputs.cols, res.inputs.rows);
    const fitSquares = Math.max(1, Math.min(maxAxis, Math.floor((usablePx + 1e-6) / (sqCm * pxPerCm))));
    const stripCm = GM.roundClean(fitSquares * sqCm, 4);
    const stripPx = stripCm * pxPerCm;
    const totalW = Math.ceil(stripPx + padX * 2);
    const totalH = 122;

    let ticks = "";
    for (let i = 0; i <= fitSquares; i++) {
      const cm = GM.roundClean(i * sqCm, 4);
      const x = padX + cm * pxPerCm;
      const isEnd = i === 0 || i === fitSquares;
      const col = isEnd ? "#c84b28" : "#111111";

      // Top & bottom outer tick lines so paper edge can align from EITHER top or bottom!
      ticks += `
        <line x1="${x.toFixed(2)}" y1="4" x2="${x.toFixed(2)}" y2="34" stroke="${col}" stroke-width="${isEnd ? 2.4 : 1.8}" />
        <line x1="${x.toFixed(2)}" y1="88" x2="${x.toFixed(2)}" y2="118" stroke="${col}" stroke-width="${isEnd ? 2.4 : 1.8}" />
        <line x1="${x.toFixed(2)}" y1="34" x2="${x.toFixed(2)}" y2="88" stroke="${col}" stroke-width="1" stroke-dasharray="4 4" opacity="0.28" />
        <text x="${x.toFixed(2)}" y="56" text-anchor="middle" font-size="13" font-weight="700" fill="${col}" class="mono">${i}</text>
        <text x="${x.toFixed(2)}" y="74" text-anchor="middle" font-size="11.5" font-weight="600" fill="#57554f" class="mono">${GM.fmtCm(cm)} cm</text>
      `;
    }

    const repeatsX = Math.ceil(res.inputs.cols / fitSquares);
    const repeatsY = Math.ceil(res.inputs.rows / fitSquares);

    return {
      fitSquares,
      stripCm,
      repeatsX,
      repeatsY,
      svg: `
        <svg width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" style="display:block;flex-shrink:0;" role="img" aria-label="1:1 physical grid marking strip">
          <!-- Crisp alignment rails along top and bottom edge of the strip -->
          <rect x="${padX}" y="34" width="${stripPx.toFixed(2)}" height="54" fill="rgba(22, 22, 21, 0.03)" stroke="#d9d6cc" stroke-width="1" />
          <line x1="${padX}" y1="34" x2="${(padX + stripPx).toFixed(2)}" y2="34" stroke="#111111" stroke-width="1.5" />
          <line x1="${padX}" y1="88" x2="${(padX + stripPx).toFixed(2)}" y2="88" stroke="#111111" stroke-width="1.5" />
          ${ticks}
        </svg>
      `
    };
  }

  /**
   * True 1:1 physical-scale Margin Gauge SVGs (Left/Right & Top/Bottom)
   */
  function buildMarginGaugesSvg(res, pxPerCm) {
    const items = [
      { label: res.marginLeftCm === res.marginRightCm ? "Left & Right Margin" : "Left Margin", cm: res.marginLeftCm }
    ];
    if (res.marginLeftCm !== res.marginRightCm) {
      items.push({ label: "Right Margin", cm: res.marginRightCm });
    }
    items.push({
      label: res.marginTopCm === res.marginBottomCm ? "Top & Bottom Margin" : "Top Margin",
      cm: res.marginTopCm
    });
    if (res.marginTopCm !== res.marginBottomCm) {
      items.push({ label: "Bottom Margin", cm: res.marginBottomCm });
    }

    return items
      .map(function (item) {
        const padX = 24;
        const barPx = item.cm * pxPerCm;
        const totalW = Math.max(180, Math.ceil(barPx + padX * 2 + 12));
        return `
          <div class="s1-gauge-card">
            <div class="s1-gauge-head">
              <span>${item.label}</span>
              <strong class="mono">${GM.fmtCm(item.cm)} cm</strong>
            </div>
            <svg width="${totalW}" height="60" viewBox="0 0 ${totalW} 60" style="display:block;flex-shrink:0;" role="img" aria-label="${item.label} ${GM.fmtCm(item.cm)} cm">
              <text x="${padX}" y="11" text-anchor="middle" font-size="10" font-weight="700" fill="#111111" class="mono">EDGE</text>
              <text x="${(padX + barPx).toFixed(2)}" y="11" text-anchor="middle" font-size="10" font-weight="700" fill="#c84b28" class="mono">MARK</text>
              <rect x="${padX}" y="22" width="${barPx.toFixed(2)}" height="24" fill="rgba(200, 75, 40, 0.14)" stroke="#c84b28" stroke-width="1.8" />
              <line x1="${padX}" y1="16" x2="${padX}" y2="54" stroke="#111111" stroke-width="2.2" />
              <line x1="${(padX + barPx).toFixed(2)}" y1="16" x2="${(padX + barPx).toFixed(2)}" y2="54" stroke="#c84b28" stroke-width="2.2" />
            </svg>
          </div>
        `;
      })
      .join("");
  }

  return {
    COMMON_DIAGONALS,
    getScreenInfo,
    estimatePxPerCmFromDiagonal,
    loadCalibration,
    saveCalibration,
    buildCalibrationRulerSvg,
    buildGridStripSvg,
    buildMarginGaugesSvg
  };
});
