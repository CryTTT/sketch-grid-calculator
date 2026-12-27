# Sketch Grid Calculator

Minimal, zero-dependency centimeter grid and margin calculator for proportional drawing on physical paper (A0–A4 or custom dimensions).

## Features
- **Exact Centimeter Math (`math.js`)** — Deterministic, zero-drift grid sizing from reference pixel dimensions, sheet size, grid count (default `15 × 10`), and minimum margin gap.
- **Architectural Blueprint Review (`blueprint.js`)** — Live to-scale SVG views:
  - **Blueprint** — Full sheet, hatched margin gaps, grid overlay, and optional uploaded artwork preview.
  - **Corner** — Magnified top-left corner margin gap and first square detail.
  - **Marking** — Cumulative ruler marks (`Zero at Grid Border` or `From Paper Edge`), midline, and outer-frame diagonal squareness check.
- **Easy Marking Tools** — Auto-computed repeatable ruler chunks for your scale length (`30 / 50 / 60 / 100 cm`) plus a **1-click 1:1 true-scale A4 printable paper ruler strip** with a `10.0 cm` printer verification bar.
- **Gridded Reference Export** — Download your uploaded reference image with black or white grid lines directly in the browser (100% local, nothing uploaded).

## Usage
Open `index.html` directly in any modern browser—no build step, server, or internet connection required.
