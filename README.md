# Sketch Grid Calculator

Minimal, zero-dependency centimeter grid and margin calculator for proportional drawing on physical paper (A0–A4 or custom dimensions).

## Features
- **Exact Centimeter Math (`math.js`)** — Deterministic, zero-drift grid sizing from reference pixel dimensions, sheet size, grid count (default `15 × 10`), and minimum margin gap.
- **Architectural Blueprint Review (`blueprint.js`)** — Live to-scale SVG views:
  - **Blueprint** — Full sheet, hatched margin gaps, grid overlay, and optional uploaded artwork preview.
  - **Corner** — Magnified top-left corner margin gap and first square detail.
  - **Marking** — Cumulative ruler marks (`Zero at Grid Border` or `From Paper Edge`), midline, and outer-frame diagonal squareness check.
- **Easy Marking Tools** — Auto-computed repeatable ruler chunks for your scale length (`30 / 50 / 60 / 100 cm`) plus a **1-click 1:1 true-scale A4 printable paper ruler strip** with a `10.0 cm` printer verification bar.
- **1:1 Screen Mode (`screen1to1.js`)** — No printer needed: detects your display scaling, calibrates against a physical **`10.0 cm` ruler** (or standard `8.56 cm` card) with saved `localStorage` precision, and renders true physical 1:1 margin gauges and grid strips plus a **Fullscreen Light-Table** mode with touch/scroll lock.
- **Interactive 3D Motion Graphics Guide (`explainer3d.js`)** — Live Three.js 3D walkthrough inside the **3D Guide** tab showing step-by-step how to verify the A4 print, cut the strip & margin gauges, mark all four margins, slide the strip 3× across and 2× down, and verify the diagonal (plus downloadable 1080p `sketch-grid-explainer.mp4`).
- **Gridded Reference Export** — Download your uploaded reference image with black or white grid lines directly in the browser (100% local, nothing uploaded).

## Usage
Open `index.html` directly in any modern browser—no build step, server, or internet connection required.
