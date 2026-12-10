import { clamp } from "./core.js";
import { erf, gammaSample, integrate, logComb, logGamma, normalCdf, normalPdf, randn, regularizedBeta, regularizedGammaP } from "./stats.js";

export function sanitize(slug, p) {
  const q = { ...p };
  Object.keys(q).forEach((key) => {
    if (!Number.isFinite(q[key])) q[key] = 0;
  });
  if (slug === "hypergeometric") {
    q.N = Math.max(2, Math.round(q.N));
    q.M = clamp(Math.round(q.M), 0, q.N);
    q.K = clamp(Math.round(q.K), 0, q.N);
  }
  if (slug === "discrete-uniform") {
    q.a = Math.round(q.a);
    q.b = Math.round(q.b);
    if (q.b < q.a) [q.a, q.b] = [q.b, q.a];
  }
  if (slug === "uniform" || slug === "triangular") {
    if (q.b <= q.a) q.b = q.a + 1;
    if (slug === "triangular") q.c = clamp(q.c, q.a, q.b);
  }
  if (slug === "normal") q.sigma2 = Math.max(0.001, q.sigma2);
  ["n", "r", "nu", "nu1", "nu2"].forEach((key) => { if (key in q) q[key] = Math.max(1, Math.round(q[key])); });
  if ("p" in q) q.p = slug === "bernoulli" || slug === "binomial" ? clamp(q.p, 0, 1) : clamp(q.p, 0.0001, 0.9999);
  if ("lambda" in q) q.lambda = Math.max(0.0001, q.lambda);
  return q;
}

export function spec(slug, rawParams) {
  const p = sanitize(slug, rawParams);
  const discrete = ["bernoulli", "binomial", "poisson", "hypergeometric", "geometric", "negative-binomial", "discrete-uniform"].includes(slug);
  const s = { params: p, discrete, min: 0, max: 1, mean: 0, variance: 0, pdf: () => 0, cdf: () => 0, sample: () => 0 };
  if (slug === "bernoulli") {
    s.mean = p.p; s.variance = p.p * (1 - p.p); s.min = 0; s.max = 1;
    s.pdf = (x) => x === 1 ? p.p : (x === 0 ? 1 - p.p : 0);
    s.cdf = (x) => x < 0 ? 0 : (x < 1 ? 1 - p.p : 1);
    s.sample = () => Math.random() < p.p ? 1 : 0;
  } else if (slug === "binomial") {
    s.mean = p.n * p.p; s.variance = p.n * p.p * (1 - p.p); s.min = 0; s.max = p.n;
    s.pdf = (x) => {
      if (!Number.isInteger(x) || x < 0 || x > p.n) return 0;
      if (p.p === 0) return x === 0 ? 1 : 0;
      if (p.p === 1) return x === p.n ? 1 : 0;
      return Math.exp(logComb(p.n, x) + x * Math.log(p.p) + (p.n - x) * Math.log(1 - p.p));
    };
    s.cdf = (x) => { let t = 0; for (let k = 0; k <= Math.floor(x); k += 1) t += s.pdf(k); return clamp(t, 0, 1); };
    s.sample = () => { let x = 0; for (let i = 0; i < p.n; i += 1) if (Math.random() < p.p) x += 1; return x; };
  } else if (slug === "poisson") {
    s.mean = p.lambda; s.variance = p.lambda; s.min = 0; s.max = Math.max(12, Math.ceil(p.lambda + 5 * Math.sqrt(p.lambda)));
    s.pdf = (x) => Number.isInteger(x) && x >= 0 ? Math.exp(-p.lambda + x * Math.log(p.lambda) - logGamma(x + 1)) : 0;
    s.cdf = (x) => { let t = 0; for (let k = 0; k <= Math.floor(x); k += 1) t += s.pdf(k); return clamp(t, 0, 1); };
    s.sample = () => {
      if (p.lambda > 35) return Math.max(0, Math.round(p.lambda + Math.sqrt(p.lambda) * randn()));
      let k = 0, prod = 1, limit = Math.exp(-p.lambda);
      do { k += 1; prod *= Math.random(); } while (prod > limit);
      return k - 1;
    };
  } else if (slug === "hypergeometric") {
    s.min = Math.max(0, p.K - (p.N - p.M)); s.max = Math.min(p.K, p.M); s.mean = p.K * p.M / p.N;
    s.variance = p.N > 1 ? p.K * (p.M / p.N) * (1 - p.M / p.N) * ((p.N - p.K) / (p.N - 1)) : 0;
    s.pdf = (x) => Number.isInteger(x) && x >= s.min && x <= s.max ? Math.exp(logComb(p.M, x) + logComb(p.N - p.M, p.K - x) - logComb(p.N, p.K)) : 0;
    s.cdf = (x) => { let t = 0; for (let k = s.min; k <= Math.floor(x); k += 1) t += s.pdf(k); return clamp(t, 0, 1); };
    s.sample = () => { let success = p.M, fail = p.N - p.M, x = 0; for (let i = 0; i < p.K; i += 1) { if (Math.random() < success / (success + fail)) { x += 1; success -= 1; } else fail -= 1; } return x; };
  } else if (slug === "geometric") {
    s.mean = 1 / p.p; s.variance = (1 - p.p) / (p.p * p.p); s.min = 1; s.max = Math.max(12, Math.ceil(s.mean + 5 * Math.sqrt(s.variance)));
    s.pdf = (x) => Number.isInteger(x) && x >= 1 ? (1 - p.p) ** (x - 1) * p.p : 0;
    s.cdf = (x) => x < 1 ? 0 : 1 - (1 - p.p) ** Math.floor(x);
    s.sample = () => Math.ceil(Math.log(1 - Math.random()) / Math.log(1 - p.p));
  } else if (slug === "negative-binomial") {
    s.mean = p.r / p.p; s.variance = p.r * (1 - p.p) / (p.p * p.p); s.min = p.r; s.max = Math.max(p.r + 10, Math.ceil(s.mean + 5 * Math.sqrt(s.variance)));
    s.pdf = (x) => Number.isInteger(x) && x >= p.r ? Math.exp(logComb(x - 1, p.r - 1) + p.r * Math.log(p.p) + (x - p.r) * Math.log(1 - p.p)) : 0;
    s.cdf = (x) => { let t = 0; for (let k = p.r; k <= Math.floor(x); k += 1) t += s.pdf(k); return clamp(t, 0, 1); };
    s.sample = () => { let successes = 0, trials = 0; while (successes < p.r && trials < 10000) { trials += 1; if (Math.random() < p.p) successes += 1; } return trials; };
  } else if (slug === "discrete-uniform") {
    s.min = p.a; s.max = p.b; const m = p.b - p.a + 1; s.mean = (p.a + p.b) / 2; s.variance = (m * m - 1) / 12;
    s.pdf = (x) => Number.isInteger(x) && x >= p.a && x <= p.b ? 1 / m : 0;
    s.cdf = (x) => x < p.a ? 0 : (x >= p.b ? 1 : (Math.floor(x) - p.a + 1) / m);
    s.sample = () => p.a + Math.floor(Math.random() * m);
  } else if (slug === "uniform") {
    s.min = p.a; s.max = p.b; s.mean = (p.a + p.b) / 2; s.variance = (p.b - p.a) ** 2 / 12;
    s.pdf = (x) => x >= p.a && x <= p.b ? 1 / (p.b - p.a) : 0;
    s.cdf = (x) => x <= p.a ? 0 : (x >= p.b ? 1 : (x - p.a) / (p.b - p.a));
    s.sample = () => p.a + Math.random() * (p.b - p.a);
  } else if (slug === "triangular") {
    s.min = p.a; s.max = p.b; s.mean = (p.a + p.b + p.c) / 3; s.variance = (p.a ** 2 + p.b ** 2 + p.c ** 2 - p.a * p.b - p.a * p.c - p.b * p.c) / 18;
    const width = p.b - p.a;
    const left = p.c - p.a;
    const right = p.b - p.c;
    s.pdf = (x) => {
      if (x < p.a || x > p.b) return 0;
      if (left <= 1e-9) return 2 * (p.b - x) / (width * width);
      if (right <= 1e-9) return 2 * (x - p.a) / (width * width);
      return x <= p.c ? 2 * (x - p.a) / (width * left) : 2 * (p.b - x) / (width * right);
    };
    s.cdf = (x) => {
      if (x <= p.a) return 0;
      if (x >= p.b) return 1;
      if (left <= 1e-9) return 1 - ((p.b - x) ** 2) / (width * width);
      if (right <= 1e-9) return ((x - p.a) ** 2) / (width * width);
      return x <= p.c ? ((x - p.a) ** 2) / (width * left) : 1 - ((p.b - x) ** 2) / (width * right);
    };
    s.sample = () => {
      const u = Math.random();
      const fc = left / width;
      if (fc <= 1e-9) return p.b - Math.sqrt((1 - u) * width * width);
      if (1 - fc <= 1e-9) return p.a + Math.sqrt(u * width * width);
      return u < fc ? p.a + Math.sqrt(u * width * left) : p.b - Math.sqrt((1 - u) * width * right);
    };
  } else if (slug === "exponential") {
    s.min = 0; s.max = Math.max(6 / p.lambda, 0.5); s.mean = 1 / p.lambda; s.variance = 1 / (p.lambda * p.lambda);
    s.pdf = (x) => x >= 0 ? p.lambda * Math.exp(-p.lambda * x) : 0;
    s.cdf = (x) => x <= 0 ? 0 : 1 - Math.exp(-p.lambda * x);
    s.sample = () => -Math.log(1 - Math.random()) / p.lambda;
  } else if (slug === "normal") {
    const sigma = Math.sqrt(p.sigma2); s.mean = p.mu; s.variance = p.sigma2; s.min = p.mu - 4 * sigma; s.max = p.mu + 4 * sigma;
    s.pdf = (x) => normalPdf(x, p.mu, sigma);
    s.cdf = (x) => normalCdf(x, p.mu, sigma);
    s.sample = () => p.mu + sigma * randn();
  } else if (slug === "chi-square") {
    s.mean = p.nu; s.variance = 2 * p.nu; s.min = 0; s.max = Math.max(10, p.nu + 5 * Math.sqrt(2 * p.nu));
    s.pdf = (x) => x <= 0 ? 0 : Math.exp((p.nu / 2 - 1) * Math.log(x) - x / 2 - (p.nu / 2) * Math.log(2) - logGamma(p.nu / 2));
    s.cdf = (x) => x <= 0 ? 0 : clamp(integrate(s.pdf, 0, x), 0, 1);
    s.sample = () => gammaSample(p.nu / 2, 2);
  } else if (slug === "f") {
    s.mean = p.nu2 > 2 ? p.nu2 / (p.nu2 - 2) : NaN;
    s.variance = p.nu2 > 4 ? 2 * p.nu2 * p.nu2 * (p.nu1 + p.nu2 - 2) / (p.nu1 * (p.nu2 - 2) ** 2 * (p.nu2 - 4)) : NaN;
    s.min = 0; s.max = Math.max(5, Number.isFinite(s.mean) ? s.mean + 5 * Math.sqrt(s.variance || 1) : 10);
    s.pdf = (x) => x <= 0 ? 0 : Math.exp((p.nu1 / 2) * Math.log(p.nu1 / p.nu2) + (p.nu1 / 2 - 1) * Math.log(x) - logGamma(p.nu1 / 2) - logGamma(p.nu2 / 2) + logGamma((p.nu1 + p.nu2) / 2) - ((p.nu1 + p.nu2) / 2) * Math.log(1 + p.nu1 * x / p.nu2));
    s.cdf = (x) => x <= 0 ? 0 : clamp(integrate(s.pdf, 0, x), 0, 1);
    s.sample = () => (gammaSample(p.nu1 / 2, 2) / p.nu1) / (gammaSample(p.nu2 / 2, 2) / p.nu2);
  }
  return s;
}

export function makePoints(s, mode) {
  const points = [];
  if (s.discrete) {
    const min = Math.floor(s.min);
    const max = Math.min(Math.ceil(s.max), min + 140);
    for (let x = min; x <= max; x += 1) {
      const f = s.pdf(x);
      const F = s.cdf(x);
      const S = 1 - F;
      const h = f / Math.max(1e-12, 1 - s.cdf(x - 1));
      points.push({ x, y: mode === "cdf" ? F : mode === "survival" ? S : mode === "hazard" ? h : f, f, F, S, h });
    }
  } else {
    const min = s.min;
    const max = s.max;
    const n = 160;
    for (let i = 0; i <= n; i += 1) {
      const x = min + (max - min) * i / n;
      const f = s.pdf(x);
      const F = s.cdf(x);
      const S = 1 - F;
      const h = f / Math.max(1e-10, S);
      points.push({ x, y: mode === "cdf" ? F : mode === "survival" ? S : mode === "hazard" ? h : f, f, F, S, h });
    }
  }
  return points;
}
