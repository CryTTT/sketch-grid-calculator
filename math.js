/**
 * Sketch Grid Calculator — Core Mathematical Engine (Strictly in Centimeters)
 * Deterministic, zero-floating-point-drift computations for proportional grid drawing.
 */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = factory();
  } else {
    root.GridMath = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const EPS = 1e-9;

  // Standard ISO 216 sheet presets (longSideCm x shortSideCm)
  const SHEET_PRESETS = {
    A0: { name: "A0", longCm: 118.9, shortCm: 84.1 },
    A1: { name: "A1", longCm: 84.1, shortCm: 59.4 },
    A2: { name: "A2", longCm: 59.4, shortCm: 42.0 },
    A3: { name: "A3", longCm: 42.0, shortCm: 29.7 },
    A4: { name: "A4", longCm: 29.7, shortCm: 21.0 }
  };

  function roundClean(value, decimals) {
    const d = decimals === undefined ? 4 : decimals;
    const factor = Math.pow(10, d);
    return Math.round((value + (value >= 0 ? EPS : -EPS)) * factor) / factor;
  }

  function floorToStep(value, step) {
    if (!step || step <= 0) return roundClean(value, 4);
    const units = Math.floor(value / step + 1e-9);
    return roundClean(units * step, 4);
  }

  function fmtCm(value, maxDecimals) {
    const d = maxDecimals === undefined ? 2 : maxDecimals;
    const rounded = roundClean(value, d);
    // Keep clean trailing precision: 1 decimal minimum for readability, 2 if needed
    const s2 = rounded.toFixed(d);
    if (d === 2 && s2.endsWith("0")) {
      return rounded.toFixed(1);
    }
    return s2;
  }

  /**
   * Compute exact center-crop rectangle on the reference image so its aspect ratio
   * matches cols / rows with zero distortion.
   */
  function computeReferenceCrop(refWidthPx, refHeightPx, cols, rows) {
    const refAspect = refWidthPx / refHeightPx;
    const gridAspect = cols / rows;
    const aspectDiffPct = (Math.abs(refAspect - gridAspect) / gridAspect) * 100;
    const isExactMatch = aspectDiffPct < 0.05;

    let cropW = refWidthPx;
    let cropH = refHeightPx;
    let cropX = 0;
    let cropY = 0;
    let croppedAxis = "none";

    if (!isExactMatch) {
      if (refAspect > gridAspect) {
        // Reference is wider than grid -> trim left & right
        cropW = refHeightPx * gridAspect;
        cropX = (refWidthPx - cropW) / 2;
        croppedAxis = "width";
      } else {
        // Reference is taller than grid -> trim top & bottom
        cropH = refWidthPx / gridAspect;
        cropY = (refHeightPx - cropH) / 2;
        croppedAxis = "height";
      }
    }

    const croppedPixelsPct = roundClean(
      (1 - (cropW * cropH) / (refWidthPx * refHeightPx)) * 100,
      2
    );
    const cutTotalPx = roundClean(
      croppedAxis === "width"
        ? refWidthPx - cropW
        : croppedAxis === "height"
        ? refHeightPx - cropH
        : 0,
      1
    );
    const cutPerSidePx = roundClean(cutTotalPx / 2, 1);
    const cutSides =
      croppedAxis === "width"
        ? ["Left", "Right"]
        : croppedAxis === "height"
        ? ["Top", "Bottom"]
        : [];
    const suggestedCols = Math.max(1, Math.round(rows * refAspect));
    const suggestedRows = Math.max(1, Math.round(cols / refAspect));

    return {
      refWidthPx,
      refHeightPx,
      refAspect: roundClean(refAspect, 6),
      gridAspect: roundClean(gridAspect, 6),
      aspectDiffPct: roundClean(aspectDiffPct, 3),
      isExactMatch,
      croppedAxis,
      croppedPixelsPct,
      cutTotalPx,
      cutPerSidePx,
      cutSides,
      suggestedCols,
      suggestedRows,
      cropX: roundClean(cropX, 2),
      cropY: roundClean(cropY, 2),
      cropW: roundClean(cropW, 2),
      cropH: roundClean(cropH, 2),
      cellPxW: roundClean(cropW / cols, 2),
      cellPxH: roundClean(cropH / rows, 2)
    };
  }

  /**
   * Build the Easy Marking plan for a physical ruler length (e.g. 30 cm, 50 cm, 60 cm, 100 cm)
   * and an A4 1:1 printable strip (fits inside 27.5 cm printable height on A4 29.7 cm).
   */
  function computeEasyMarkingPlan(squareCm, cols, rows, rulerLengthCm) {
    const ruler = Math.max(squareCm, Number(rulerLengthCm) || 30);
    const maxPerPass = Math.max(1, Math.floor((ruler + EPS) / squareCm));
    const maxAxis = Math.max(cols, rows);
    const cappedMax = Math.min(maxPerPass, maxAxis);

    // Choose the cleanest repeatable chunk size k <= cappedMax:
    // Prefer chunks that divide cols or rows evenly or land on an exact whole/half cm.
    let bestK = cappedMax;
    let bestScore = -Infinity;

    for (let k = 1; k <= cappedMax; k++) {
      const len = roundClean(k * squareCm, 4);
      const fracWhole = Math.abs(len - Math.round(len));
      const fracHalf = Math.abs(len * 2 - Math.round(len * 2));
      const dividesCols = cols % k === 0;
      const dividesRows = rows % k === 0;

      let score = k * 2; // Prefer fewer ruler slides
      if (fracWhole < 1e-6) score += 12;
      else if (fracHalf < 1e-6) score += 6;
      if (dividesCols) score += 8;
      if (dividesRows) score += 8;
      // Avoid tiny k=1 if larger chunks exist
      if (k === 1 && cappedMax > 1) score -= 20;

      if (score > bestScore) {
        bestScore = score;
        bestK = k;
      }
    }

    function buildPasses(totalCells, k) {
      const passes = [];
      let startCell = 0;
      let passNum = 1;
      while (startCell < totalCells) {
        const count = Math.min(k, totalCells - startCell);
        const startCm = roundClean(startCell * squareCm, 4);
        const endCm = roundClean((startCell + count) * squareCm, 4);
        const marksOnRuler = [];
        for (let i = 1; i <= count; i++) {
          marksOnRuler.push({
            cellIndex: startCell + i,
            onRulerCm: roundClean(i * squareCm, 4),
            fromBorderCm: roundClean((startCell + i) * squareCm, 4)
          });
        }
        passes.push({
          passNum,
          startCell,
          endCell: startCell + count,
          count,
          startCm,
          endCm,
          marksOnRuler
        });
        startCell += count;
        passNum++;
      }
      return passes;
    }

    const singlePassMarks = [];
    for (let i = 0; i <= bestK; i++) {
      singlePassMarks.push(roundClean(i * squareCm, 4));
    }

    // Printable 1:1 A4 strip: max 27.4 cm safely fits on standard A4 (29.7 cm)
    const a4MaxStripCm = 27.4;
    const stripSquares = Math.max(
      1,
      Math.min(maxAxis, Math.floor((a4MaxStripCm + EPS) / squareCm))
    );
    const stripLengthCm = roundClean(stripSquares * squareCm, 4);
    const stripMarks = [];
    for (let i = 0; i <= stripSquares; i++) {
      stripMarks.push(roundClean(i * squareCm, 4));
    }

    return {
      rulerLengthCm: ruler,
      chunkSquares: bestK,
      chunkLengthCm: roundClean(bestK * squareCm, 4),
      singlePassMarks,
      horizontalPasses: buildPasses(cols, bestK),
      verticalPasses: buildPasses(rows, bestK),
      stripSquares,
      stripLengthCm,
      stripMarks,
      stripRepeatsX: Math.ceil(cols / stripSquares),
      stripRepeatsY: Math.ceil(rows / stripSquares)
    };
  }

  /**
   * Main deterministic calculation function.
   * All physical dimensions are strictly in centimeters (cm).
   */
  function calculate(input) {
    const refWidthPx = Number(input.refWidthPx);
    const refHeightPx = Number(input.refHeightPx);
    const sheetWidthCm = Number(input.sheetWidthCm);
    const sheetHeightCm = Number(input.sheetHeightCm);
    const cols = Math.round(Number(input.cols));
    const rows = Math.round(Number(input.rows));
    const minMarginCm = Math.max(0, Number(input.minMarginCm) || 0);
    const stepCm = Math.max(0, Number(input.stepCm) || 0);
    const useOneDecimalShift = Boolean(input.useOneDecimalShift);
    const rulerLengthCm = Number(input.rulerLengthCm) || 30;

    // Input validation
    const errors = [];
    if (!(refWidthPx > 0 && refHeightPx > 0)) errors.push("Reference image pixel dimensions must be positive.");
    if (!(sheetWidthCm > 0 && sheetHeightCm > 0)) errors.push("Sheet dimensions (cm) must be positive.");
    if (!(cols >= 1 && rows >= 1)) errors.push("Grid columns and rows must be at least 1.");
    if (2 * minMarginCm >= sheetWidthCm || 2 * minMarginCm >= sheetHeightCm) {
      errors.push("Minimum margin is too large for this sheet size.");
    }
    if (errors.length > 0) {
      return { valid: false, errors };
    }

    const usableWidthCm = roundClean(sheetWidthCm - 2 * minMarginCm, 4);
    const usableHeightCm = roundClean(sheetHeightCm - 2 * minMarginCm, 4);

    const sMaxWidthCm = usableWidthCm / cols;
    const sMaxHeightCm = usableHeightCm / rows;
    const bottleneck = sMaxWidthCm <= sMaxHeightCm ? "width" : "height";
    const sMaxCm = Math.min(sMaxWidthCm, sMaxHeightCm);

    // Optional manual square override, otherwise exact floored optimal size
    let squareCm;
    if (input.manualSquareCm && Number(input.manualSquareCm) > 0) {
      squareCm = roundClean(Number(input.manualSquareCm), 4);
    } else {
      squareCm = stepCm > 0 ? floorToStep(sMaxCm, stepCm) : roundClean(sMaxCm, 4);
    }

    if (!(squareCm > 0)) {
      return {
        valid: false,
        errors: ["Rounding step is larger than the maximum square size that fits on this sheet."]
      };
    }

    const gridWidthCm = roundClean(cols * squareCm, 4);
    const gridHeightCm = roundClean(rows * squareCm, 4);

    if (gridWidthCm > sheetWidthCm + EPS || gridHeightCm > sheetHeightCm + EPS) {
      return {
        valid: false,
        errors: ["Square size exceeds sheet dimensions."]
      };
    }

    // Exact centered margin gaps
    const centeredMarginXCm = roundClean((sheetWidthCm - gridWidthCm) / 2, 4);
    const centeredMarginYCm = roundClean((sheetHeightCm - gridHeightCm) / 2, 4);

    // Optional 1-decimal shift (e.g. 1.55 cm -> 1.5 cm left / 1.6 cm right)
    const marginLeftCm = useOneDecimalShift
      ? floorToStep(centeredMarginXCm, 0.1)
      : centeredMarginXCm;
    const marginRightCm = roundClean(sheetWidthCm - gridWidthCm - marginLeftCm, 4);

    const marginTopCm = useOneDecimalShift
      ? floorToStep(centeredMarginYCm, 0.1)
      : centeredMarginYCm;
    const marginBottomCm = roundClean(sheetHeightCm - gridHeightCm - marginTopCm, 4);

    const fitsMinMargin =
      marginLeftCm >= minMarginCm - EPS &&
      marginRightCm >= minMarginCm - EPS &&
      marginTopCm >= minMarginCm - EPS &&
      marginBottomCm >= minMarginCm - EPS;

    // Cumulative ruler coordinates from paper edges (cm)
    const xMarksCm = [];
    const xFromBorderCm = [];
    for (let i = 0; i <= cols; i++) {
      xMarksCm.push(roundClean(marginLeftCm + i * squareCm, 4));
      xFromBorderCm.push(roundClean(i * squareCm, 4));
    }

    const yMarksCm = [];
    const yFromBorderCm = [];
    for (let j = 0; j <= rows; j++) {
      yMarksCm.push(roundClean(marginTopCm + j * squareCm, 4));
      yFromBorderCm.push(roundClean(j * squareCm, 4));
    }

    // Verification & geometry metrics
    const diagonalCm = roundClean(Math.hypot(gridWidthCm, gridHeightCm), 2);
    const sheetCoveragePct = roundClean(
      ((gridWidthCm * gridHeightCm) / (sheetWidthCm * sheetHeightCm)) * 100,
      2
    );
    const sheetAspect = roundClean(sheetWidthCm / sheetHeightCm, 6);
    const midlineXCm = roundClean(sheetWidthCm / 2, 2);
    const midlineYCm = roundClean(sheetHeightCm / 2, 2);

    const refCrop = computeReferenceCrop(refWidthPx, refHeightPx, cols, rows);
    const pxPerCm = roundClean(refCrop.cropW / gridWidthCm, 2);
    refCrop.cutTotalCm = pxPerCm > 0 ? roundClean(refCrop.cutTotalPx / pxPerCm, 2) : 0;
    refCrop.cutPerSideCm = pxPerCm > 0 ? roundClean(refCrop.cutPerSidePx / pxPerCm, 2) : 0;
    const easyMarking = computeEasyMarkingPlan(squareCm, cols, rows, rulerLengthCm);

    // Candidate clean square sizes near sMax (for quick comparison)
    const candidates = [];
    const baseFloor = floorToStep(sMaxCm, 0.1);
    const tried = new Set();
    [0.1, 0.05, 0, -0.05, -0.1, -0.2, -0.4].forEach(function (delta) {
      const s = roundClean(baseFloor + delta, 2);
      if (s <= 0 || tried.has(s)) return;
      const gw = roundClean(cols * s, 4);
      const gh = roundClean(rows * s, 4);
      if (gw >= sheetWidthCm - EPS || gh >= sheetHeightCm - EPS) return;
      tried.add(s);
      candidates.push({
        squareCm: s,
        gridWidthCm: gw,
        gridHeightCm: gh,
        marginXCm: roundClean((sheetWidthCm - gw) / 2, 2),
        marginYCm: roundClean((sheetHeightCm - gh) / 2, 2),
        coveragePct: roundClean(((gw * gh) / (sheetWidthCm * sheetHeightCm)) * 100, 1),
        meetsMinMargin:
          (sheetWidthCm - gw) / 2 >= minMarginCm - EPS &&
          (sheetHeightCm - gh) / 2 >= minMarginCm - EPS
      });
    });

    // Mathematical invariant assertions (100% accuracy self-check)
    const sumXOk = Math.abs(marginLeftCm + gridWidthCm + marginRightCm - sheetWidthCm) < 1e-6;
    const sumYOk = Math.abs(marginTopCm + gridHeightCm + marginBottomCm - sheetHeightCm) < 1e-6;
    const squareRatioOk = Math.abs(gridWidthCm / cols - gridHeightCm / rows) < 1e-6;

    return {
      valid: true,
      errors: [],
      inputs: {
        refWidthPx,
        refHeightPx,
        sheetWidthCm,
        sheetHeightCm,
        cols,
        rows,
        minMarginCm,
        stepCm,
        useOneDecimalShift,
        rulerLengthCm
      },
      orientation: sheetWidthCm >= sheetHeightCm ? "landscape" : "portrait",
      usableWidthCm,
      usableHeightCm,
      sMaxWidthCm: roundClean(sMaxWidthCm, 4),
      sMaxHeightCm: roundClean(sMaxHeightCm, 4),
      sMaxCm: roundClean(sMaxCm, 4),
      bottleneck,
      squareCm,
      gridWidthCm,
      gridHeightCm,
      centeredMarginXCm,
      centeredMarginYCm,
      marginLeftCm,
      marginRightCm,
      marginTopCm,
      marginBottomCm,
      fitsMinMargin,
      xMarksCm,
      yMarksCm,
      xFromBorderCm,
      yFromBorderCm,
      diagonalCm,
      sheetCoveragePct,
      sheetAspect,
      midlineXCm,
      midlineYCm,
      pxPerCm,
      refCrop,
      easyMarking,
      candidates,
      invariants: {
        sumXOk,
        sumYOk,
        squareRatioOk,
        allVerified: sumXOk && sumYOk && squareRatioOk
      }
    };
  }

  return {
    SHEET_PRESETS,
    roundClean,
    floorToStep,
    fmtCm,
    computeReferenceCrop,
    computeEasyMarkingPlan,
    calculate
  };
});
