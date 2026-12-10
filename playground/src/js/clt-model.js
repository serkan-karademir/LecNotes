function normalize(probs) {
  const total = probs.reduce((sum, p) => sum + p, 0);
  if (!Number.isFinite(total) || total <= 0) return probs.map(() => 0);
  return probs.map((p) => p / total);
}

function trim(state) {
  const probs = state.probs;
  let first = 0;
  let last = probs.length - 1;
  while (first < last && probs[first] < 1e-10) first += 1;
  while (last > first && probs[last] < 1e-10) last -= 1;
  return {
    ...state,
    x0: state.x0 + first * state.dx,
    probs: normalize(probs.slice(first, last + 1))
  };
}

function finiteRange(s) {
  const sd = Math.sqrt(s.variance);
  const left = Number.isFinite(s.min) ? s.min : s.mean - 5 * sd;
  const right = Number.isFinite(s.max) ? s.max : s.mean + 5 * sd;
  const lo = Math.min(left, s.mean - 4.5 * sd);
  const hi = Math.max(right, s.mean + 4.5 * sd);
  return hi > lo ? [lo, hi] : [s.mean - 1, s.mean + 1];
}

function discreteSource(s) {
  const sd = Math.sqrt(s.variance);
  let lo = Math.ceil(Number.isFinite(s.min) ? s.min : s.mean - 5.5 * sd);
  let hi = Math.floor(Number.isFinite(s.max) ? s.max : s.mean + 5.5 * sd);
  if (hi - lo > 340) {
    lo = Math.ceil(Math.max(lo, s.mean - 5.5 * sd));
    hi = Math.floor(Math.min(hi, s.mean + 5.5 * sd));
  }
  const probs = [];
  for (let x = lo; x <= hi; x += 1) probs.push(Math.max(0, s.pdf(x)));
  return trim({ x0: lo, dx: 1, probs: normalize(probs), discrete: true });
}

function continuousSource(s) {
  const [lo, hi] = finiteRange(s);
  const bins = 120;
  const dx = (hi - lo) / bins;
  const probs = [];
  for (let i = 0; i < bins; i += 1) {
    const x = lo + (i + 0.5) * dx;
    probs.push(Math.max(0, s.pdf(x)) * dx);
  }
  return trim({ x0: lo + 0.5 * dx, dx, probs: normalize(probs), discrete: false });
}

export function makeCltSourceState(s) {
  return s.discrete ? discreteSource(s) : continuousSource(s);
}

export function convolveStates(a, b) {
  const out = Array.from({ length: a.probs.length + b.probs.length - 1 }, () => 0);
  for (let i = 0; i < a.probs.length; i += 1) {
    const ai = a.probs[i];
    if (ai < 1e-12) continue;
    for (let j = 0; j < b.probs.length; j += 1) {
      const bj = b.probs[j];
      if (bj >= 1e-12) out[i + j] += ai * bj;
    }
  }
  return trim({
    x0: a.x0 + b.x0,
    dx: a.dx,
    probs: out,
    discrete: a.discrete && b.discrete
  });
}

export function stateMoments(state) {
  if (!state?.probs?.length) return { mean: NaN, variance: NaN };
  const total = state.probs.reduce((sum, p) => sum + p, 0);
  if (!Number.isFinite(total) || total <= 0) return { mean: NaN, variance: NaN };
  const mean = state.probs.reduce((sum, p, index) => {
    return sum + (state.x0 + index * state.dx) * p;
  }, 0) / total;
  const variance = state.probs.reduce((sum, p, index) => {
    const x = state.x0 + index * state.dx;
    return sum + (x - mean) ** 2 * p;
  }, 0) / total;
  return { mean, variance };
}

export function standardizeStateByMoments(state) {
  const moments = stateMoments(state);
  const scale = Math.sqrt(moments.variance);
  if (!Number.isFinite(scale) || scale <= 0) return state;
  return {
    ...state,
    x0: (state.x0 - moments.mean) / scale,
    dx: state.dx / scale,
    discrete: false
  };
}
