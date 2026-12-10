import { $, clamp, cssColor, fmt } from "./core.js";
import { canvasSetup } from "./sim-common.js";

export function initMontyHall() {
  const canvas = $("#monty-canvas");
  if (!canvas) return;
  const status = $("#monty-status");
  const controls = $("#monty-controls");
  const grid = $("#monty-grid");
  const message = $("#monty-message");
  const stayBtn = $("#monty-stay");
  const switchBtn = $("#monty-switch");
  let stayWins = 0;
  let switchWins = 0;
  let trials = 0;
  let round = null;
  let runner = 0;

  function settings() {
    const doors = clamp(Math.round(Number($("#monty-doors").value) || 3), 3, 100);
    $("#monty-doors").value = doors;
    return { doors };
  }

  function makeRound() {
    const { doors } = settings();
    return {
      doors,
      prize: Math.floor(Math.random() * doors),
      pick: null,
      opened: [],
      switchDoor: null,
      finalPick: null,
      switched: false,
      won: null,
      phase: "pick",
      automatic: false
    };
  }

  function revealHost() {
    if (!round || round.pick === null) return;
    const all = Array.from({ length: round.doors }, (_, i) => i);
    if (round.pick === round.prize) {
      const choices = all.filter((i) => i !== round.pick);
      round.switchDoor = choices[Math.floor(Math.random() * choices.length)];
    } else {
      round.switchDoor = round.prize;
    }
    round.opened = all.filter((i) => i !== round.pick && i !== round.switchDoor);
    round.phase = "decide";
  }

  function recordRound() {
    if (!round) return;
    if (round.pick === round.prize) stayWins += 1;
    if (round.switchDoor === round.prize) switchWins += 1;
    trials += 1;
  }

  function newRound() {
    if (runner) {
      clearInterval(runner);
      runner = 0;
    }
    round = makeRound();
    render();
  }

  function chooseDoor(index) {
    if (!round || round.phase !== "pick") return;
    round.pick = index;
    revealHost();
    render();
  }

  function finishRound(choice) {
    if (!round || round.phase !== "decide") return;
    round.switched = choice === "switch";
    round.finalPick = round.switched ? round.switchDoor : round.pick;
    round.won = round.finalPick === round.prize;
    round.phase = "result";
    recordRound();
    render();
  }

  function autoTrial() {
    round = makeRound();
    round.pick = Math.floor(Math.random() * round.doors);
    round.automatic = true;
    revealHost();
    finishRound("switch");
  }

  function reset() {
    if (runner) clearInterval(runner);
    runner = 0;
    stayWins = 0;
    switchWins = 0;
    trials = 0;
    round = makeRound();
    render();
  }

  function renderDoors() {
    if (!grid || !round) return;
    grid.innerHTML = "";
    for (let i = 0; i < round.doors; i += 1) {
      const button = document.createElement("button");
      const isOpen = round.opened.includes(i);
      const isPicked = round.pick === i;
      const isSwitch = round.switchDoor === i && round.phase !== "pick";
      const isPrize = round.phase === "result" && round.prize === i;
      const isFinal = round.phase === "result" && round.finalPick === i;
      button.type = "button";
      button.className = "monty-door";
      button.textContent = isOpen ? "X" : isPrize ? "P" : String(i + 1);
      button.title = isOpen ? `Door ${i + 1} cancelled` : isPrize ? `Door ${i + 1}: prize` : `Door ${i + 1}`;
      if (isPicked) button.classList.add("is-picked");
      if (isSwitch) button.classList.add("is-switch");
      if (isOpen) button.classList.add("is-open");
      if (isPrize) button.classList.add("is-prize");
      if (isFinal) button.classList.add(round.won ? "is-final-win" : "is-final-loss");
      button.disabled = round.phase !== "pick" || isOpen;
      button.addEventListener("click", () => chooseDoor(i));
      grid.appendChild(button);
    }
  }

  function renderMessage() {
    if (!round || !message) return;
    if (round.phase === "pick") {
      message.textContent = "Choose one door.";
    } else if (round.phase === "decide") {
      message.textContent = `You chose door ${round.pick + 1}. The host cancelled the losing doors except door ${round.switchDoor + 1}. Stay or switch?`;
    } else {
      const action = round.switched ? `switched to door ${round.finalPick + 1}` : `stayed with door ${round.finalPick + 1}`;
      const source = round.automatic ? "Automatic round" : "You";
      message.textContent = `${source} ${action} and ${round.won ? "won" : "lost"}. The prize was behind door ${round.prize + 1}.`;
    }
    const deciding = round.phase === "decide";
    stayBtn.disabled = !deciding;
    switchBtn.disabled = !deciding;
  }

  function drawStats() {
    const { doors } = settings();
    const { ctx, w, h } = canvasSetup(canvas, 260);
    const line = cssColor("--line", "#bac8d5");
    const accent = cssColor("--accent", "#008c8c");
    const coral = cssColor("--coral", "#c7664a");
    const gold = cssColor("--gold", "#b8892e");
    const muted = cssColor("--muted", "#5c6b77");
    const ink = cssColor("--ink", "#172027");
    const stayRate = trials ? stayWins / trials : 0;
    const switchRate = trials ? switchWins / trials : 0;
    const theory = (doors - 1) / doors;
    const stayTheory = 1 / doors;
    const pad = { l: 28, r: 28, t: 28, b: 32 };
    const gap = 18;
    const cardW = (w - pad.l - pad.r - gap) / 2;
    const cardH = h - pad.t - pad.b;
    const cards = [
      { label: "Stay", rate: stayRate, theory: stayTheory, color: coral, x: pad.l },
      { label: "Switch", rate: switchRate, theory, color: accent, x: pad.l + cardW + gap }
    ];
    cards.forEach((card) => {
      const x = card.x;
      const y = pad.t;
      ctx.fillStyle = "rgba(92,107,119,0.08)";
      ctx.fillRect(x, y, cardW, cardH);
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cardW, cardH);
      ctx.fillStyle = ink;
      ctx.font = "900 18px Segoe UI, sans-serif";
      ctx.fillText(card.label, x + 16, y + 30);
      ctx.fillStyle = card.color;
      ctx.font = "900 34px Segoe UI, sans-serif";
      ctx.fillText(fmt(card.rate, 3), x + 16, y + 72);
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(`theory ${fmt(card.theory, 3)}`, x + 18, y + cardH - 18);
      const meterX = x + 16;
      const meterY = y + cardH - 48;
      const meterW = cardW - 32;
      const meterH = 14;
      ctx.fillStyle = "rgba(92,107,119,0.18)";
      ctx.fillRect(meterX, meterY, meterW, meterH);
      ctx.fillStyle = card.color;
      ctx.fillRect(meterX, meterY, meterW * card.rate, meterH);
      const tx = meterX + meterW * card.theory;
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, meterY - 5);
      ctx.lineTo(tx, meterY + meterH + 5);
      ctx.stroke();
    });
    ctx.fillStyle = muted;
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillText(`${trials} completed rounds`, pad.l, h - 10);
    status.innerHTML = `
      <span><strong>${trials}</strong> trials</span>
      <span><strong>${trials ? fmt(stayWins / trials, 4) : 0}</strong> stay</span>
      <span><strong>${trials ? fmt(switchWins / trials, 4) : 0}</strong> switch</span>
      <span><strong>${fmt((doors - 1) / doors, 4)}</strong> switch theory</span>
    `;
  }

  function render() {
    renderDoors();
    renderMessage();
    drawStats();
  }

  $("#monty-reset").addEventListener("click", reset);
  $("#monty-one").addEventListener("click", newRound);
  stayBtn.addEventListener("click", () => finishRound("stay"));
  switchBtn.addEventListener("click", () => finishRound("switch"));
  $("#monty-start").addEventListener("click", () => {
    if (runner) return;
    runner = setInterval(autoTrial, 260);
  });
  $("#monty-stop").addEventListener("click", () => { if (runner) clearInterval(runner); runner = 0; });
  controls.addEventListener("input", reset);
  window.addEventListener("resize", render);
  document.addEventListener("lab-theme-change", render);
  reset();
}
