/**
 * Sketch Grid — Architectural SVG Blueprint & 1:1 A4 Print Strip Renderer
 * Clean Swiss drafting aesthetics. Strictly centimeters (cm). Zero invented details.
 */
(function (root, factory) {
  root.GridBlueprint = factory(root.GridMath);
})(typeof self !== "undefined" ? self : this, function (GM) {
  "use strict";

  function getPalette() {
    const isDark = document.body.classList.contains("dark");
    return isDark
      ? {
          paper: "#faf9f6",
          paperStroke: "#52524e",
          marginFill: "rgba(228, 106, 69, 0.16)",
          marginHatch: "rgba(228, 106, 69, 0.34)",
          gridLine: "rgba(22, 22, 21, 0.32)",
          gridLineArt: "rgba(255, 255, 255, 0.72)",
          gridFrame: "#161615",
          accent: "#e46a45",
          ink: "#f2f1ec",
          inkMuted: "#9b988e",
          inkOnPaper: "#161615",
          dimLine: "#7c7a72",
          midline: "#8b5cf6"
        }
      : {
          paper: "#ffffff",
          paperStroke: "#161615",
          marginFill: "rgba(200, 75, 40, 0.10)",
          marginHatch: "rgba(200, 75, 40, 0.24)",
          gridLine: "rgba(22, 22, 21, 0.28)",
          gridLineArt: "rgba(255, 255, 255, 0.72)",
          gridFrame: "#161615",
          accent: "#c84b28",
          ink: "#161615",
          inkMuted: "#6b6961",
          inkOnPaper: "#161615",
          dimLine: "#8c8980",
          midline: "#6d28d9"
        };
  }

  /**
   * Minimal architectural hairline dimension line (no clunky pill boxes!)
   */
  function archDim(x1, y1, x2, y2, label, color, vertical, labelShift) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const shift = labelShift === undefined ? -10 : labelShift;
    const tick = 5;

    if (!vertical) {
      return `
        <line x1="${x1}" y1="${y1 - tick}" x2="${x1}" y2="${y1 + tick}" stroke="${color}" stroke-width="1.3" />
        <line x1="${x2}" y1="${y2 - tick}" x2="${x2}" y2="${y2 + tick}" stroke="${color}" stroke-width="1.3" />
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.2" />
        <text x="${mx}" y="${my + shift}" text-anchor="middle" font-size="16" font-weight="600" fill="${color}" class="mono">${label}</text>
      `;
    }
    return `
      <line x1="${x1 - tick}" y1="${y1}" x2="${x1 + tick}" y2="${y1}" stroke="${color}" stroke-width="1.3" />
      <line x1="${x2 - tick}" y1="${y2}" x2="${x2 + tick}" y2="${y2}" stroke="${color}" stroke-width="1.3" />
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.2" />
      <text x="${mx + shift}" y="${my}" text-anchor="middle" font-size="16" font-weight="600" fill="${color}" class="mono" transform="rotate(-90 ${mx + shift} ${my})">${label}</text>
    `;
  }

  /**
   * Tab 1: Full Sheet Blueprint (Gallery-clean architectural elevation)
   */
  function renderFullView(res, opts) {
    const p = getPalette();
    const { sheetWidthCm, sheetHeightCm, cols, rows } = res.inputs;
    const scale = 780 / Math.max(sheetWidthCm, sheetHeightCm);

    const sw = sheetWidthCm * scale;
    const sh = sheetHeightCm * scale;
    const sx = 96;
    const sy = 56;
    const vbW = Math.round(sx + sw + 96);
    const vbH = Math.round(sy + sh + 74);

    const ml = res.marginLeftCm * scale;
    const mr = res.marginRightCm * scale;
    const mt = res.marginTopCm * scale;
    const mb = res.marginBottomCm * scale;
    const gw = res.gridWidthCm * scale;
    const gh = res.gridHeightCm * scale;
    const cell = res.squareCm * scale;
    const gx = sx + ml;
    const gy = sy + mt;

    const showArt = opts.showArt && opts.artUrl;
    const strokeCol = showArt ? p.gridLineArt : p.gridLine;

    let gridLines = "";
    for (let i = 1; i < cols; i++) {
      const x = gx + i * cell;
      gridLines += `<line x1="${x}" y1="${gy}" x2="${x}" y2="${gy + gh}" stroke="${strokeCol}" stroke-width="1.15" />`;
    }
    for (let j = 1; j < rows; j++) {
      const y = gy + j * cell;
      gridLines += `<line x1="${gx}" y1="${y}" x2="${gx + gw}" y2="${y}" stroke="${strokeCol}" stroke-width="1.15" />`;
    }

    // Subtle column/row index along margin edges if room allows
    let indices = "";
    if (cols <= 22 && mt >= 15) {
      for (let i = 0; i < cols; i++) {
        indices += `<text x="${gx + i * cell + cell / 2}" y="${gy - 6}" text-anchor="middle" font-size="12" font-weight="600" fill="${p.inkOnPaper}" opacity="0.55" class="mono">${i + 1}</text>`;
      }
    }

    const lrNote =
      res.marginLeftCm === res.marginRightCm
        ? `L / R margin ${GM.fmtCm(res.marginLeftCm)} cm`
        : `L ${GM.fmtCm(res.marginLeftCm)} · R ${GM.fmtCm(res.marginRightCm)} cm`;
    const tbNote =
      res.marginTopCm === res.marginBottomCm
        ? `T / B margin ${GM.fmtCm(res.marginTopCm)} cm`
        : `T ${GM.fmtCm(res.marginTopCm)} · B ${GM.fmtCm(res.marginBottomCm)} cm`;

    return `
      <svg viewBox="0 0 ${vbW} ${vbH}" role="img" aria-label="Full sheet blueprint in centimeters">
        <defs>
          <pattern id="marginHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="${p.marginHatch}" stroke-width="1.5" />
          </pattern>
          <filter id="softShadow" x="-8%" y="-8%" width="116%" height="118%">
            <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000000" flood-opacity="0.11" />
          </filter>
          <clipPath id="gridClip">
            <rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" />
          </clipPath>
        </defs>

        <!-- Sheet Paper -->
        <rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${p.paper}" filter="url(#softShadow)" />

        <!-- Margin Gaps (Subtle Architectural Hatch) -->
        <rect x="${sx}" y="${sy}" width="${sw}" height="${mt}" fill="${p.marginFill}" />
        <rect x="${sx}" y="${gy + gh}" width="${sw}" height="${mb}" fill="${p.marginFill}" />
        <rect x="${sx}" y="${gy}" width="${ml}" height="${gh}" fill="${p.marginFill}" />
        <rect x="${gx + gw}" y="${gy}" width="${mr}" height="${gh}" fill="${p.marginFill}" />

        <rect x="${sx}" y="${sy}" width="${sw}" height="${mt}" fill="url(#marginHatch)" />
        <rect x="${sx}" y="${gy + gh}" width="${sw}" height="${mb}" fill="url(#marginHatch)" />
        <rect x="${sx}" y="${gy}" width="${ml}" height="${gh}" fill="url(#marginHatch)" />
        <rect x="${gx + gw}" y="${gy}" width="${mr}" height="${gh}" fill="url(#marginHatch)" />

        <!-- Sheet Outer Hairline -->
        <rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="none" stroke="${p.paperStroke}" stroke-width="1.6" />

        <!-- Grid Content -->
        ${
          showArt
            ? `<g clip-path="url(#gridClip)"><image href="${opts.artUrl}" x="${gx}" y="${gy}" width="${gw}" height="${gh}" preserveAspectRatio="xMidYMid slice" opacity="0.92" /></g>`
            : `<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" fill="rgba(22,22,21,0.03)" />`
        }

        ${gridLines}
        <rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" fill="none" stroke="${p.gridFrame}" stroke-width="2" />

        <!-- Subtle Accent Highlight on Square (1,1) -->
        <rect x="${gx}" y="${gy}" width="${cell}" height="${cell}" fill="rgba(200, 75, 40, 0.14)" stroke="${p.accent}" stroke-width="2" />

        ${indices}

        <!-- Outer Sheet Dimensions (Top & Left) -->
        ${archDim(sx, sy - 22, sx + sw, sy - 22, `Sheet ${GM.fmtCm(sheetWidthCm)} cm`, p.inkMuted, false, -10)}
        ${archDim(sx - 24, sy, sx - 24, sy + sh, `Sheet ${GM.fmtCm(sheetHeightCm)} cm`, p.inkMuted, true, -10)}

        <!-- Grid Dimensions (Bottom & Right) -->
        <line x1="${gx}" y1="${gy + gh}" x2="${gx}" y2="${sy + sh + 34}" stroke="${p.accent}" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.55" />
        <line x1="${gx + gw}" y1="${gy + gh}" x2="${gx + gw}" y2="${sy + sh + 34}" stroke="${p.accent}" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.55" />
        ${archDim(gx, sy + sh + 28, gx + gw, sy + sh + 28, `Grid ${GM.fmtCm(res.gridWidthCm)} cm  (${cols} × ${GM.fmtCm(res.squareCm)} cm)`, p.accent, false, 22)}

        <line x1="${gx + gw}" y1="${gy}" x2="${sx + sw + 34}" y2="${gy}" stroke="${p.accent}" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.55" />
        <line x1="${gx + gw}" y1="${gy + gh}" x2="${sx + sw + 34}" y2="${gy + gh}" stroke="${p.accent}" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.55" />
        ${archDim(sx + sw + 28, gy, sx + sw + 28, gy + gh, `Grid ${GM.fmtCm(res.gridHeightCm)} cm  (${rows} × ${GM.fmtCm(res.squareCm)} cm)`, p.accent, true, 22)}

        <!-- Quiet Margin Footnote -->
        <text x="${sx}" y="${sy + sh + 52}" font-size="13.5" font-weight="500" fill="${p.inkMuted}" class="mono">${lrNote}  ·  ${tbNote}</text>
      </svg>
    `;
  }

  /**
   * Tab 2: Magnified Top-Left Corner Margin Gap Detail (strictly cm)
   */
  function renderCornerView(res, opts) {
    const p = getPalette();
    const ml = res.marginLeftCm;
    const mt = res.marginTopCm;
    const sq = res.squareCm;
    const ox = 112;
    const oy = 84;
    const vbW = 940;
    const vbH = 570;

    const spanXCm = ml + sq * 1.9;
    const spanYCm = mt + sq * 1.25;
    const S = Math.min((vbW - ox - 28) / spanXCm, (vbH - oy - 24) / spanYCm);

    const cmX = (cm) => ox + cm * S;
    const cmY = (cm) => oy + cm * S;
    const showArt = opts.showArt && opts.artUrl;

    return `
      <svg viewBox="0 0 ${vbW} ${vbH}" role="img" aria-label="Magnified top-left margin gap detail in centimeters">
        <defs>
          <pattern id="cornerHatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="10" stroke="${p.marginHatch}" stroke-width="1.6" />
          </pattern>
          <filter id="cornerShadow" x="-6%" y="-6%" width="112%" height="112%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000000" flood-opacity="0.1" />
          </filter>
          <clipPath id="cornerArtClip">
            <rect x="${cmX(ml)}" y="${cmY(mt)}" width="${vbW - 24 - cmX(ml)}" height="${vbH - 22 - cmY(mt)}" />
          </clipPath>
        </defs>

        <!-- Sheet corner -->
        <rect x="${cmX(0)}" y="${cmY(0)}" width="${vbW - 24 - cmX(0)}" height="${vbH - 22 - cmY(0)}" fill="${p.paper}" filter="url(#cornerShadow)" />

        <!-- Top & Left Margin Gaps -->
        <rect x="${cmX(0)}" y="${cmY(0)}" width="${vbW - 24 - cmX(0)}" height="${mt * S}" fill="${p.marginFill}" />
        <rect x="${cmX(0)}" y="${cmY(mt)}" width="${ml * S}" height="${vbH - 22 - cmY(mt)}" fill="${p.marginFill}" />
        <rect x="${cmX(0)}" y="${cmY(0)}" width="${vbW - 24 - cmX(0)}" height="${mt * S}" fill="url(#cornerHatch)" />
        <rect x="${cmX(0)}" y="${cmY(mt)}" width="${ml * S}" height="${vbH - 22 - cmY(mt)}" fill="url(#cornerHatch)" />

        <!-- Paper Outer Edge -->
        <polyline points="${vbW - 24},${cmY(0)} ${cmX(0)},${cmY(0)} ${cmX(0)},${vbH - 22}" fill="none" stroke="${p.paperStroke}" stroke-width="2.2" />

        <!-- Optional Artwork inside Grid -->
        ${
          showArt
            ? `<g clip-path="url(#cornerArtClip)"><image href="${opts.artUrl}" x="${cmX(ml)}" y="${cmY(mt)}" width="${res.gridWidthCm * S}" height="${res.gridHeightCm * S}" preserveAspectRatio="xMidYMid slice" opacity="0.88" /></g>`
            : `<rect x="${cmX(ml)}" y="${cmY(mt)}" width="${vbW - 24 - cmX(ml)}" height="${vbH - 22 - cmY(mt)}" fill="rgba(22,22,21,0.03)" />`
        }

        <!-- Visible Squares -->
        <rect x="${cmX(ml)}" y="${cmY(mt)}" width="${sq * S}" height="${sq * S}" fill="none" stroke="${p.accent}" stroke-width="2.4" />
        <rect x="${cmX(ml + sq)}" y="${cmY(mt)}" width="${sq * S}" height="${sq * S}" fill="none" stroke="${showArt ? p.gridLineArt : p.gridLine}" stroke-width="1.4" />
        <rect x="${cmX(ml)}" y="${cmY(mt + sq)}" width="${sq * S}" height="${vbH - 22 - cmY(mt + sq)}" fill="none" stroke="${showArt ? p.gridLineArt : p.gridLine}" stroke-width="1.4" />

        <!-- Origin Corner Marker -->
        <circle cx="${cmX(ml)}" cy="${cmY(mt)}" r="5" fill="${p.accent}" stroke="#ffffff" stroke-width="2" />
        <text x="${cmX(ml) + 14}" y="${cmY(mt) + 22}" font-size="14.5" font-weight="600" fill="${showArt ? '#ffffff' : p.inkOnPaper}" class="mono">(${GM.fmtCm(ml)}, ${GM.fmtCm(mt)}) cm</text>

        <!-- Clean Square Label -->
        <text x="${cmX(ml) + (sq * S) / 2}" y="${cmY(mt) + (sq * S) / 2}" text-anchor="middle" font-size="18" font-weight="700" fill="${showArt ? '#ffffff' : p.inkOnPaper}" class="mono">${GM.fmtCm(sq)} × ${GM.fmtCm(sq)} cm</text>
        <text x="${cmX(ml) + (sq * S) / 2}" y="${cmY(mt) + (sq * S) / 2 + 22}" text-anchor="middle" font-size="13" fill="${showArt ? 'rgba(255,255,255,0.8)' : p.inkMuted}">Col 1 · Row 1</text>

        <!-- Clean Top Dimension Lines -->
        <line x1="${cmX(0)}" y1="42" x2="${cmX(0)}" y2="${cmY(0)}" stroke="${p.accent}" stroke-width="1" stroke-dasharray="3 3" opacity="0.6" />
        <line x1="${cmX(ml)}" y1="42" x2="${cmX(ml)}" y2="${cmY(mt)}" stroke="${p.accent}" stroke-width="1" stroke-dasharray="3 3" opacity="0.6" />
        <line x1="${cmX(ml + sq)}" y1="42" x2="${cmX(ml + sq)}" y2="${cmY(mt)}" stroke="${p.inkMuted}" stroke-width="1" stroke-dasharray="3 3" opacity="0.5" />
        ${archDim(cmX(0), 48, cmX(ml), 48, `${GM.fmtCm(ml)} cm`, p.accent, false, -12)}
        ${archDim(cmX(ml), 48, cmX(ml + sq), 48, `Square ${GM.fmtCm(sq)} cm`, p.ink, false, -12)}

        <!-- Clean Left Dimension Lines -->
        <line x1="56" y1="${cmY(0)}" x2="${cmX(0)}" y2="${cmY(0)}" stroke="${p.accent}" stroke-width="1" stroke-dasharray="3 3" opacity="0.6" />
        <line x1="56" y1="${cmY(mt)}" x2="${cmX(ml)}" y2="${cmY(mt)}" stroke="${p.accent}" stroke-width="1" stroke-dasharray="3 3" opacity="0.6" />
        <line x1="56" y1="${cmY(mt + sq)}" x2="${cmX(ml)}" y2="${cmY(mt + sq)}" stroke="${p.inkMuted}" stroke-width="1" stroke-dasharray="3 3" opacity="0.5" />
        ${archDim(62, cmY(0), 62, cmY(mt), `${GM.fmtCm(mt)} cm`, p.accent, true, -12)}
        ${archDim(62, cmY(mt), 62, cmY(mt + sq), `Square ${GM.fmtCm(sq)} cm`, p.ink, true, -12)}
      </svg>
    `;
  }

  /**
   * Tab 3: Marking, Ruler Ticks & Diagonal Verification (strictly cm)
   */
  function renderRulerView(res, opts) {
    const p = getPalette();
    const { sheetWidthCm, sheetHeightCm, cols, rows } = res.inputs;
    const scale = 780 / Math.max(sheetWidthCm, sheetHeightCm);
    const sw = sheetWidthCm * scale;
    const sh = sheetHeightCm * scale;
    const sx = 98;
    const sy = 76;
    const vbW = Math.round(sx + sw + 74);
    const vbH = Math.round(sy + sh + 46);

    const ml = res.marginLeftCm * scale;
    const mr = res.marginRightCm * scale;
    const mt = res.marginTopCm * scale;
    const mb = res.marginBottomCm * scale;
    const gw = res.gridWidthCm * scale;
    const gh = res.gridHeightCm * scale;
    const gx = sx + ml;
    const gy = sy + mt;
    const zeroMode = Boolean(opts.zeroAtMargin);

    let vLines = "";
    let xTicks = "";
    const xSource = zeroMode ? res.xFromBorderCm : res.xMarksCm;
    for (let i = 0; i <= cols; i++) {
      const x = sx + res.xMarksCm[i] * scale;
      const isOuter = i === 0 || i === cols;
      vLines += `<line x1="${x}" y1="${gy}" x2="${x}" y2="${gy + gh}" stroke="${isOuter ? p.gridFrame : p.gridLine}" stroke-width="${isOuter ? 2 : 1}" />`;
      if (cols <= 22 || i % 2 === 0 || isOuter) {
        const yOff = i % 2 === 0 ? sy - 34 : sy - 14;
        xTicks += `
          <line x1="${x}" y1="${sy}" x2="${x}" y2="${yOff + 4}" stroke="${isOuter ? p.accent : p.dimLine}" stroke-width="1" />
          <text x="${x}" y="${yOff}" text-anchor="middle" font-size="13.5" font-weight="${isOuter ? 700 : 500}" fill="${isOuter ? p.accent : p.ink}" class="mono">${GM.fmtCm(xSource[i])}</text>
        `;
      }
    }

    let hLines = "";
    let yTicks = "";
    const ySource = zeroMode ? res.yFromBorderCm : res.yMarksCm;
    const centerRow = rows % 2 === 0 ? rows / 2 : -1;
    for (let j = 0; j <= rows; j++) {
      const y = sy + res.yMarksCm[j] * scale;
      const isOuter = j === 0 || j === rows;
      const isCenter = j === centerRow;
      hLines += `<line x1="${gx}" y1="${y}" x2="${gx + gw}" y2="${y}" stroke="${isOuter ? p.gridFrame : isCenter ? p.midline : p.gridLine}" stroke-width="${isOuter ? 2 : isCenter ? 1.8 : 1}" ${isCenter ? 'stroke-dasharray="6 4"' : ""} />`;
      if (rows <= 18 || j % 2 === 0 || isOuter) {
        yTicks += `
          <line x1="${sx - 8}" y1="${y}" x2="${sx}" y2="${y}" stroke="${isCenter ? p.midline : isOuter ? p.accent : p.dimLine}" stroke-width="1.2" />
          <text x="${sx - 13}" y="${y + 5}" text-anchor="end" font-size="14" font-weight="${isOuter || isCenter ? 700 : 500}" fill="${isCenter ? p.midline : isOuter ? p.accent : p.ink}" class="mono">${GM.fmtCm(ySource[j])}</text>
        `;
      }
    }

    return `
      <svg viewBox="0 0 ${vbW} ${vbH}" role="img" aria-label="Ruler tick marks and diagonal check in centimeters">
        <defs>
          <filter id="rShadow" x="-8%" y="-8%" width="116%" height="118%">
            <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000000" flood-opacity="0.1" />
          </filter>
        </defs>

        <text x="${sx + sw / 2}" y="18" text-anchor="middle" font-size="13.5" font-weight="600" fill="${p.inkMuted}" class="mono">${zeroMode ? "MARKS FROM OUTER GRID BORDER (0 cm ON BORDER)" : "MARKS FROM LEFT & TOP PAPER EDGE (cm)"}</text>

        <!-- Sheet -->
        <rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${p.paper}" filter="url(#rShadow)" />

        <!-- Margins -->
        <rect x="${sx}" y="${sy}" width="${sw}" height="${mt}" fill="${p.marginFill}" />
        <rect x="${sx}" y="${gy + gh}" width="${sw}" height="${mb}" fill="${p.marginFill}" />
        <rect x="${sx}" y="${gy}" width="${ml}" height="${gh}" fill="${p.marginFill}" />
        <rect x="${gx + gw}" y="${gy}" width="${mr}" height="${gh}" fill="${p.marginFill}" />
        <rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="none" stroke="${p.paperStroke}" stroke-width="1.6" />

        ${vLines}
        ${hLines}

        <!-- Diagonal Verification -->
        <line x1="${gx}" y1="${gy}" x2="${gx + gw}" y2="${gy + gh}" stroke="${p.diag}" stroke-width="2.2" stroke-dasharray="10 6" />
        <line x1="${gx + gw}" y1="${gy}" x2="${gx}" y2="${gy + gh}" stroke="${p.diag}" stroke-width="1.2" stroke-dasharray="6 6" opacity="0.4" />
        <circle cx="${gx}" cy="${gy}" r="4.5" fill="${p.diag}" />
        <circle cx="${gx + gw}" cy="${gy + gh}" r="4.5" fill="${p.diag}" />

        <rect x="${gx + gw / 2 - 120}" y="${gy + gh / 2 + 24}" width="240" height="30" rx="15" fill="${p.paper}" stroke="${p.diag}" stroke-width="1.4" />
        <text x="${gx + gw / 2}" y="${gy + gh / 2 + 44}" text-anchor="middle" font-size="14.5" font-weight="700" fill="${p.diag}" class="mono">Diagonal ${GM.fmtCm(res.diagonalCm)} cm</text>

        ${xTicks}
        ${yTicks}

        <text x="${sx + sw + 12}" y="${sy + sh / 2}" font-size="13" font-weight="600" fill="${p.accent}" class="mono">R ${GM.fmtCm(res.marginRightCm)}</text>
        <text x="${sx + sw / 2}" y="${sy + sh + 28}" text-anchor="middle" font-size="13.5" fill="${p.inkMuted}" class="mono">Step +${GM.fmtCm(res.squareCm)} cm  ·  L ${GM.fmtCm(res.marginLeftCm)} · R ${GM.fmtCm(res.marginRightCm)} · T/B ${GM.fmtCm(res.marginTopCm)} cm</text>
      </svg>
    `;
  }

  /**
   * 1:1 TRUE PHYSICAL SCALE A4 Printable Paper Ruler Strip (1 SVG unit = 1.000 cm)
   */
  function renderPrintableStripHtml(res) {
    const em = res.easyMarking;
    const sq = res.squareCm;
    const stripLen = em.stripLengthCm;
    const pageW = 19.0;
    const pageH = Math.max(27.6, stripLen + 0.6);

    function buildSingleStrip(xCm, title) {
      const yTop = 0.3;
      const w = 3.6;
      let ticks = "";
      for (let i = 0; i <= em.stripSquares; i++) {
        const y = yTop + i * sq;
        const val = GM.fmtCm(i * sq);
        ticks += `
          <line x1="${xCm}" y1="${y}" x2="${xCm + 1.0}" y2="${y}" stroke="#000000" stroke-width="0.045" />
          <line x1="${xCm + w - 1.0}" y1="${y}" x2="${xCm + w}" y2="${y}" stroke="#000000" stroke-width="0.045" />
          <line x1="${xCm + 1.0}" y1="${y}" x2="${xCm + w - 1.0}" y2="${y}" stroke="#94a3b8" stroke-width="0.015" stroke-dasharray="0.12 0.12" />
          <text x="${xCm + w / 2}" y="${y + (i === 0 ? 0.36 : -0.1)}" text-anchor="middle" font-size="0.32" font-weight="700" fill="#000000" font-family="monospace">${i} (${val} cm)</text>
        `;
      }
      return `
        <rect x="${xCm}" y="${yTop}" width="${w}" height="${stripLen}" fill="none" stroke="#000000" stroke-width="0.03" stroke-dasharray="0.18 0.12" />
        <text x="${xCm + w / 2}" y="${yTop + stripLen / 2}" text-anchor="middle" font-size="0.28" fill="#475569" transform="rotate(-90 ${xCm + w / 2} ${yTop + stripLen / 2})">${title} — Cut on dashed edge</text>
        ${ticks}
      `;
    }

    const gx = 9.0;
    const gy = 3.2;
    const gauges = [
      { label: "Left Margin", val: res.marginLeftCm },
      { label: "Right Margin", val: res.marginRightCm },
      { label: "Top Margin", val: res.marginTopCm },
      { label: "Bottom Margin", val: res.marginBottomCm }
    ];
    let gaugeSvg = "";
    gauges.forEach(function (g, idx) {
      const y = gy + idx * 2.1;
      const w = Math.min(9.5, g.val);
      gaugeSvg += `
        <text x="${gx}" y="${y - 0.15}" font-size="0.34" font-weight="700" fill="#000000" font-family="monospace">${g.label}: ${GM.fmtCm(g.val)} cm</text>
        <rect x="${gx}" y="${y}" width="${w}" height="1.15" fill="#f1f5f9" stroke="#000000" stroke-width="0.04" />
        <text x="${gx + w / 2}" y="${y + 0.72}" text-anchor="middle" font-size="0.32" font-weight="700" fill="#000000" font-family="monospace">${GM.fmtCm(g.val)} cm</text>
      `;
    });

    let calTicks = "";
    for (let c = 0; c <= 10; c++) {
      const x = gx + c;
      calTicks += `
        <line x1="${x}" y1="0.9" x2="${x}" y2="${c % 5 === 0 ? 1.65 : 1.4}" stroke="#000000" stroke-width="0.04" />
        <text x="${x}" y="2.05" text-anchor="middle" font-size="0.28" font-family="monospace" fill="#000000">${c}</text>
      `;
    }

    return `
      <svg width="${pageW}cm" height="${pageH}cm" viewBox="0 0 ${pageW} ${pageH}" xmlns="http://www.w3.org/2000/svg">
        ${buildSingleStrip(0.2, `STRIP A (${em.stripSquares} × ${GM.fmtCm(sq)} cm)`)}
        ${buildSingleStrip(4.3, `STRIP B (${em.stripSquares} × ${GM.fmtCm(sq)} cm)`)}
        <text x="${gx}" y="0.55" font-size="0.36" font-weight="700" fill="#000000" font-family="sans-serif">PRINTER 1:1 CHECK BAR (Must measure exact 10.0 cm)</text>
        <line x1="${gx}" y1="0.9" x2="${gx + 10}" y2="0.9" stroke="#000000" stroke-width="0.05" />
        ${calTicks}
        <text x="${gx}" y="2.75" font-size="0.38" font-weight="700" fill="#000000" font-family="sans-serif">1:1 MARGIN GAUGES (Cut &amp; align to paper edge)</text>
        ${gaugeSvg}
        <rect x="${gx}" y="12.2" width="9.6" height="7.6" fill="none" stroke="#334155" stroke-width="0.03" rx="0.2" />
        <text x="${gx + 0.35}" y="12.9" font-size="0.38" font-weight="700" fill="#000000" font-family="sans-serif">SKETCH GRID SETUP (cm)</text>
        <text x="${gx + 0.35}" y="13.7" font-size="0.33" fill="#000000" font-family="monospace">Sheet: ${GM.fmtCm(res.inputs.sheetWidthCm)} × ${GM.fmtCm(res.inputs.sheetHeightCm)} cm</text>
        <text x="${gx + 0.35}" y="14.4" font-size="0.33" fill="#000000" font-family="monospace">Grid:  ${res.inputs.cols} × ${res.inputs.rows} (${GM.fmtCm(sq)} cm squares)</text>
        <text x="${gx + 0.35}" y="15.1" font-size="0.33" fill="#000000" font-family="monospace">Area:  ${GM.fmtCm(res.gridWidthCm)} × ${GM.fmtCm(res.gridHeightCm)} cm</text>
        <text x="${gx + 0.35}" y="15.8" font-size="0.33" fill="#000000" font-family="monospace">Diag:  ${GM.fmtCm(res.diagonalCm)} cm</text>
        <text x="${gx + 0.35}" y="16.9" font-size="0.30" fill="#000000" font-family="sans-serif">1. Print at 100% / Actual Size &amp; verify 10.0 cm bar.</text>
        <text x="${gx + 0.35}" y="17.5" font-size="0.30" fill="#000000" font-family="sans-serif">2. Cut Strip A &amp; tick ${em.stripRepeatsX}× across, ${em.stripRepeatsY}× down.</text>
        <text x="${gx + 0.35}" y="18.1" font-size="0.30" fill="#000000" font-family="sans-serif">3. Reuse the same strip on opposite edges.</text>
      </svg>
    `;
  }

  return {
    renderFullView,
    renderCornerView,
    renderRulerView,
    renderPrintableStripHtml
  };
});
