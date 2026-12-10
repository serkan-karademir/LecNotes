import { $, $$, fmt, readValues, typesetMath } from "./core.js";
import { chiCdf, chiInv, fDistCdf, normalCdf, normalInv, tCdf, tInv } from "./stats.js";
import { caseControls, pValue, resultHtml } from "./inference-ui.js";

const ciCases = [
  {
    id: "ci-mean-known", family: "One population", title: "Mean, known variance",
    description: "Confidence interval for \\(\\mu\\) when \\(\\sigma^2\\) is known.",
    fields: [{name:"n",label:"n",value:40,min:2,step:1},{name:"xbar",label:"x-bar",value:53,step:0.1},{name:"sigma2",label:"sigma squared",value:10000,min:0.001,step:1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001}],
    calc: (v) => { const z = normalInv(1 - v.alpha / 2); const se = Math.sqrt(v.sigma2 / v.n); return { main: `[${fmt(v.xbar - z * se, 5)}, ${fmt(v.xbar + z * se, 5)}]`, items: [{label:"critical",value:fmt(z,5)},{label:"standard error",value:fmt(se,5)},{label:"margin",value:fmt(z*se,5)}] }; }
  },
  {
    id: "ci-mean-unknown", family: "One population", title: "Mean, unknown variance",
    description: "Confidence interval for \\(\\mu\\) using a t critical value.",
    fields: [{name:"n",label:"n",value:40,min:2,step:1},{name:"xbar",label:"x-bar",value:53,step:0.1},{name:"s2",label:"sample variance",value:10000,min:0.001,step:1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001}],
    calc: (v) => { const df = v.n - 1; const t = tInv(1 - v.alpha / 2, df); const se = Math.sqrt(v.s2 / v.n); return { main: `[${fmt(v.xbar - t * se, 5)}, ${fmt(v.xbar + t * se, 5)}]`, items: [{label:"df",value:df},{label:"critical",value:fmt(t,5)},{label:"standard error",value:fmt(se,5)}] }; }
  },
  {
    id: "ci-prop", family: "One population", title: "Population proportion",
    description: "Large-sample confidence interval for a population proportion.",
    fields: [{name:"n",label:"n",value:50,min:2,step:1},{name:"phat",label:"p-hat",value:0.5,min:0,max:1,step:0.001},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001}],
    calc: (v) => { const z = normalInv(1 - v.alpha / 2); const se = Math.sqrt(v.phat * (1 - v.phat) / v.n); return { main: `[${fmt(v.phat - z * se, 5)}, ${fmt(v.phat + z * se, 5)}]`, items: [{label:"critical",value:fmt(z,5)},{label:"standard error",value:fmt(se,5)}] }; }
  },
  {
    id: "ci-var", family: "One population", title: "Population variance",
    description: "Confidence interval for \\(\\sigma^2\\) under normality.",
    fields: [{name:"n",label:"n",value:30,min:2,step:1},{name:"s2",label:"sample variance",value:500,min:0.001,step:1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001}],
    calc: (v) => { const df = v.n - 1; const loCrit = chiInv(v.alpha / 2, df); const hiCrit = chiInv(1 - v.alpha / 2, df); return { main: `[${fmt(df * v.s2 / hiCrit, 5)}, ${fmt(df * v.s2 / loCrit, 5)}]`, items: [{label:"df",value:df},{label:"lower chi-square",value:fmt(loCrit,5)},{label:"upper chi-square",value:fmt(hiCrit,5)}] }; }
  },
  {
    id: "ci-two-known", family: "Two populations", title: "Difference in means, known variances",
    description: "Confidence interval for \\(\\mu_x-\\mu_y\\) when both population variances are known.",
    fields: [{name:"nx",label:"n_x",value:50,min:2,step:1},{name:"xbar",label:"x-bar",value:3000,step:1},{name:"sigma2x",label:"sigma_x squared",value:100000,min:0.001,step:1},{name:"ny",label:"n_y",value:90,min:2,step:1},{name:"ybar",label:"y-bar",value:3050,step:1},{name:"sigma2y",label:"sigma_y squared",value:200000,min:0.001,step:1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001}],
    calc: (v) => { const z = normalInv(1 - v.alpha / 2); const diff = v.xbar - v.ybar; const se = Math.sqrt(v.sigma2x / v.nx + v.sigma2y / v.ny); return { main: `[${fmt(diff - z * se, 5)}, ${fmt(diff + z * se, 5)}]`, items: [{label:"estimate",value:fmt(diff,5)},{label:"critical",value:fmt(z,5)},{label:"standard error",value:fmt(se,5)}] }; }
  },
  {
    id: "ci-two-pooled", family: "Two populations", title: "Difference in means, equal variances",
    description: "Pooled-variance t interval for \\(\\mu_x-\\mu_y\\).",
    fields: [{name:"nx",label:"n_x",value:50,min:2,step:1},{name:"xbar",label:"x-bar",value:3000,step:1},{name:"s2x",label:"s_x squared",value:100000,min:0.001,step:1},{name:"ny",label:"n_y",value:90,min:2,step:1},{name:"ybar",label:"y-bar",value:3050,step:1},{name:"s2y",label:"s_y squared",value:200000,min:0.001,step:1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001}],
    calc: (v) => { const df = v.nx + v.ny - 2; const sp2 = ((v.nx-1)*v.s2x + (v.ny-1)*v.s2y) / df; const t = tInv(1 - v.alpha / 2, df); const diff = v.xbar - v.ybar; const se = Math.sqrt(sp2 * (1/v.nx + 1/v.ny)); return { main: `[${fmt(diff - t * se, 5)}, ${fmt(diff + t * se, 5)}]`, items: [{label:"df",value:df},{label:"pooled variance",value:fmt(sp2,5)},{label:"standard error",value:fmt(se,5)}] }; }
  },
  {
    id: "ci-two-welch", family: "Two populations", title: "Difference in means, unequal variances",
    description: "Welch t interval for \\(\\mu_x-\\mu_y\\).",
    fields: [{name:"nx",label:"n_x",value:50,min:2,step:1},{name:"xbar",label:"x-bar",value:3000,step:1},{name:"s2x",label:"s_x squared",value:100000,min:0.001,step:1},{name:"ny",label:"n_y",value:90,min:2,step:1},{name:"ybar",label:"y-bar",value:3050,step:1},{name:"s2y",label:"s_y squared",value:200000,min:0.001,step:1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001}],
    calc: (v) => { const a = v.s2x / v.nx, b = v.s2y / v.ny; const df = (a+b)**2 / (a*a/(v.nx-1) + b*b/(v.ny-1)); const t = tInv(1 - v.alpha / 2, df); const diff = v.xbar - v.ybar; const se = Math.sqrt(a+b); return { main: `[${fmt(diff - t * se, 5)}, ${fmt(diff + t * se, 5)}]`, items: [{label:"Welch df",value:fmt(df,3)},{label:"critical",value:fmt(t,5)},{label:"standard error",value:fmt(se,5)}] }; }
  },
  {
    id: "ci-two-prop", family: "Two populations", title: "Difference in proportions",
    description: "Large-sample interval for \\(p_x-p_y\\).",
    fields: [{name:"nx",label:"n_x",value:1000,min:2,step:1},{name:"phatx",label:"p-hat x",value:0.7,min:0,max:1,step:0.001},{name:"ny",label:"n_y",value:1200,min:2,step:1},{name:"phaty",label:"p-hat y",value:0.75,min:0,max:1,step:0.001},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001}],
    calc: (v) => { const z = normalInv(1 - v.alpha / 2); const diff = v.phatx - v.phaty; const se = Math.sqrt(v.phatx*(1-v.phatx)/v.nx + v.phaty*(1-v.phaty)/v.ny); return { main: `[${fmt(diff - z * se, 5)}, ${fmt(diff + z * se, 5)}]`, items: [{label:"estimate",value:fmt(diff,5)},{label:"critical",value:fmt(z,5)},{label:"standard error",value:fmt(se,5)}] }; }
  }
];

const altField = {name:"alt",label:"Alternative",type:"select",value:"greater",options:[{value:"greater",label:">"},{value:"less",label:"<"},{value:"two",label:"not equal"}]};
const htCases = [
  {id:"ht-mean-known",family:"One population",title:"Mean, known variance",description:"z test for a population mean.",fields:[{name:"n",label:"n",value:161,min:2,step:1},{name:"xbar",label:"x-bar",value:53,step:0.1},{name:"mu0",label:"mu_0",value:40,step:0.1},{name:"sigma2",label:"sigma squared",value:10000,min:0.001,step:1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001},altField],calc:(v)=>{const stat=(v.xbar-v.mu0)/Math.sqrt(v.sigma2/v.n); const pv=pValue(normalCdf(stat),v.alt); return {main: pv<=v.alpha?"Reject H0":"Fail to reject H0",items:[{label:"z statistic",value:fmt(stat,5)},{label:"p-value",value:fmt(pv,6)},{label:"alpha",value:fmt(v.alpha,4)}]};}},
  {id:"ht-mean-unknown",family:"One population",title:"Mean, unknown variance",description:"t test for a population mean.",fields:[{name:"n",label:"n",value:161,min:2,step:1},{name:"xbar",label:"x-bar",value:53,step:0.1},{name:"mu0",label:"mu_0",value:40,step:0.1},{name:"s2",label:"sample variance",value:10000,min:0.001,step:1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001},altField],calc:(v)=>{const df=v.n-1; const stat=(v.xbar-v.mu0)/Math.sqrt(v.s2/v.n); const pv=pValue(tCdf(stat,df),v.alt); return {main: pv<=v.alpha?"Reject H0":"Fail to reject H0",items:[{label:"t statistic",value:fmt(stat,5)},{label:"df",value:df},{label:"p-value",value:fmt(pv,6)}]};}},
  {id:"ht-prop",family:"One population",title:"Population proportion",description:"large-sample z test for a population proportion.",fields:[{name:"n",label:"n",value:8164,min:2,step:1},{name:"phat",label:"p-hat",value:0.5091,min:0,max:1,step:0.0001},{name:"p0",label:"p_0",value:0.5,min:0,max:1,step:0.001},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001},altField],calc:(v)=>{const stat=(v.phat-v.p0)/Math.sqrt(v.p0*(1-v.p0)/v.n); const pv=pValue(normalCdf(stat),v.alt); return {main: pv<=v.alpha?"Reject H0":"Fail to reject H0",items:[{label:"z statistic",value:fmt(stat,5)},{label:"p-value",value:fmt(pv,6)}]};}},
  {id:"ht-var",family:"One population",title:"Population variance",description:"chi-square test for \\(\\sigma^2\\).",fields:[{name:"n",label:"n",value:20,min:2,step:1},{name:"s2",label:"sample variance",value:100,min:0.001,step:1},{name:"sigma20",label:"sigma_0 squared",value:90,min:0.001,step:1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001},altField],calc:(v)=>{const df=v.n-1; const stat=df*v.s2/v.sigma20; const pv=pValue(chiCdf(stat,df),v.alt); return {main: pv<=v.alpha?"Reject H0":"Fail to reject H0",items:[{label:"chi-square statistic",value:fmt(stat,5)},{label:"df",value:df},{label:"p-value",value:fmt(pv,6)}]};}},
  {id:"ht-two-known",family:"Two populations",title:"Difference in means, known variances",description:"z test for \\(\\mu_x-\\mu_y\\).",fields:[{name:"nx",label:"n_x",value:25,min:2,step:1},{name:"xbar",label:"x-bar",value:2900,step:1},{name:"sigma2x",label:"sigma_x squared",value:100000,min:0.001,step:1},{name:"ny",label:"n_y",value:30,min:2,step:1},{name:"ybar",label:"y-bar",value:3050,step:1},{name:"sigma2y",label:"sigma_y squared",value:200000,min:0.001,step:1},{name:"d0",label:"null difference",value:0,step:0.1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001},altField],calc:(v)=>{const stat=((v.xbar-v.ybar)-v.d0)/Math.sqrt(v.sigma2x/v.nx+v.sigma2y/v.ny); const pv=pValue(normalCdf(stat),v.alt); return {main: pv<=v.alpha?"Reject H0":"Fail to reject H0",items:[{label:"z statistic",value:fmt(stat,5)},{label:"p-value",value:fmt(pv,6)}]};}},
  {id:"ht-two-prop",family:"Two populations",title:"Difference in proportions",description:"pooled z test for \\(p_x-p_y\\).",fields:[{name:"nx",label:"n_x",value:400,min:2,step:1},{name:"phatx",label:"p-hat x",value:0.8,min:0,max:1,step:0.001},{name:"ny",label:"n_y",value:60,min:2,step:1},{name:"phaty",label:"p-hat y",value:0.7,min:0,max:1,step:0.001},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001},altField],calc:(v)=>{const pooled=(v.phatx*v.nx+v.phaty*v.ny)/(v.nx+v.ny); const stat=(v.phatx-v.phaty)/Math.sqrt(pooled*(1-pooled)*(1/v.nx+1/v.ny)); const pv=pValue(normalCdf(stat),v.alt); return {main: pv<=v.alpha?"Reject H0":"Fail to reject H0",items:[{label:"z statistic",value:fmt(stat,5)},{label:"pooled p",value:fmt(pooled,5)},{label:"p-value",value:fmt(pv,6)}]};}},
  {id:"ht-two-var",family:"Two populations",title:"Ratio of variances",description:"F test for \\(\\sigma_x^2/\\sigma_y^2\\).",fields:[{name:"nx",label:"n_x",value:20,min:2,step:1},{name:"s2x",label:"s_x squared",value:100,min:0.001,step:1},{name:"ny",label:"n_y",value:30,min:2,step:1},{name:"s2y",label:"s_y squared",value:90,min:0.001,step:1},{name:"alpha",label:"alpha",value:0.05,min:0.001,max:0.5,step:0.001},altField],calc:(v)=>{const df1=v.nx-1, df2=v.ny-1; const stat=v.s2x/v.s2y; const pv=pValue(fDistCdf(stat,df1,df2),v.alt); return {main: pv<=v.alpha?"Reject H0":"Fail to reject H0",items:[{label:"F statistic",value:fmt(stat,5)},{label:"df",value:`${df1}, ${df2}`},{label:"p-value",value:fmt(pv,6)}]};}}
];

function initCaseCalculator(cases) {
  const list = $("#case-list");
  const controls = $("#calc-controls");
  const result = $("#calc-result");
  if (!list || !controls || !result) return;
  let active = cases[0];
  list.innerHTML = cases.map((item, index) => `<button type="button" data-case="${item.id}" class="${index === 0 ? "is-active" : ""}"><small>${item.family}</small>${item.title}</button>`).join("");
  function renderCase() {
    $("#calc-title").textContent = active.title;
    $("#calc-family").textContent = active.family;
    $("#calc-description").innerHTML = active.description;
    controls.innerHTML = caseControls(active.fields);
    result.innerHTML = resultHtml(active.calc(readValues(controls)));
    typesetMath($("#calc-description"));
    typesetMath(controls);
    typesetMath(result);
    controls.oninput = () => {
      result.innerHTML = resultHtml(active.calc(readValues(controls)));
      typesetMath(result);
    };
  }
  list.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-case]");
    if (!button) return;
    active = cases.find((item) => item.id === button.dataset.case) || active;
    $$("#case-list button").forEach((b) => b.classList.toggle("is-active", b === button));
    renderCase();
  });
  renderCase();
}

export function initConfidenceIntervals() {
  initCaseCalculator(ciCases);
}

export function initHypothesisTests() {
  initCaseCalculator(htCases);
}
