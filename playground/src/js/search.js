import { $, distributions, escapeHtml } from "./core.js";

export function initLabSearch() {
  const input = $("#lab-search");
  const results = $("#lab-search-results");
  if (!input || !results) return;
  const root = document.body.dataset.root || "";
  const entries = [
    { title: "Probability and Statistics Lab", kind: "Lab", url: "index.html", text: "distribution graphs dynamic tables simulations confidence intervals hypothesis tests lookup tables power galton board" },
    ...distributions.map((dist) => ({
      title: dist.title,
      kind: dist.family,
      url: `distributions/${dist.slug}.html`,
      text: `${dist.title} ${dist.family} ${dist.summary} ${dist.symbol} ${dist.support} ${dist.law}`
    })),
    { title: "The Basics", kind: "Regression Analysis", url: "regression/the-basics.html", text: "regression analysis case00 data model matrix algebra outputs x1 x2 y scatter" },
    { title: "State public expenditures", kind: "Regression Analysis", url: "regression/state-public-expenditures.html", text: "case01 state public expenditures 1960 economic ability metropolitan population growth young old western state dependent variable OLS regression" },
    { title: "Home prices", kind: "Regression Analysis", url: "regression/home-prices.html", text: "case02 Albuquerque home prices resale price sqft age features taxes missing star OLS regression" },
    { title: "Cheddar cheese taste", kind: "Regression Analysis", url: "regression/cheese-taste.html", text: "case03 cheddar cheese taste acetic H2S lactic dependent variable OLS regression" },
    { title: "Soft drinks", kind: "Regression Analysis", url: "regression/soft-drinks.html", text: "case04 soft drinks gender urban rural age income cons2 OLS regression" },
    { title: "Soda promotions", kind: "Regression Analysis", url: "regression/soda-promotions.html", text: "case05 soda promotions income female urban working soda soda20 OLS regression" },
    { title: "Homer", kind: "Regression Analysis", url: "regression/homer.html", text: "case06 homer y x D1 D2 D3 indicator OLS regression" },
    { title: "Law of Large Numbers", kind: "Simulation", url: "simulations/law-of-large-numbers.html", text: "LLN law of large numbers running mean sample average convergence mu expected value distribution" },
    { title: "Central Limit Theorem", kind: "Simulation", url: "simulations/central-limit-theorem.html", text: "CLT central limit theorem sums standardized sums theoretical distribution convolution normal approximation mu sigma" },
    { title: "BLUE?", kind: "Simulation", url: "simulations/blue.html", text: "ordinary least squares OLS best linear unbiased estimator regression line residuals mse rmse r squared" },
    { title: "Galton board", kind: "Simulation", url: "simulations/galton-board.html", text: "quincunx binomial board falling balls rows probability animation histogram" },
    { title: "Finite population sampling", kind: "Simulation", url: "simulations/finite-population-sampling.html", text: "RAND INDEX RANK finite population random sample without replacement" },
    { title: "Bayes theorem simulation", kind: "Simulation", url: "simulations/bayes-theorem.html", text: "Bayes theorem card simulation RR WW RW conditional probability posterior front face" },
    { title: "Random number generators", kind: "Simulation", url: "simulations/random-number-generators.html", text: "linear congruential generator LCG pseudo random numbers modulo period deterministic" },
    { title: "German tank problem", kind: "Simulation", url: "simulations/german-tank.html", text: "German tank estimator maximum serial number sampling without replacement RAND INDEX RANK" },
    { title: "Poisson approximation", kind: "Simulation", url: "simulations/binomial-poisson.html", text: "binomial distribution poisson approximation convergence lambda small p large n" },
    { title: "Birthday paradox", kind: "Simulation", url: "simulations/birthday-paradox.html", text: "birthday paradox matching birthdays heat map calendar collision probability" },
    { title: "Disclosure of ballot box results", kind: "Simulation", url: "simulations/election-disclosure.html", text: "election ballot box disclosure confidence interval hypothesis testing finite population correction course website" },
    { title: "Monty Hall", kind: "Simulation", url: "simulations/monty-hall.html", text: "monty hall doors switch stay probability simulation" },
    { title: "Airplane seat problem", kind: "Simulation", url: "simulations/airplane-seat.html", text: "lost ticket airplane seats passengers last passenger assigned seat probability simulation" },
    { title: "Confidence intervals", kind: "Inference", url: "inference/confidence-intervals.html", text: "confidence intervals z t chi-square proportion variance two population" },
    { title: "Hypothesis tests", kind: "Inference", url: "inference/hypothesis-tests.html", text: "hypothesis tests p-value test statistic reject fail reject z t chi-square f" },
    { title: "Lookup tables and power", kind: "Confidence Intervals and Hypothesis Testing", url: "inference/lookup.html", text: "critical values tails p-values power normal t chi-square f" },
    { title: "Statistical tables", kind: "Confidence Intervals and Hypothesis Testing", url: "inference/statistical-tables.html", text: "standard normal z table t table chi-square table F table critical values" }
  ];

  function render(query) {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length || query.trim().length < 2) {
      results.hidden = true;
      return;
    }
    const matches = entries
      .map((entry) => {
        const title = entry.title.toLowerCase();
        const text = entry.text.toLowerCase();
        if (!terms.every((term) => `${title} ${text}`.includes(term))) return null;
        const score = terms.reduce((sum, term) => sum + (title.includes(term) ? 20 : 0) + (text.split(term).length - 1), 0);
        return { entry, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    results.innerHTML = matches.length
      ? matches.map(({ entry }) => `<a href="${root}${entry.url}"><strong>${escapeHtml(entry.title)}</strong><small>${escapeHtml(entry.kind)}</small></a>`).join("")
      : '<small>No matches found.</small>';
    results.hidden = false;
  }

  input.addEventListener("input", () => render(input.value));
  document.addEventListener("click", (event) => {
    if (!results.contains(event.target) && event.target !== input) results.hidden = true;
  });
}
