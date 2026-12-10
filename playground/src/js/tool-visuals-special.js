export function drawSpecialSimulationVisual(ctx, w, h, type, p) {
  if (type === "bayes") return drawBayes(ctx, w, h, p);
  if (type === "birthday") return drawBirthday(ctx, w, h, p);
  if (type === "monty") return drawMonty(ctx, w, h, p);
  if (type === "airplane-seat") return drawAirplaneSeat(ctx, w, h, p);
  if (type === "german-tank") return drawGermanTank(ctx, w, h, p);
  return false;
}

function drawCartoonLetter(ctx, letter, cx, cy, size, p) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(letter === "R" ? -0.05 : 0.04);
  ctx.font = `900 ${size}px "Comic Sans MS", "Marker Felt", Impact, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = letter === "R" ? 2.5 : 2;
  ctx.strokeStyle = p.ink;
  ctx.strokeText(letter, 0, 0);
  ctx.fillStyle = letter === "R" ? "#e63946" : p.surface;
  ctx.fillText(letter, 0, 0);
  ctx.restore();
}

function drawBayes(ctx, w, h, p) {
  const cardW = 28, cardH = h - 50, gap = 24;
  const startX = (w - (cardW * 3 + gap * 2)) / 2;
  const cardY = 18;
  [["R", "R"], ["R", "W"], ["W", "W"]].forEach((card, i) => {
    const x = startX + i * (cardW + gap);
    ctx.fillStyle = p.surface;
    ctx.fillRect(x, cardY, cardW, cardH);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, cardY, cardW, cardH);
    const letterSize = Math.min(cardW * 0.7, cardH * 0.32);
    drawCartoonLetter(ctx, card[0], x + cardW / 2, cardY + cardH * 0.3, letterSize, p);
    ctx.save();
    ctx.translate(x + cardW / 2, cardY + cardH * 0.72);
    ctx.rotate(Math.PI);
    drawCartoonLetter(ctx, card[1], 0, 0, letterSize, p);
    ctx.restore();
  });
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  return true;
}

function drawBirthday(ctx, w, h, p) {
  const cols = 14, rows = 5;
  const cellSize = Math.min(18, Math.floor((w - 32) / cols));
  const gridW = cellSize * cols, gridH = cellSize * rows;
  const gridX = (w - gridW) / 2;
  const baseline = h - 22;
  const gridY = baseline - gridH;
  const emptyTopRows = 2;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (r < emptyTopRows) continue;
      const shade = 0.18 + ((r * 5 + c * 3) % 4) * 0.06;
      ctx.fillStyle = `rgba(199,102,74,${shade})`;
      ctx.fillRect(gridX + c * cellSize + 1, gridY + r * cellSize + 1, cellSize - 2, cellSize - 2);
    }
  }
  const cakeTopY = gridY + emptyTopRows * cellSize;
  [2, 5, 8, 11].forEach((c) => {
    const cx = gridX + c * cellSize + cellSize / 2;
    const baseSize = cellSize - 4;
    ctx.fillStyle = p.ink;
    ctx.fillRect(cx - baseSize / 2, cakeTopY - baseSize - 2, baseSize, baseSize);
    ctx.fillStyle = "#e63946";
    ctx.fillRect(cx - baseSize / 2, cakeTopY - baseSize * 2 - 4, baseSize, baseSize);
  });
  return true;
}

function drawMonty(ctx, w, h, p) {
  const doorW = 28, doorH = h - 50, gap = 24;
  const totalW = doorW * 3 + gap * 2;
  const startX = (w - totalW) / 2;
  const doorTop = 18;
  for (let i = 0; i < 3; i += 1) {
    const x = startX + i * (doorW + gap);
    ctx.fillStyle = i === 0 ? "rgba(184,137,46,0.32)" : "rgba(0,140,140,0.10)";
    ctx.strokeStyle = i === 0 ? p.gold : "rgba(0,140,140,0.45)";
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, doorTop, doorW, doorH);
    ctx.strokeRect(x, doorTop, doorW, doorH);
  }
  ctx.strokeStyle = p.coral;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(startX - 8, doorTop + doorH + 6);
  ctx.lineTo(startX + totalW + 8, doorTop + doorH + 6);
  ctx.stroke();
  return true;
}

function drawAirplaneSeat(ctx, w, h, p) {
  const cx = w / 2, cy = h / 2;
  const maxR = Math.min(w, h) / 2 - 10;
  ctx.strokeStyle = p.coral;
  ctx.lineWidth = 1;
  for (let i = 1; i <= 4; i += 1) {
    ctx.beginPath();
    ctx.arc(cx, cy, (maxR * i) / 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let k = 0; k < 12; k += 1) {
    const ang = (k * Math.PI) / 6;
    ctx.strokeStyle = k % 3 === 0 ? p.ink : "rgba(0,140,140,0.55)";
    ctx.lineWidth = k % 3 === 0 ? 1.5 : 0.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
    ctx.stroke();
  }
  drawPropeller(ctx, cx, cy, maxR * 0.82, p);
  return true;
}

function drawPropeller(ctx, cx, cy, bladeLen, p) {
  for (let b = 0; b < 3; b += 1) {
    const ang = (b * 2 * Math.PI) / 3 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(bladeLen, -2);
    ctx.lineTo(bladeLen, 2);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bladeLen, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.gold;
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawGermanTank(ctx, w, h, p) {
  const bars = [22, 36, 60, 56, 64, 30, 28];
  const barW = 18, barGap = 6;
  const totalW = bars.length * barW + (bars.length - 1) * barGap;
  const startX = (w - totalW) / 2;
  const baseY = h - 22;
  ctx.fillStyle = "#3a4fd6";
  bars.forEach((bh, i) => ctx.fillRect(startX + i * (barW + barGap), baseY - bh, barW, bh));
  const idx = 4;
  const anchorX = startX + idx * (barW + barGap) + barW / 2;
  const anchorY = (baseY - bars[idx] + baseY) / 2;
  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate(-0.55);
  ctx.fillStyle = "#e63946";
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(0, -7.5, 64, 15, 3);
    ctx.fill();
  } else {
    ctx.fillRect(0, -7.5, 64, 15);
  }
  ctx.restore();
  return true;
}
