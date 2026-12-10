import { $, clamp } from "./core.js";
import { drawHistory, drawPlane, renderSeatLog } from "./airplane-seat-draw.js";

export function initAirplaneSeat() {
  const planeCanvas = $("#airplane-canvas");
  if (!planeCanvas) return;
  const historyCanvas = $("#airplane-history-canvas");
  const controls = $("#airplane-controls");
  const status = $("#airplane-status");
  const table = $("#airplane-table");
  const message = $("#airplane-message");
  let seats = [];
  let log = [];
  let current = 0;
  let trials = 0;
  let lastCorrect = 0;
  let runner = 0;
  let auto = false;
  let randomLost = false;

  function settings() {
    const x = clamp(Math.round(Number($("#airplane-x").value) || 30), 2, 120);
    const lost = clamp(Math.round(Number($("#airplane-lost").value) || 1), 1, x);
    $("#airplane-x").value = x;
    $("#airplane-lost").max = x;
    $("#airplane-lost").value = lost;
    return { x, lost };
  }

  function emptySeats() {
    return seats.map((value, index) => value === null ? index : -1).filter((index) => index >= 0);
  }

  function beginRound() {
    if (randomLost) $("#airplane-lost").value = Math.floor(Math.random() * settings().x) + 1;
    seats = Array(settings().x).fill(null);
    log = [];
    current = 0;
    message.textContent = "";
    render();
  }

  function boardNext() {
    const { x, lost } = settings();
    if (!seats.length || current >= x) beginRound();
    const passenger = current + 1;
    const assigned = passenger - 1;
    const available = emptySeats();
    let seat = assigned;
    let reason = "assigned seat available";
    if (passenger === lost || seats[assigned] !== null) {
      seat = available[Math.floor(Math.random() * available.length)];
      reason = passenger === lost ? "lost ticket; random choice" : "assigned seat taken; random choice";
    }
    seats[seat] = passenger;
    log.push({ passenger, assigned: assigned + 1, seat: seat + 1, correct: seat === assigned, reason });
    current += 1;
    if (current === x) finishRound();
    else message.textContent = `Passenger ${passenger} sat in seat ${seat + 1}. Passenger ${current + 1} boards next.`;
    render();
  }

  function finishRound() {
    const { x } = settings();
    const success = seats[x - 1] === x;
    trials += 1;
    if (success) lastCorrect += 1;
    message.textContent = success
      ? `The last passenger sat correctly in seat ${x}.`
      : `The last passenger did not get seat ${x}.`;
  }

  function stop() {
    if (runner) clearTimeout(runner);
    runner = 0;
    auto = false;
  }

  function reset() {
    stop();
    trials = 0;
    lastCorrect = 0;
    beginRound();
  }

  function animateRound(repeat = false) {
    stop();
    auto = repeat;
    beginRound();
    const tick = () => {
      boardNext();
      if (current < settings().x) {
        runner = setTimeout(tick, Math.max(28, 520 / Math.sqrt(settings().x)));
      } else if (auto) {
        runner = setTimeout(() => animateRound(true), 420);
      } else {
        runner = 0;
      }
    };
    runner = setTimeout(tick, 220);
  }

  function render() {
    status.innerHTML = `
      <span><strong>${settings().lost}</strong> lost ticket</span>
      <span><strong>${trials}</strong> completed rounds</span>
      <span><strong>${lastCorrect}</strong> last correct</span>
      <span><strong>${trials - lastCorrect}</strong> not assigned</span>
    `;
    drawHistory(historyCanvas, lastCorrect, trials);
    drawPlane(planeCanvas, settings().x, seats);
    renderSeatLog(table, log);
  }

  $("#airplane-reset").addEventListener("click", reset);
  $("#airplane-one").addEventListener("click", () => animateRound(false));
  $("#airplane-start").addEventListener("click", () => { if (!runner) animateRound(true); });
  $("#airplane-stop").addEventListener("click", stop);
  $("#airplane-random-lost").addEventListener("click", () => {
    randomLost = !randomLost;
    $("#airplane-random-lost").classList.toggle("is-active", randomLost);
    $("#airplane-random-lost").setAttribute("aria-pressed", String(randomLost));
    reset();
  });
  controls.addEventListener("input", reset);
  window.addEventListener("resize", render);
  document.addEventListener("lab-theme-change", render);
  reset();
}
