import { cssColor } from "./core.js";
import { canvasSetup, simpleTable } from "./sim-common.js";

export function drawHistory(canvas, lastCorrect, trials) {
  const { ctx, w, h } = canvasSetup(canvas, 260);
  const line = cssColor("--line", "#bac8d5");
  const accent = cssColor("--accent", "#008c8c");
  const coral = cssColor("--coral", "#c7664a");
  const muted = cssColor("--muted", "#5c6b77");
  const ink = cssColor("--ink", "#172027");
  const pad = { l: 52, r: 34, t: 24, b: 54 };
  const values = [lastCorrect, trials - lastCorrect];
  const labels = ["Correct", "Not"];
  const colors = [accent, coral];
  const ymax = Math.max(1, ...values);
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.moveTo(pad.l, pad.t);
  ctx.lineTo(pad.l, h - pad.b);
  ctx.lineTo(w - pad.r, h - pad.b);
  ctx.stroke();
  values.forEach((value, i) => {
    const cx = pad.l + (i + 0.5) * ((w - pad.l - pad.r) / 2);
    const barH = value / ymax * (h - pad.t - pad.b);
    const barW = Math.min(140, (w - pad.l - pad.r) * 0.28);
    ctx.fillStyle = colors[i];
    ctx.fillRect(cx - barW / 2, h - pad.b - barH, barW, barH);
    ctx.fillStyle = ink;
    ctx.font = "900 24px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(value), cx, h - pad.b - barH - 8);
    ctx.fillStyle = muted;
    ctx.font = "13px Segoe UI, sans-serif";
    ctx.fillText(labels[i], cx, h - 20);
  });
  ctx.textAlign = "left";
}

export function drawPlane(canvas, xCount, seats) {
  const { ctx, w, h } = canvasSetup(canvas, 520);
  const line = cssColor("--line", "#bac8d5");
  const surface = cssColor("--surface-strong", "#fbfcfd");
  const ink = cssColor("--ink", "#172027");
  const muted = cssColor("--muted", "#5c6b77");
  const coral = cssColor("--coral", "#c7664a");
  const accent = cssColor("--accent", "#008c8c");

  const fuselageFill = "rgba(0,140,140,0.10)";
  const wingFill = "rgba(0,140,140,0.16)";
  const tailFill = "rgba(0,140,140,0.20)";
  const bodyW = w * 0.40;
  const bodyX = (w - bodyW) / 2;
  const noseH = 90;
  const tailH = 70;
  const bodyY = 12;
  const bodyH = h - 24;
  const cx = bodyX + bodyW / 2;
  const rx = bodyW / 2;
  const cabinTop = bodyY + noseH;
  const cabinBottom = bodyY + bodyH - tailH;

  ctx.fillStyle = fuselageFill;
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bodyX, cabinTop);
  ctx.bezierCurveTo(bodyX, bodyY + noseH * 0.25, cx - rx * 0.55, bodyY, cx, bodyY);
  ctx.bezierCurveTo(cx + rx * 0.55, bodyY, bodyX + bodyW, bodyY + noseH * 0.25, bodyX + bodyW, cabinTop);
  ctx.lineTo(bodyX + bodyW, cabinBottom);
  ctx.bezierCurveTo(bodyX + bodyW, cabinBottom + tailH * 0.55, cx + rx * 0.32, bodyY + bodyH - 4, cx + rx * 0.18, bodyY + bodyH);
  ctx.lineTo(cx - rx * 0.18, bodyY + bodyH);
  ctx.bezierCurveTo(cx - rx * 0.32, bodyY + bodyH - 4, bodyX, cabinBottom + tailH * 0.55, bodyX, cabinBottom);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const wingY = bodyY + bodyH * 0.46;
  const wingSpan = w * 0.22;
  const wingChord = bodyH * 0.18;
  ctx.fillStyle = wingFill;
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.moveTo(bodyX + 2, wingY - wingChord * 0.15);
  ctx.lineTo(bodyX - wingSpan, wingY + wingChord * 0.55);
  ctx.lineTo(bodyX - wingSpan * 0.78, wingY + wingChord * 0.85);
  ctx.lineTo(bodyX + 2, wingY + wingChord);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bodyX + bodyW - 2, wingY - wingChord * 0.15);
  ctx.lineTo(bodyX + bodyW + wingSpan, wingY + wingChord * 0.55);
  ctx.lineTo(bodyX + bodyW + wingSpan * 0.78, wingY + wingChord * 0.85);
  ctx.lineTo(bodyX + bodyW - 2, wingY + wingChord);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(23,32,39,0.55)";
  const engineW = wingSpan * 0.12;
  const engineH = wingChord * 0.55;
  ctx.fillRect(bodyX - wingSpan * 0.55, wingY + wingChord * 0.35, engineW, engineH);
  ctx.fillRect(bodyX + bodyW + wingSpan * 0.55 - engineW, wingY + wingChord * 0.35, engineW, engineH);

  const stabY = bodyY + bodyH - tailH * 0.85;
  const stabSpan = w * 0.09;
  const stabChord = tailH * 0.42;
  ctx.fillStyle = tailFill;
  ctx.beginPath();
  ctx.moveTo(bodyX + bodyW * 0.18, stabY);
  ctx.lineTo(bodyX + bodyW * 0.18 - stabSpan, stabY + stabChord * 0.5);
  ctx.lineTo(bodyX + bodyW * 0.18 - stabSpan * 0.7, stabY + stabChord * 0.9);
  ctx.lineTo(bodyX + bodyW * 0.32, stabY + stabChord);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bodyX + bodyW * 0.82, stabY);
  ctx.lineTo(bodyX + bodyW * 0.82 + stabSpan, stabY + stabChord * 0.5);
  ctx.lineTo(bodyX + bodyW * 0.82 + stabSpan * 0.7, stabY + stabChord * 0.9);
  ctx.lineTo(bodyX + bodyW * 0.68, stabY + stabChord);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.45, bodyY + noseH * 0.55);
  ctx.quadraticCurveTo(cx, bodyY + noseH * 0.25, cx + rx * 0.45, bodyY + noseH * 0.55);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(0,140,140,0.45)";
  ctx.beginPath();
  ctx.moveTo(cx, bodyY + noseH * 0.32);
  ctx.lineTo(cx, bodyY + noseH * 0.58);
  ctx.stroke();

  const cols = 4;
  const rows = Math.ceil(xCount / cols);
  const innerPadX = 22;
  const innerPadY = 14;
  const innerX = bodyX + innerPadX;
  const innerY = cabinTop + innerPadY;
  const innerW = bodyW - innerPadX * 2;
  const innerH = (cabinBottom - cabinTop) - innerPadY * 2;
  const aisle = 22;
  const seatW = (innerW - aisle - 18) / cols;
  const rowH = innerH / rows;
  for (let i = 0; i < xCount; i += 1) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const x = innerX + col * (seatW + 6) + (col >= 2 ? aisle : 0);
    const y = innerY + row * rowH + 1;
    const passenger = seats[i];
    const correct = passenger === i + 1;
    ctx.fillStyle = passenger ? "rgba(255,255,255,0.92)" : surface;
    ctx.fillRect(x, y, seatW, Math.max(8, rowH - 3));
    ctx.strokeStyle = passenger ? (correct ? ink : coral) : line;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, seatW, Math.max(8, rowH - 3));
    ctx.fillStyle = passenger ? (correct ? ink : coral) : muted;
    ctx.font = `${Math.max(8, Math.min(12, rowH - 4))}px Segoe UI, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(String(passenger || i + 1), x + seatW / 2, y + Math.max(8, rowH - 3) * 0.68);
  }
  ctx.textAlign = "left";
}

export function renderSeatLog(table, log) {
  table.innerHTML = simpleTable(
    ["Passenger", "Assigned seat", "Sat in seat", "Status", "Reason"],
    log.map((row) => [row.passenger, row.assigned, row.seat, row.correct ? "correct" : "different", row.reason])
  );
}
