import { $, distributions, escapeHtml, typesetMath } from "./core.js";

const mapNodes = {
  "discrete-uniform": [9, 20],
  "bernoulli": [25, 20],
  "binomial": [43, 20],
  "hypergeometric": [62, 20],
  "poisson": [82, 20],
  "geometric": [25, 49],
  "negative-binomial": [43, 49],
  "uniform": [12, 82],
  "triangular": [31, 82],
  "exponential": [50, 82],
  "normal": [66, 58],
  "chi-square": [82, 58],
  "f": [92, 82]
};

const mapKinds = {
  sum: "sum/statistic",
  limit: "limit",
  transform: "transformation",
  special: "special case"
};

const mapEdges = [
  { id: "bern-bin", from: "bernoulli", to: "binomial", kind: "sum", label: "sum n", bend: -42, title: "Bernoulli sums give binomial",
    statement: String.raw`If \(X_i\stackrel{ind}{\sim}Bernoulli(p)\), then \(S_n=\sum_{i=1}^n X_i\sim Binomial(n,p)\).`,
    proof: [String.raw`The event \(S_n=k\) means exactly \(k\) of the \(n\) Bernoulli trials are successes.`, String.raw`Any fixed success set has probability \(p^k(1-p)^{n-k}\), and there are \(\binom{n}{k}\) such sets.`, String.raw`Therefore \(P(S_n=k)=\binom{n}{k}p^k(1-p)^{n-k}\).`] },
  { id: "bin-bern", from: "binomial", to: "bernoulli", kind: "special", label: "n = 1", bend: 38, title: "Bernoulli is the one-trial binomial",
    statement: String.raw`\(Binomial(1,p)=Bernoulli(p)\).`,
    proof: [String.raw`For \(n=1\), the binomial PMF is \(P(X=x)=\binom{1}{x}p^x(1-p)^{1-x}\) for \(x=0,1\).`, String.raw`This gives \(P(X=1)=p\) and \(P(X=0)=1-p\), exactly the Bernoulli law.`] },
  { id: "hyp-bern", from: "hypergeometric", to: "bernoulli", kind: "special", label: "K = 1", bend: -52, title: "One hypergeometric draw is Bernoulli",
    statement: String.raw`If \(X\sim Hypergeometric(N,M,1)\), then \(X\sim Bernoulli(M/N)\).`,
    proof: [String.raw`With one draw, \(X\) can only be 0 or 1.`, String.raw`The probability of one success is \(P(X=1)=\binom{M}{1}\binom{N-M}{0}/\binom{N}{1}=M/N\).`, String.raw`Thus \(P(X=0)=1-M/N\), giving \(Bernoulli(M/N)\).`] },
  { id: "hyp-bin", from: "hypergeometric", to: "binomial", kind: "limit", label: "large N", bend: 30, title: "Sampling without replacement approaches binomial",
    statement: String.raw`For fixed \(K\), if \(M/N\to p\) and \(N\to\infty\), then \(Hypergeometric(N,M,K)\to Binomial(K,p)\).`,
    proof: [String.raw`The hypergeometric PMF is \(\binom{M}{x}\binom{N-M}{K-x}/\binom{N}{K}\).`, String.raw`For fixed \(K\), drawing without replacement changes the success fraction by only \(O(1/N)\) after each draw.`, String.raw`The probability of any ordered sequence with \(x\) successes tends to \(p^x(1-p)^{K-x}\); summing over \(\binom{K}{x}\) orders gives the binomial PMF.`] },
  { id: "bin-pois", from: "binomial", to: "poisson", kind: "limit", label: "p=λ/n", bend: -46, title: "Poisson limit of the binomial",
    statement: String.raw`If \(X_n\sim Binomial(n,\lambda/n)\), then \(X_n\Rightarrow Poisson(\lambda)\).`,
    proof: [String.raw`For fixed \(k\), \(P(X_n=k)=\binom{n}{k}(\lambda/n)^k(1-\lambda/n)^{n-k}\).`, String.raw`Now \(\binom{n}{k}/n^k\to 1/k!\), and \((1-\lambda/n)^n\to e^{-\lambda}\).`, String.raw`Also \((1-\lambda/n)^{-k}\to1\), so the limit is \(e^{-\lambda}\lambda^k/k!\).`] },
  { id: "bin-norm", from: "binomial", to: "normal", kind: "limit", label: "CLT", bend: 18, title: "Normal approximation to binomial",
    statement: String.raw`For large \(n\), \(Binomial(n,p)\) is approximated by \(Normal(np,np(1-p))\).`,
    proof: [String.raw`Write \(X=\sum_{i=1}^n X_i\) with independent \(Bernoulli(p)\) variables.`, String.raw`Each summand has mean \(p\) and variance \(p(1-p)\).`, String.raw`The central limit theorem gives \((X-np)/\sqrt{np(1-p)}\Rightarrow N(0,1)\), which is the stated normal approximation.`] },
  { id: "pois-norm", from: "poisson", to: "normal", kind: "limit", label: "λ large", bend: 46, title: "Normal limit of Poisson",
    statement: String.raw`For large \(\lambda\), \(Poisson(\lambda)\) is approximated by \(Normal(\lambda,\lambda)\).`,
    proof: [String.raw`The moment generating function of \(Z_\lambda=(X-\lambda)/\sqrt{\lambda}\) is \(\exp(\lambda(e^{t/\sqrt{\lambda}}-1)-t\sqrt{\lambda})\).`, String.raw`Using \(e^{t/\sqrt{\lambda}}=1+t/\sqrt{\lambda}+t^2/(2\lambda)+o(1/\lambda)\), the exponent tends to \(t^2/2\).`, String.raw`That is the MGF of \(N(0,1)\), so \(X\) is approximately \(Normal(\lambda,\lambda)\).`] },
  { id: "geom-nb", from: "geometric", to: "negative-binomial", kind: "sum", label: "sum r", bend: 40, title: "Geometric sums give negative binomial",
    statement: String.raw`The sum of \(r\) independent \(Geometric(p)\) waiting times has the \(Negative\ Binomial(r,p)\) law.`,
    proof: [String.raw`The total \(X=x\) means the \(r\)-th success occurs exactly on trial \(x\).`, String.raw`Trial \(x\) must be a success, and among the first \(x-1\) trials there must be \(r-1\) successes.`, String.raw`Thus \(P(X=x)=\binom{x-1}{r-1}p^r(1-p)^{x-r}\).`] },
  { id: "unif-du", from: "uniform", to: "discrete-uniform", kind: "transform", label: "floor", bend: -76, title: "Uniform creates discrete uniform",
    statement: String.raw`If \(U\sim Uniform(0,1)\), then \(a+\lfloor (b-a+1)U\rfloor\sim Discrete\ Uniform(a,b)\).`,
    proof: [String.raw`For integer \(j\in\{a,\ldots,b\}\), the event \(a+\lfloor (b-a+1)U\rfloor=j\) is \(U\in[(j-a)/(b-a+1),(j-a+1)/(b-a+1))\).`, String.raw`Each interval has length \(1/(b-a+1)\), so every supported integer is equally likely.`] },
  { id: "unif-bern", from: "uniform", to: "bernoulli", kind: "transform", label: "1{U≤p}", bend: -22, title: "Thresholding uniform gives Bernoulli",
    statement: String.raw`If \(U\sim Uniform(0,1)\), then \(I(U\le p)\sim Bernoulli(p)\).`,
    proof: [String.raw`The indicator is 1 exactly when \(U\le p\).`, String.raw`Since \(U\) is uniform on \([0,1]\), \(P(U\le p)=p\), so the indicator has success probability \(p\).`] },
  { id: "unif-tri", from: "uniform", to: "triangular", kind: "sum", label: "U₁+U₂", bend: 42, title: "Two uniforms make a triangular law",
    statement: String.raw`If \(U_1,U_2\stackrel{ind}{\sim}Uniform(0,1)\), then \(U_1+U_2\) has a triangular density on \([0,2]\).`,
    proof: [String.raw`The density of \(S=U_1+U_2\) is the convolution \(f_S(s)=\int f_U(u)f_U(s-u)\,du\).`, String.raw`For \(0\le s\le1\), the valid interval is \(0\le u\le s\), so \(f_S(s)=s\).`, String.raw`For \(1<s\le2\), the valid interval is \(s-1\le u\le1\), so \(f_S(s)=2-s\).`] },
  { id: "unif-exp", from: "uniform", to: "exponential", kind: "transform", label: "-log(1-U)/λ", bend: -36, title: "Inverse CDF gives exponential",
    statement: String.raw`If \(U\sim Uniform(0,1)\), then \(X=-\log(1-U)/\lambda\sim Exponential(\lambda)\).`,
    proof: [String.raw`For \(x\ge0\), \(P(X\le x)=P(-\log(1-U)\le\lambda x)\).`, String.raw`This is \(P(U\le1-e^{-\lambda x})=1-e^{-\lambda x}\).`, String.raw`That is the CDF of \(Exponential(\lambda)\).`] },
  { id: "exp-chi", from: "exponential", to: "chi-square", kind: "transform", label: "2λX", bend: -34, title: "Scaled exponential is chi-square with two degrees",
    statement: String.raw`If \(X\sim Exponential(\lambda)\), then \(Y=2\lambda X\sim\chi^2(2)\).`,
    proof: [String.raw`Use the change of variables \(x=y/(2\lambda)\).`, String.raw`The density is \(f_Y(y)=\lambda e^{-\lambda y/(2\lambda)}(1/(2\lambda))=\frac12 e^{-y/2}\), \(y\ge0\).`, String.raw`This is exactly the \(\chi^2\) density with \(\nu=2\).`] },
  { id: "norm-chi", from: "normal", to: "chi-square", kind: "sum", label: "ΣZ²", bend: 42, title: "Squared normals make chi-square",
    statement: String.raw`If \(Z_1,\ldots,Z_\nu\stackrel{ind}{\sim}N(0,1)\), then \(\sum Z_i^2\sim\chi^2(\nu)\).`,
    proof: [String.raw`For one standard normal, the MGF of \(Z^2\) is \(E(e^{tZ^2})=(1-2t)^{-1/2}\).`, String.raw`Independence makes the MGF of the sum equal \((1-2t)^{-\nu/2}\).`, String.raw`That is the MGF of \(\chi^2(\nu)\).`] },
  { id: "chi-f", from: "chi-square", to: "f", kind: "transform", label: "(U/ν₁)/(V/ν₂)", bend: 36, title: "Ratio of scaled chi-squares is F",
    statement: String.raw`If \(U\sim\chi^2(\nu_1)\), \(V\sim\chi^2(\nu_2)\), independent, then \((U/\nu_1)/(V/\nu_2)\sim F(\nu_1,\nu_2)\).`,
    proof: [String.raw`The \(F\) distribution is defined as the ratio of two independent chi-square variables after each is divided by its degrees of freedom.`, String.raw`This construction is exactly the statistic used when comparing two independent normal-population variance estimates.`] }
];

export function initDistributionMap() {
  const root = $("#distribution-map");
  if (!root) return;
  const proof = $("#distribution-map-proof");
  const filter = $("#distribution-map-filter");
  const bySlug = new Map(distributions.map((dist) => [dist.slug, dist]));
  root.innerHTML = '<svg class="map-edge-svg" aria-hidden="true"></svg><div class="map-node-layer"></div><div class="map-edge-label-layer"></div>';
  const nodeLayer = $(".map-node-layer", root);
  const labelLayer = $(".map-edge-label-layer", root);
  const svg = $(".map-edge-svg", root);
  Object.entries(mapNodes).forEach(([slug, pos]) => {
    const dist = bySlug.get(slug);
    if (!dist) return;
    nodeLayer.insertAdjacentHTML("beforeend", `<a class="map-node map-node--${dist.family.toLowerCase()}" data-slug="${slug}" href="${slug}.html" style="left:${pos[0]}%;top:${pos[1]}%"><small>${escapeHtml(dist.family)}</small><strong>${escapeHtml(dist.title.replace(" distribution", ""))}</strong><span>\\(${escapeHtml(dist.symbol)}\\)</span></a>`);
  });

  function setFilter(kind) {
    root.dataset.filter = kind;
    filter.querySelectorAll("button").forEach((button) => button.classList.toggle("is-active", button.dataset.kind === kind));
    drawEdges();
  }

  function showProof(id) {
    const edge = mapEdges.find((item) => item.id === id);
    if (!edge) return;
    proof.innerHTML = `<p class="eyebrow">${escapeHtml(mapKinds[edge.kind])}</p><h2>${escapeHtml(edge.title)}</h2><p>${escapeHtml(edge.statement)}</p><ol>${edge.proof.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>`;
    root.querySelectorAll(".map-edge-hit").forEach((path) => path.classList.toggle("is-selected", path.dataset.edge === id));
    root.querySelectorAll(".map-edge-pill").forEach((button) => button.classList.toggle("is-selected", button.dataset.edge === id));
    typesetMath(proof);
  }

  function point(slug) {
    const node = root.querySelector(`[data-slug="${slug}"]`);
    const nodeBox = node.getBoundingClientRect();
    const rootBox = root.getBoundingClientRect();
    return { x: nodeBox.left - rootBox.left + nodeBox.width / 2, y: nodeBox.top - rootBox.top + nodeBox.height / 2 };
  }

  function drawEdges() {
    const w = root.clientWidth;
    const h = root.clientHeight;
    const activeKind = root.dataset.filter || "all";
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = '<defs><marker id="map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z"></path></marker></defs>';
    labelLayer.innerHTML = "";
    mapEdges.forEach((edge) => {
      const visible = activeKind === "all" || activeKind === edge.kind;
      const a = point(edge.from);
      const b = point(edge.to);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 + edge.bend;
      const d = `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
      const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
      group.classList.add("map-edge-group", `map-edge-group--${edge.kind}`);
      if (!visible) group.classList.add("is-muted");
      group.innerHTML = `<path class="map-edge map-edge--${edge.kind}" d="${d}" marker-end="url(#map-arrow)"></path><path class="map-edge-hit" tabindex="0" role="button" data-edge="${edge.id}" aria-label="${escapeHtml(edge.title)}" d="${d}"></path>`;
      svg.appendChild(group);
      labelLayer.insertAdjacentHTML("beforeend", `<button class="map-edge-pill map-edge-pill--${edge.kind}${visible ? "" : " is-muted"}" type="button" data-edge="${edge.id}" style="left:${mx}px;top:${my - 7}px">${escapeHtml(edge.label)}</button>`);
    });
    svg.querySelectorAll(".map-edge-hit").forEach((path) => {
      path.addEventListener("click", () => showProof(path.dataset.edge));
      path.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          showProof(path.dataset.edge);
        }
      });
    });
    labelLayer.querySelectorAll(".map-edge-pill").forEach((button) => {
      button.addEventListener("click", () => showProof(button.dataset.edge));
    });
  }

  filter.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-kind]");
    if (button) setFilter(button.dataset.kind);
  });
  window.addEventListener("resize", drawEdges);
  document.addEventListener("lab-theme-change", drawEdges);
  setFilter("all");
  typesetMath(root);
}
