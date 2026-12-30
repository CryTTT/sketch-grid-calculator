/**
 * Sketch Grid — Studio UI Controller
 */
(function () {
  "use strict";

  const GM = window.GridMath;
  const GB = window.GridBlueprint;
  const S1 = window.Screen1to1;
  const savedCal = S1 ? S1.loadCalibration() : { pxPerCm: 37.8, calibrated: false, sameScreen: true, diagInches: "" };

  const state = {
    preset: "A1",
    refWidthPx: 3072,
    refHeightPx: 2048,
    refFileName: "Drop reference image",
    artUrl: null,
    artImage: null,
    sheetWidthCm: 84.1,
    sheetHeightCm: 59.4,
    cols: 15,
    rows: 10,
    autoOrient: true,
    minMarginCm: 1.0,
    stepCm: 0.1,
    manualSquareCm: null,
    useOneDecimalShift: false,
    rulerLengthCm: 30,
    activeTab: "full",
    showArt: true,
    zeroAtMargin: true,
    proofOpen: false,
    screenPxPerCm: savedCal.pxPerCm,
    screenCalibrated: savedCal.calibrated && savedCal.sameScreen,
    screenCalMode: "ruler",
    screenDiagInches: savedCal.diagInches || "",
    lighttableOpen: false,
    lighttableLocked: false
  };

  const el = {
    dropzone: document.getElementById("dropzone"),
    fileInput: document.getElementById("fileInput"),
    thumbBox: document.getElementById("thumbBox"),
    fileTitle: document.getElementById("fileTitle"),
    fileMeta: document.getElementById("fileMeta"),
    ratioTag: document.getElementById("ratioTag"),
    orientTag: document.getElementById("orientTag"),
    refW: document.getElementById("refW"),
    refH: document.getElementById("refH"),
    presetChips: document.getElementById("presetChips"),
    sheetW: document.getElementById("sheetW"),
    sheetH: document.getElementById("sheetH"),
    cols: document.getElementById("cols"),
    rows: document.getElementById("rows"),
    autoOrient: document.getElementById("autoOrient"),
    minMargin: document.getElementById("minMargin"),
    rulerSelect: document.getElementById("rulerSelect"),
    sqPills: document.getElementById("sqPills"),
    metricsInline: document.getElementById("metricsInline"),
    cropAlert: document.getElementById("cropAlert"),
    railCropWarn: document.getElementById("railCropWarn"),
    cropPreview: document.getElementById("cropPreview"),
    cropPreviewCanvas: document.getElementById("cropPreviewCanvas"),
    cropPreviewImg: document.getElementById("cropPreviewImg"),
    cropCutTop: document.getElementById("cropCutTop"),
    cropCutBottom: document.getElementById("cropCutBottom"),
    cropCutLeft: document.getElementById("cropCutLeft"),
    cropCutRight: document.getElementById("cropCutRight"),
    cropKeepArea: document.getElementById("cropKeepArea"),
    stageTabs: document.getElementById("stageTabs"),
    svgStage: document.getElementById("svgStage"),
    markingBar: document.getElementById("markingBar"),
    proofDrawer: document.getElementById("proofDrawer"),
    artToggleWrap: document.getElementById("artToggleWrap"),
    showArt: document.getElementById("showArt"),
    zeroToggleWrap: document.getElementById("zeroToggleWrap"),
    zeroAtMargin: document.getElementById("zeroAtMargin"),
    shiftToggleWrap: document.getElementById("shiftToggleWrap"),
    oneDecimalShift: document.getElementById("oneDecimalShift"),
    btnToggleProof: document.getElementById("btnToggleProof"),
    btnPrintStrip: document.getElementById("btnPrintStrip"),
    btnExportBlack: document.getElementById("btnExportBlack"),
    btnExportWhite: document.getElementById("btnExportWhite"),
    btnTheme: document.getElementById("btnTheme"),
    printSheet: document.getElementById("printSheet"),
    stageControls: document.querySelector(".stage-controls"),
    guide3dWrap: document.getElementById("guide3dWrap"),
    guide3dGl: document.getElementById("guide3dGl"),
    g3dStep: document.getElementById("g3dStep"),
    g3dTitle: document.getElementById("g3dTitle"),
    g3dDesc: document.getElementById("g3dDesc"),
    g3dBadge: document.getElementById("g3dBadge"),
    g3dPlayBtn: document.getElementById("g3dPlayBtn"),
    g3dMuteBtn: document.getElementById("g3dMuteBtn"),
    g3dAudio: document.getElementById("g3dAudio"),
    g3dScrub: document.getElementById("g3dScrub"),
    g3dClock: document.getElementById("g3dClock"),
    g3dChapters: document.getElementById("g3dChapters"),
    screen1Wrap: document.getElementById("screen1Wrap"),
    s1ScreenInfo: document.getElementById("s1ScreenInfo"),
    s1StatusPill: document.getElementById("s1StatusPill"),
    s1ModeRuler: document.getElementById("s1ModeRuler"),
    s1ModeCard: document.getElementById("s1ModeCard"),
    s1DiagChips: document.getElementById("s1DiagChips"),
    s1DiagCustom: document.getElementById("s1DiagCustom"),
    s1CalRulerBox: document.getElementById("s1CalRulerBox"),
    s1Slider: document.getElementById("s1Slider"),
    s1PxReadout: document.getElementById("s1PxReadout"),
    s1ConfirmBtn: document.getElementById("s1ConfirmBtn"),
    s1StripSummary: document.getElementById("s1StripSummary"),
    s1MarginGauges: document.getElementById("s1MarginGauges"),
    s1GridStripBox: document.getElementById("s1GridStripBox"),
    s1FullscreenBtn: document.getElementById("s1FullscreenBtn"),
    lighttableOverlay: document.getElementById("lighttableOverlay"),
    ltMeta: document.getElementById("ltMeta"),
    ltLockBtn: document.getElementById("ltLockBtn"),
    ltExitBtn: document.getElementById("ltExitBtn"),
    ltMarginGauges: document.getElementById("ltMarginGauges"),
    ltStripLabel: document.getElementById("ltStripLabel"),
    ltGridStrip: document.getElementById("ltGridStrip"),
    ltCheckBar: document.getElementById("ltCheckBar")
  };

  let g3dController = null;
  let g3dResSignature = null;

  function fmtClock(sec) {
    const s = Math.floor(sec);
    return "00:" + String(s).padStart(2, "0");
  }

  function ensure3DGuide(res) {
    if (!window.SketchExplainer3D) return;
    const sig = [
      res.inputs.sheetWidthCm,
      res.inputs.sheetHeightCm,
      res.inputs.cols,
      res.inputs.rows,
      res.squareCm,
      res.marginLeftCm,
      res.marginTopCm
    ].join("|");

    if (g3dController && g3dResSignature === sig) {
      g3dController.resize();
      return;
    }

    const prevTime = g3dController ? g3dController.getTime() : 0;
    const wasPlaying = g3dController ? g3dController.isPlaying() : true;
    if (g3dController) g3dController.dispose();

    g3dResSignature = sig;
    g3dController = window.SketchExplainer3D.create(el.guide3dGl, res, {
      onUpdateHud: function (info) {
        el.g3dStep.textContent = info.chapter.step;
        el.g3dTitle.textContent = info.chapter.title;
        el.g3dDesc.textContent = info.chapter.desc;
        el.g3dBadge.textContent = info.badge;
        el.g3dScrub.value = info.time.toFixed(2);
        el.g3dClock.textContent = fmtClock(info.time) + " / " + fmtClock(info.duration);
        el.g3dChapters.querySelectorAll(".chap-btn").forEach(function (b) {
          b.dataset.active = Number(b.dataset.chap) === info.chapter.id ? "true" : "false";
        });
      },
      onPlayStateChange: function (isPlaying) {
        el.g3dPlayBtn.textContent = isPlaying ? "Pause" : "Play";
        if (el.g3dAudio) {
          if (isPlaying) {
            try {
              if (Math.abs(el.g3dAudio.currentTime - g3dController.getTime()) > 0.25) {
                el.g3dAudio.currentTime = g3dController.getTime();
              }
              const pr = el.g3dAudio.play();
              if (pr && pr.catch) pr.catch(function () {});
            } catch (_) {}
          } else {
            el.g3dAudio.pause();
          }
        }
      }
    });

    g3dController.resize();
    g3dController.seek(prevTime);
    if (wasPlaying) g3dController.play();
  }

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function applyAutoOrientation() {
    if (!state.autoOrient) return;
    const isLand = state.refWidthPx >= state.refHeightPx;
    const longS = Math.max(state.sheetWidthCm, state.sheetHeightCm);
    const shortS = Math.min(state.sheetWidthCm, state.sheetHeightCm);
    state.sheetWidthCm = isLand ? longS : shortS;
    state.sheetHeightCm = isLand ? shortS : longS;

    const longG = Math.max(state.cols, state.rows);
    const shortG = Math.min(state.cols, state.rows);
    state.cols = isLand ? longG : shortG;
    state.rows = isLand ? shortG : longG;

    syncInputs();
  }

  function syncInputs() {
    el.refW.value = state.refWidthPx;
    el.refH.value = state.refHeightPx;
    el.sheetW.value = state.sheetWidthCm;
    el.sheetH.value = state.sheetHeightCm;
    el.cols.value = state.cols;
    el.rows.value = state.rows;
    el.minMargin.value = state.minMarginCm;
    el.rulerSelect.value = String(state.rulerLengthCm);
    el.autoOrient.checked = state.autoOrient;
    el.oneDecimalShift.checked = state.useOneDecimalShift;

    el.presetChips.querySelectorAll(".seg-btn").forEach(function (btn) {
      btn.dataset.active = btn.dataset.preset === state.preset ? "true" : "false";
    });
  }

  function renderMetrics(res) {
    const lr =
      res.marginLeftCm === res.marginRightCm
        ? `${GM.fmtCm(res.marginLeftCm)}`
        : `${GM.fmtCm(res.marginLeftCm)}/${GM.fmtCm(res.marginRightCm)}`;
    const tb =
      res.marginTopCm === res.marginBottomCm
        ? `${GM.fmtCm(res.marginTopCm)}`
        : `${GM.fmtCm(res.marginTopCm)}/${GM.fmtCm(res.marginBottomCm)}`;

    el.metricsInline.innerHTML = `
      <div class="metric">
        <span class="metric-k">Square</span>
        <span class="metric-v accent mono">${GM.fmtCm(res.squareCm)} cm</span>
      </div>
      <div class="metric">
        <span class="metric-k">Grid</span>
        <span class="metric-v mono">${GM.fmtCm(res.gridWidthCm)} × ${GM.fmtCm(res.gridHeightCm)} cm</span>
      </div>
      <div class="metric">
        <span class="metric-k">Margins (L/R · T/B)</span>
        <span class="metric-v mono">${lr} · ${tb} cm</span>
      </div>
      <div class="metric">
        <span class="metric-k">Diagonal</span>
        <span class="metric-v mono">${GM.fmtCm(res.diagonalCm)} cm</span>
      </div>
    `;
  }

  function renderSquarePills(res) {
    // Show 4 clean nearby square options
    const autoSq = GM.floorToStep(res.sMaxCm, 0.1);
    const list = [
      GM.roundClean(autoSq + 0.1, 2),
      autoSq,
      GM.roundClean(autoSq - 0.1, 2),
      GM.roundClean(Math.floor(autoSq), 2)
    ];
    const unique = [];
    list.forEach(function (s) {
      if (s > 0 && unique.indexOf(s) === -1) {
        const gw = s * res.inputs.cols;
        const gh = s * res.inputs.rows;
        if (gw < res.inputs.sheetWidthCm - 0.2 && gh < res.inputs.sheetHeightCm - 0.2) {
          unique.push(s);
        }
      }
    });

    el.sqPills.innerHTML = unique
      .slice(0, 4)
      .map(function (s) {
        const active = Math.abs(s - res.squareCm) < 1e-6;
        const mx = GM.roundClean((res.inputs.sheetWidthCm - s * res.inputs.cols) / 2, 2);
        return `
          <button type="button" class="sq-pill mono" data-sq="${s}" data-active="${active ? "true" : "false"}">
            ${GM.fmtCm(s)}
            <small>m ${GM.fmtCm(mx)}</small>
          </button>
        `;
      })
      .join("");

    el.sqPills.querySelectorAll(".sq-pill").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const val = Number(btn.dataset.sq);
        state.manualSquareCm = Math.abs(val - autoSq) < 1e-6 ? null : val;
        update();
      });
    });
  }

  function renderMarkingBar(res) {
    if (state.activeTab !== "ruler") {
      el.markingBar.style.display = "none";
      return;
    }
    const em = res.easyMarking;
    const ticks = em.singlePassMarks
      .map(function (m) {
        return `<span class="tick-chip mono">${GM.fmtCm(m)} cm</span>`;
      })
      .join("");

    el.markingBar.style.display = "grid";
    el.markingBar.innerHTML = `
      <div>
        <div class="marking-title">Easy ${em.rulerLengthCm} cm Scale Method — Repeat Just ${em.chunkSquares} Marks (${GM.fmtCm(em.chunkLengthCm)} cm chunk)</div>
        <div class="marking-sub">
          Set <strong>0 cm</strong> on the outer border (${GM.fmtCm(res.marginLeftCm)} cm L, ${GM.fmtCm(res.marginTopCm)} cm T) and slide
          <strong>${em.horizontalPasses.length}× across</strong>, <strong>${em.verticalPasses.length}× down</strong>—or cut a ${GM.fmtCm(em.chunkLengthCm)} cm paper strip once and copy it to both ends.
        </div>
        <div class="chunk-ticks">${ticks}</div>
      </div>
      <button type="button" id="btnPrintInline" class="btn-primary" style="white-space: nowrap; width: auto; padding: 9px 14px;">Print 1:1 A4 Strip</button>
    `;

    const pBtn = document.getElementById("btnPrintInline");
    if (pBtn) pBtn.addEventListener("click", function () { window.print(); });
  }

  function renderProof(res) {
    el.proofDrawer.className = state.proofOpen ? "proof-drawer open" : "proof-drawer";
    el.btnToggleProof.textContent = state.proofOpen ? "Hide Proof" : "Math Proof";
    if (!state.proofOpen) return;

    el.proofDrawer.innerHTML = `
      <div class="proof-col">
        <h4>1. Ratio</h4>
        <div class="mono">Ref ${res.refCrop.refAspect}</div>
        <div class="mono">Grid ${res.refCrop.gridAspect}</div>
        <div class="mono">${res.refCrop.cellPxW} px / cell</div>
      </div>
      <div class="proof-col">
        <h4>2. Usable Area</h4>
        <div class="mono">W ${GM.fmtCm(res.usableWidthCm)} cm</div>
        <div class="mono">H ${GM.fmtCm(res.usableHeightCm)} cm</div>
        <div class="mono">Limit: ${res.bottleneck}</div>
      </div>
      <div class="proof-col">
        <h4>3. Floor Size</h4>
        <div class="mono">s_max ${res.sMaxCm} cm</div>
        <div class="mono">s = ${GM.fmtCm(res.squareCm)} cm</div>
        <div class="mono">Area ${res.sheetCoveragePct}%</div>
      </div>
      <div class="proof-col">
        <h4>4. Exact Sum</h4>
        <div class="mono">X: ${GM.fmtCm(res.marginLeftCm)}+${GM.fmtCm(res.gridWidthCm)}+${GM.fmtCm(res.marginRightCm)}</div>
        <div class="mono">Y: ${GM.fmtCm(res.marginTopCm)}+${GM.fmtCm(res.gridHeightCm)}+${GM.fmtCm(res.marginBottomCm)}</div>
        <div class="mono">Diag ${GM.fmtCm(res.diagonalCm)} cm</div>
      </div>
    `;
  }

  function renderScreen1to1(res) {
    if (!S1 || !el.screen1Wrap) return;
    const info = S1.getScreenInfo();
    const px = state.screenPxPerCm;
    const estWidthCm = (info.sw / px).toFixed(1);
    const estHeightCm = (info.sh / px).toFixed(1);
    el.s1ScreenInfo.textContent = `Detected ${info.physW}×${info.physH} px (CSS ${info.sw}×${info.sh} · ${info.dpr.toFixed(2)}× scale) · ~${estWidthCm} × ${estHeightCm} cm display — keep browser zoom at 100%`;

    el.s1StatusPill.className = state.screenCalibrated ? "s1-pill ok" : "s1-pill warn";
    el.s1StatusPill.textContent = state.screenCalibrated ? "Calibrated & Saved ✓" : "Verify 10.0 cm below";
    el.s1ModeRuler.dataset.active = state.screenCalMode === "ruler" ? "true" : "false";
    el.s1ModeCard.dataset.active = state.screenCalMode === "card" ? "true" : "false";

    el.s1DiagChips.innerHTML = S1.COMMON_DIAGONALS.map(function (d) {
      const act = String(state.screenDiagInches) === String(d.inches);
      return `<button type="button" class="s1-chip mono" data-diag="${d.inches}" data-active="${act ? "true" : "false"}">${d.label}</button>`;
    }).join("");

    el.s1DiagChips.querySelectorAll(".s1-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const inches = Number(btn.dataset.diag);
        state.screenDiagInches = inches;
        el.s1DiagCustom.value = inches;
        state.screenPxPerCm = S1.estimatePxPerCmFromDiagonal(inches);
        state.screenCalibrated = false;
        S1.saveCalibration(state.screenPxPerCm, false, state.screenDiagInches);
        renderScreen1to1(GM.calculate(state));
      });
    });

    el.s1Slider.value = px.toFixed(2);
    el.s1PxReadout.textContent = `${px.toFixed(2)} px/cm`;
    el.s1CalRulerBox.innerHTML = S1.buildCalibrationRulerSvg(px, state.screenCalMode);

    const availPx = el.s1GridStripBox.clientWidth || Math.min(window.innerWidth - 360, 900);
    const strip = S1.buildGridStripSvg(res, px, availPx);
    el.s1StripSummary.innerHTML = `Fits <strong>${strip.fitSquares} exact squares (${GM.fmtCm(strip.stripCm)} cm)</strong> on this panel — repeat <strong>${strip.repeatsX}× across</strong>, <strong>${strip.repeatsY}× down</strong>. Use Fullscreen Light-Table for maximum width.`;
    el.s1MarginGauges.innerHTML = S1.buildMarginGaugesSvg(res, px);
    el.s1GridStripBox.innerHTML = strip.svg;

    // Also keep Fullscreen Light-Table synced when open
    if (state.lighttableOpen) {
      const fullAvail = Math.max(320, window.innerWidth - 64);
      const fullStrip = S1.buildGridStripSvg(res, px, fullAvail);
      el.ltMeta.textContent = `${px.toFixed(2)} px/cm · Square ${GM.fmtCm(res.squareCm)} cm · Margins L/R ${GM.fmtCm(res.marginLeftCm)} cm, T/B ${GM.fmtCm(res.marginTopCm)} cm`;
      el.ltMarginGauges.innerHTML = S1.buildMarginGaugesSvg(res, px);
      el.ltStripLabel.textContent = `1:1 Grid Marking Strip — ${fullStrip.fitSquares} Squares (${GM.fmtCm(fullStrip.stripCm)} cm) · Repeat ${fullStrip.repeatsX}× Across, ${fullStrip.repeatsY}× Down`;
      el.ltGridStrip.innerHTML = fullStrip.svg;
      el.ltCheckBar.innerHTML = S1.buildCalibrationRulerSvg(px, "ruler");
    }
  }

  function renderStage(res) {
    const isRuler = state.activeTab === "ruler";
    const is3d = state.activeTab === "guide3d";
    const isScreen1 = state.activeTab === "screen1";

    el.svgStage.style.display = is3d || isScreen1 ? "none" : "block";
    el.guide3dWrap.className = is3d ? "guide3d-wrap open" : "guide3d-wrap";
    el.screen1Wrap.className = isScreen1 ? "screen1-wrap open" : "screen1-wrap";
    el.stageControls.style.display = is3d || isScreen1 ? "none" : "flex";

    if (is3d) {
      requestAnimationFrame(function () {
        ensure3DGuide(res);
      });
      return;
    }

    if (g3dController && g3dController.isPlaying()) {
      g3dController.pause();
    }
    if (el.g3dAudio && !el.g3dAudio.paused) {
      el.g3dAudio.pause();
    }

    if (isScreen1) {
      requestAnimationFrame(function () {
        renderScreen1to1(res);
      });
      return;
    }

    el.artToggleWrap.style.display = isRuler ? "none" : "inline-flex";
    el.zeroToggleWrap.style.display = isRuler ? "inline-flex" : "none";
    el.shiftToggleWrap.style.display = isRuler ? "inline-flex" : "none";

    const opts = {
      showArt: state.showArt,
      artUrl: state.artUrl,
      zeroAtMargin: state.zeroAtMargin
    };

    if (state.activeTab === "full") {
      el.svgStage.innerHTML = GB.renderFullView(res, opts);
    } else if (state.activeTab === "corner") {
      el.svgStage.innerHTML = GB.renderCornerView(res, opts);
    } else {
      el.svgStage.innerHTML = GB.renderRulerView(res, opts);
    }
  }

  function exportGriddedImage(lineColor) {
    if (!state.artImage) return;
    const res = GM.calculate(state);
    if (!res.valid) return;

    const crop = res.refCrop;
    const w = Math.round(crop.cropW);
    const h = Math.round(crop.cropH);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    ctx.drawImage(state.artImage, crop.cropX, crop.cropY, crop.cropW, crop.cropH, 0, 0, w, h);

    const lineW = Math.max(2, Math.round(Math.max(w, h) / 1400));
    ctx.strokeStyle = lineColor === "white" ? "rgba(255,255,255,0.84)" : "rgba(0,0,0,0.84)";
    ctx.lineWidth = lineW;

    for (let i = 1; i < res.inputs.cols; i++) {
      const x = Math.round((w * i) / res.inputs.cols) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let j = 1; j < res.inputs.rows; j++) {
      const y = Math.round((h * j) / res.inputs.rows) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const link = document.createElement("a");
    const baseName = state.refFileName.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "_");
    link.download = `${baseName}_${lineColor}_grid_${res.inputs.cols}x${res.inputs.rows}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function loadImageFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const dataUrl = ev.target.result;
      const img = new Image();
      img.onload = function () {
        state.artUrl = dataUrl;
        state.artImage = img;
        state.refWidthPx = img.naturalWidth;
        state.refHeightPx = img.naturalHeight;
        state.refFileName = file.name;
        state.manualSquareCm = null;

        el.thumbBox.innerHTML = `<img src="${dataUrl}" alt="Reference preview" />`;
        el.cropPreviewImg.src = dataUrl;
        el.fileTitle.textContent = file.name;
        el.fileMeta.textContent = `${img.naturalWidth} × ${img.naturalHeight} px`;
        el.btnExportBlack.disabled = false;
        el.btnExportWhite.disabled = false;

        applyAutoOrientation();
        update();
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  function formatCropAmount(value) {
    return Number(value).toLocaleString(undefined, { maximumFractionDigits: 1 });
  }

  function setCropMaskRect(element, left, top, width, height) {
    element.style.left = `${left}%`;
    element.style.top = `${top}%`;
    element.style.width = `${width}%`;
    element.style.height = `${height}%`;
  }

  function renderCropPreview(crop) {
    const imageWidth = state.artImage.naturalWidth;
    const imageHeight = state.artImage.naturalHeight;
    const scale = Math.min(el.cropPreview.clientWidth / imageWidth, 160 / imageHeight);
    const previewWidth = imageWidth * scale;
    const previewHeight = imageHeight * scale;
    el.cropPreviewCanvas.style.width = `${previewWidth}px`;
    el.cropPreviewCanvas.style.height = `${previewHeight}px`;

    const left = (crop.cropX / crop.refWidthPx) * 100;
    const top = (crop.cropY / crop.refHeightPx) * 100;
    const width = (crop.cropW / crop.refWidthPx) * 100;
    const height = (crop.cropH / crop.refHeightPx) * 100;

    setCropMaskRect(el.cropCutTop, 0, 0, 100, top);
    setCropMaskRect(el.cropCutBottom, 0, top + height, 100, Math.max(0, 100 - top - height));
    setCropMaskRect(el.cropCutLeft, 0, top, left, height);
    setCropMaskRect(el.cropCutRight, left + width, top, Math.max(0, 100 - left - width), height);
    setCropMaskRect(el.cropKeepArea, left, top, width, height);
  }

  function renderCropWarning(res) {
    const hasImage = Boolean(state.artImage);
    const shouldWarn = hasImage && res.refCrop && !res.refCrop.isExactMatch;

    if (!shouldWarn) {
      el.cropAlert.style.display = "none";
      el.railCropWarn.style.display = "none";
      el.cropPreview.style.display = "none";
      return;
    }

    const crop = res.refCrop;
    const sides = crop.croppedAxis === "width" ? "left and right" : "top and bottom";
    const perSideCm = formatCropAmount(crop.cutPerSideCm);
    const perSidePx = formatCropAmount(crop.cutPerSidePx);
    const totalPx = formatCropAmount(crop.cutTotalPx);
    const summary = `${crop.croppedPixelsPct}% of image area will be removed · ${perSidePx} px from each ${sides} edge`;

    el.cropAlert.className = "crop-alert is-warning";
    el.cropAlert.textContent = `Image crop warning: ${crop.croppedPixelsPct}% of the image area will be removed. The grid trims ${totalPx} px total from the ${sides} edges (${perSidePx} px per edge, about ${perSideCm} cm per edge on the grid).`;
    el.cropAlert.style.display = "block";
    el.railCropWarn.className = "rail-crop-warn is-warning";
    el.railCropWarn.textContent = `Crop warning: ${summary}`;
    el.railCropWarn.style.display = "block";
    el.cropPreview.style.display = "block";
    renderCropPreview(crop);
  }

  function update() {
    const g = gcd(state.refWidthPx, state.refHeightPx);
    const rw = Math.round(state.refWidthPx / g);
    const rh = Math.round(state.refHeightPx / g);
    el.ratioTag.textContent = rw <= 30 && rh <= 30 ? `${rw}:${rh}` : (state.refWidthPx / state.refHeightPx).toFixed(2);
    el.orientTag.textContent = state.sheetWidthCm >= state.sheetHeightCm ? "Landscape" : "Portrait";
    el.fileMeta.textContent = `${state.refWidthPx} × ${state.refHeightPx} px`;

    const res = GM.calculate(state);
    if (!res.valid) {
      el.cropAlert.className = "crop-alert is-error";
      el.cropAlert.textContent = res.errors[0];
      el.cropAlert.style.display = "block";
      el.railCropWarn.style.display = "none";
      el.cropPreview.style.display = "none";
      el.svgStage.innerHTML = "";
      return;
    }

    renderCropWarning(res);

    renderMetrics(res);
    renderSquarePills(res);
    renderStage(res);
    renderMarkingBar(res);
    renderProof(res);
    el.printSheet.innerHTML = GB.renderPrintableStripHtml(res);
  }

  // Events
  el.dropzone.addEventListener("click", function () { el.fileInput.click(); });
  el.fileInput.addEventListener("change", function (e) {
    if (e.target.files && e.target.files[0]) loadImageFile(e.target.files[0]);
  });
  el.dropzone.addEventListener("dragover", function (e) {
    e.preventDefault();
    el.dropzone.classList.add("dragover");
  });
  el.dropzone.addEventListener("dragleave", function () {
    el.dropzone.classList.remove("dragover");
  });
  el.dropzone.addEventListener("drop", function (e) {
    e.preventDefault();
    el.dropzone.classList.remove("dragover");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) loadImageFile(e.dataTransfer.files[0]);
  });

  el.presetChips.querySelectorAll(".seg-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const key = btn.dataset.preset;
      state.preset = key;
      state.manualSquareCm = null;
      const pr = GM.SHEET_PRESETS[key];
      if (pr) {
        const isLand = state.autoOrient
          ? state.refWidthPx >= state.refHeightPx
          : state.sheetWidthCm >= state.sheetHeightCm;
        state.sheetWidthCm = isLand ? pr.longCm : pr.shortCm;
        state.sheetHeightCm = isLand ? pr.shortCm : pr.longCm;
        syncInputs();
      }
      update();
    });
  });

  [el.refW, el.refH].forEach(function (inp) {
    inp.addEventListener("input", function () {
      state.refWidthPx = Number(el.refW.value) || state.refWidthPx;
      state.refHeightPx = Number(el.refH.value) || state.refHeightPx;
      state.manualSquareCm = null;
      applyAutoOrientation();
      update();
    });
  });

  [el.sheetW, el.sheetH].forEach(function (inp) {
    inp.addEventListener("input", function () {
      state.preset = "Custom";
      state.sheetWidthCm = Number(el.sheetW.value) || state.sheetWidthCm;
      state.sheetHeightCm = Number(el.sheetH.value) || state.sheetHeightCm;
      state.manualSquareCm = null;
      syncInputs();
      update();
    });
  });

  [el.cols, el.rows, el.minMargin, el.rulerSelect].forEach(function (inp) {
    inp.addEventListener("input", function () {
      state.cols = Math.max(1, Math.round(Number(el.cols.value) || state.cols));
      state.rows = Math.max(1, Math.round(Number(el.rows.value) || state.rows));
      state.minMarginCm = Math.max(0, Number(el.minMargin.value) || 0);
      state.rulerLengthCm = Number(el.rulerSelect.value) || 30;
      state.manualSquareCm = null;
      update();
    });
  });

  el.autoOrient.addEventListener("change", function () {
    state.autoOrient = el.autoOrient.checked;
    applyAutoOrientation();
    update();
  });

  el.oneDecimalShift.addEventListener("change", function () {
    state.useOneDecimalShift = el.oneDecimalShift.checked;
    update();
  });

  el.stageTabs.querySelectorAll(".tab").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.activeTab = btn.dataset.tab;
      el.stageTabs.querySelectorAll(".tab").forEach(function (b) {
        b.dataset.active = b.dataset.tab === state.activeTab ? "true" : "false";
      });
      update();
    });
  });

  el.showArt.addEventListener("change", function () {
    state.showArt = el.showArt.checked;
    update();
  });

  el.zeroAtMargin.addEventListener("change", function () {
    state.zeroAtMargin = el.zeroAtMargin.checked;
    update();
  });

  el.btnToggleProof.addEventListener("click", function () {
    state.proofOpen = !state.proofOpen;
    update();
  });

  el.btnPrintStrip.addEventListener("click", function () { window.print(); });
  el.btnExportBlack.addEventListener("click", function () { exportGriddedImage("black"); });
  el.btnExportWhite.addEventListener("click", function () { exportGriddedImage("white"); });

  el.btnTheme.addEventListener("click", function () {
    document.body.classList.toggle("dark");
    update();
  });

  // 3D Guide Transport Controls
  el.g3dPlayBtn.addEventListener("click", function () {
    if (!g3dController) return;
    if (g3dController.isPlaying()) g3dController.pause();
    else g3dController.play();
  });

  if (el.g3dMuteBtn && el.g3dAudio) {
    el.g3dMuteBtn.addEventListener("click", function () {
      el.g3dAudio.muted = !el.g3dAudio.muted;
      el.g3dMuteBtn.textContent = el.g3dAudio.muted ? "Muted" : "Sound On";
    });
  }

  el.g3dScrub.addEventListener("input", function () {
    if (!g3dController) return;
    const t = Number(el.g3dScrub.value);
    g3dController.pause();
    g3dController.seek(t);
    if (el.g3dAudio) {
      try { el.g3dAudio.currentTime = t; } catch (_) {}
    }
  });

  el.g3dChapters.querySelectorAll(".chap-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!g3dController) return;
      const t = Number(btn.dataset.t);
      g3dController.seek(t);
      if (el.g3dAudio) {
        try { el.g3dAudio.currentTime = t; } catch (_) {}
      }
      if (!g3dController.isPlaying()) g3dController.play();
    });
  });

  window.addEventListener("resize", function () {
    if (g3dController && state.activeTab === "guide3d") {
      g3dController.resize();
    }
    if (state.activeTab === "screen1" || state.lighttableOpen) {
      const res = GM.calculate(state);
      if (res.valid) renderScreen1to1(res);
    }
    if (state.artImage && el.cropPreview.style.display !== "none") {
      const res = GM.calculate(state);
      if (res.valid) renderCropPreview(res.refCrop);
    }
  });

  // 1:1 Screen Calibration & Light-Table Controls
  if (S1 && el.screen1Wrap) {
    el.s1ModeRuler.addEventListener("click", function () {
      state.screenCalMode = "ruler";
      const res = GM.calculate(state);
      if (res.valid) renderScreen1to1(res);
    });
    el.s1ModeCard.addEventListener("click", function () {
      state.screenCalMode = "card";
      const res = GM.calculate(state);
      if (res.valid) renderScreen1to1(res);
    });
    el.s1Slider.addEventListener("input", function () {
      state.screenPxPerCm = Number(el.s1Slider.value);
      state.screenCalibrated = false;
      S1.saveCalibration(state.screenPxPerCm, false, state.screenDiagInches);
      const res = GM.calculate(state);
      if (res.valid) renderScreen1to1(res);
    });
    document.querySelectorAll(".s1-step-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const delta = Number(btn.dataset.delta);
        state.screenPxPerCm = Math.max(22, Math.min(95, Math.round((state.screenPxPerCm + delta) * 100) / 100));
        state.screenCalibrated = false;
        S1.saveCalibration(state.screenPxPerCm, false, state.screenDiagInches);
        const res = GM.calculate(state);
        if (res.valid) renderScreen1to1(res);
      });
    });
    el.s1DiagCustom.addEventListener("change", function () {
      const inches = Number(el.s1DiagCustom.value);
      if (inches >= 5 && inches <= 60) {
        state.screenDiagInches = inches;
        state.screenPxPerCm = S1.estimatePxPerCmFromDiagonal(inches);
        state.screenCalibrated = false;
        S1.saveCalibration(state.screenPxPerCm, false, inches);
        const res = GM.calculate(state);
        if (res.valid) renderScreen1to1(res);
      }
    });
    el.s1ConfirmBtn.addEventListener("click", function () {
      state.screenCalibrated = true;
      S1.saveCalibration(state.screenPxPerCm, true, state.screenDiagInches);
      const res = GM.calculate(state);
      if (res.valid) renderScreen1to1(res);
    });

    function openLightTable() {
      state.lighttableOpen = true;
      state.lighttableLocked = false;
      el.ltLockBtn.dataset.active = "false";
      el.ltLockBtn.textContent = "Lock Touch/Scroll";
      el.lighttableOverlay.className = "lighttable-overlay open";
      if (el.lighttableOverlay.requestFullscreen) {
        el.lighttableOverlay.requestFullscreen().catch(function () {});
      }
      const res = GM.calculate(state);
      if (res.valid) renderScreen1to1(res);
    }

    function closeLightTable() {
      state.lighttableOpen = false;
      state.lighttableLocked = false;
      el.lighttableOverlay.className = "lighttable-overlay";
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    }

    el.s1FullscreenBtn.addEventListener("click", openLightTable);
    el.ltExitBtn.addEventListener("click", closeLightTable);
    el.ltLockBtn.addEventListener("click", function () {
      state.lighttableLocked = !state.lighttableLocked;
      el.ltLockBtn.dataset.active = state.lighttableLocked ? "true" : "false";
      el.ltLockBtn.textContent = state.lighttableLocked ? "Locked (Tap to Unlock)" : "Lock Touch/Scroll";
      el.lighttableOverlay.className = state.lighttableLocked
        ? "lighttable-overlay open locked"
        : "lighttable-overlay open";
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.lighttableOpen) closeLightTable();
    });
    document.addEventListener("fullscreenchange", function () {
      if (state.lighttableOpen) {
        const res = GM.calculate(state);
        if (res.valid) renderScreen1to1(res);
      }
    });
  }

  syncInputs();
  update();
})();
