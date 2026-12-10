import { $$, cssColor } from "./core.js";
import { drawAnalysisVisual } from "./tool-visuals-analysis.js";
import { drawSimulationVisual } from "./tool-visuals-sim.js";

export function drawToolVisuals() {
  $$(".tool-card__viz").forEach((canvas) => {
    const ctx = canvas.getContext("2d");
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 118;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const palette = {
      ink: cssColor("--ink", "#172027"),
      muted: cssColor("--muted", "#5c6b77"),
      line: cssColor("--line", "#bac8d5"),
      accent: cssColor("--accent", "#008c8c"),
      plum: cssColor("--plum", "#5b5874"),
      coral: cssColor("--coral", "#c7664a"),
      gold: cssColor("--gold", "#b8892e"),
      surface: cssColor("--surface", "#ffffff"),
      surfaceStrong: cssColor("--surface-strong", "#fbfcfd")
    };
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = palette.surfaceStrong;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(18, h - 22);
    ctx.lineTo(w - 14, h - 22);
    ctx.stroke();
    const type = canvas.dataset.viz;
    if (!drawAnalysisVisual(ctx, w, h, type, palette)) {
      drawSimulationVisual(ctx, w, h, type, palette);
    }
  });
}
