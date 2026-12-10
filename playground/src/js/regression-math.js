export function computeRegressionModel(rows, terms, dependentKey = "y", dependentLabel = dependentKey, dependentExpr = "") {
  if (!terms.length) return { status: "empty", terms, n: rows.length, dependentKey, dependentLabel, dependentExpr };
  const labels = terms.map((term) => term.latex);
  const evaluatedRows = rows.map((row, index) => ({
    index: index + 1,
    y: dependentExpr ? evaluateExpression(row, dependentExpr) : mcNum(row[dependentKey]),
    x: terms.map((term) => evaluateTerm(row, term))
  }));
  const finiteDependentCount = evaluatedRows.filter((row) => Number.isFinite(row.y)).length;
  const evaluated = evaluatedRows.filter((row) => Number.isFinite(row.y) && row.x.every(Number.isFinite));
  const y = evaluated.map((row) => row.y);
  const rowNumbers = evaluated.map((row) => row.index);
  if (!y.length) {
    const message = finiteDependentCount ? "No observations are complete for this model." : "Choose a numeric dependent variable.";
    return { status: "invalid", message, terms, labels, y, dependentKey, dependentLabel, dependentExpr };
  }
  const X = evaluated.map((row) => row.x);
  const Xt = transpose(X);
  const XtX = matMul(Xt, X);
  const invXtX = inverse(XtX);
  const Xty = matVec(Xt, y);
  if (!invXtX) return { status: "singular", message: "X'X is singular. Remove a duplicate or collinear term.", terms, labels, rowNumbers, X, Xt, XtX, Xty, y, dependentKey, dependentLabel, dependentExpr };
  const b = matVec(invXtX, Xty);
  const yhat = X.map((row) => dot(row, b));
  const e = y.map((value, index) => value - yhat[index]);
  const sse = dot(e, e);
  const df = y.length - terms.length;
  if (df <= 0) return { status: "df", message: "The model has no residual degrees of freedom.", terms, labels, rowNumbers, X, Xt, XtX, invXtX, Xty, b, y, yhat, e, sse, df, dependentKey, dependentLabel, dependentExpr };
  const sigmasqhat = sse / df;
  const covb = invXtX.map((row) => row.map((value) => value * sigmasqhat));
  const seb = covb.map((row, index) => Math.sqrt(Math.max(row[index], 0)));
  const tb = b.map((value, index) => value / seb[index]);
  const ybar = y.reduce((sum, value) => sum + value, 0) / y.length;
  const tss = y.reduce((sum, value) => sum + (value - ybar) ** 2, 0);
  const r2 = tss > 0 ? 1 - sse / tss : NaN;
  const modelDf = Math.max(terms.length - hasIntercept(labels), 0);
  const f = modelDf > 0 ? ((tss - sse) / modelDf) / sigmasqhat : NaN;
  return { status: "ok", terms, labels, rowNumbers, X, Xt, XtX, invXtX, Xty, b, y, yhat, e, sse, df, sigmasqhat, covb, seb, tb, r2, f, dependentKey, dependentLabel, dependentExpr };
}

export function regressionBlocks(model) {
  const labels = (model.labels || []).map(mathLabel);
  const shared = [
    block("X", "\\(X\\)", model, () => withIndex(model.X, labels, model.rowNumbers)),
    block("XtX", "\\(X'X\\)", model, () => squareBlock(model.XtX, labels)),
    block("invXtX", "\\(\\operatorname{inv}(X'X)\\)", model, () => squareBlock(model.invXtX, labels)),
    block("Xty", "\\(X'y\\)", model, () => vectorBlock(model.Xty, labels, "\\(X'y\\)")),
    block("b", "b=inv(X'X)X'y", model, () => vectorBlock(model.b, betaLabels(model.labels), "b")),
    block("covb", "cov(b)", model, () => squareBlock(model.covb, betaLabels(model.labels))),
    block("seb", "se(b)", model, () => vectorBlock(model.seb, betaLabels(model.labels), "se")),
    block("tb", "t(b)", model, () => vectorBlock(model.tb, betaLabels(model.labels), "t")),
    block("yhat", "\\(\\hat{y}\\)", model, () => fittedBlock(model)),
    block("sigma", "\\(\\hat{\\sigma}^2\\)", model, () => [["\\(e'e\\)", model.sse], ["df", model.df], ["\\(\\hat{\\sigma}^2\\)", model.sigmasqhat]]),
  ];
  return shared;
}

function block(key, title, model, getMatrix) {
  const needsFit = !["X", "XtX", "Xty"].includes(key);
  const needsInverse = !["X", "XtX", "Xty"].includes(key);
  if (model.status === "empty") return { key, title, matrix: [["Add terms to the RHS to compute this output."]] };
  if (model.status === "invalid") return { key, title, matrix: [[model.message]] };
  if (needsInverse && ["singular", "df"].includes(model.status)) return { key, title, matrix: [[model.message]] };
  if (needsFit && model.status !== "ok") return { key, title, matrix: [[model.message]] };
  return { key, title, matrix: getMatrix() };
}

function evaluateTerm(row, term) {
  return Function("row", `${mcNumDef()} return ${term.expr};`)(row);
}

function evaluateExpression(row, expr) {
  return Function("row", `${mcNumDef()} return ${expr};`)(row);
}

function withIndex(matrix, labels, indexes = null) {
  return [["#", ...labels], ...matrix.map((row, index) => [indexes?.[index] || index + 1, ...row])];
}

function withLabels(matrix, rowLabels, colLabels) {
  return [["", ...colLabels], ...matrix.map((row, index) => [rowLabels[index], ...row])];
}

function squareBlock(matrix, labels) {
  return withLabels(matrix, labels, labels);
}

function vectorBlock(values, labels, title) {
  return [[title, "value"], ...values.map((value, index) => [labels[index], value])];
}

function fittedBlock(model) {
  return [["#", `\\(${model.dependentLabel || "y"}\\)`, "\\(\\hat{y}\\)", "e"], ...model.y.map((value, index) => [model.rowNumbers?.[index] || index + 1, value, model.yhat[index], model.e[index]])];
}

function rowNumbers(n) {
  return Array.from({ length: n }, (_, index) => index + 1);
}

function betaLabels(labels) {
  let slopeIndex = 1;
  return labels.map((label) => {
    if (isInterceptLabel(label)) return "\\(\\beta_{0}\\)";
    const item = `\\(\\beta_{${slopeIndex}}\\,${label}\\)`;
    slopeIndex += 1;
    return item;
  });
}

function mathLabel(label) {
  return `\\(${label}\\)`;
}

function hasIntercept(labels) {
  return labels.some(isInterceptLabel) ? 1 : 0;
}

function isInterceptLabel(label) {
  return ["c", "1", "constant"].includes(normalizeInterceptLabel(label));
}

function normalizeInterceptLabel(label) {
  return String(label || "").trim().replace(/^\\mathrm\{constant\}$/, "constant");
}

function transpose(matrix) {
  return matrix[0].map((_, col) => matrix.map((row) => row[col]));
}

function matMul(left, right) {
  const rightT = transpose(right);
  return left.map((row) => rightT.map((col) => dot(row, col)));
}

function matVec(matrix, vector) {
  return matrix.map((row) => dot(row, vector));
}

function dot(left, right) {
  return left.reduce((sum, value, index) => sum + value * right[index], 0);
}

function inverse(matrix) {
  const n = matrix.length;
  const work = matrix.map((row, index) => row.concat(identityRow(n, index)));
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(work[row][col]) > Math.abs(work[pivot][col])) pivot = row;
    }
    if (Math.abs(work[pivot][col]) < 1e-10) return null;
    [work[col], work[pivot]] = [work[pivot], work[col]];
    const divisor = work[col][col];
    work[col] = work[col].map((value) => value / divisor);
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue;
      const factor = work[row][col];
      work[row] = work[row].map((value, index) => value - factor * work[col][index]);
    }
  }
  return work.map((row) => row.slice(n));
}

function identityRow(n, oneAt) {
  return Array.from({ length: n }, (_, index) => index === oneAt ? 1 : 0);
}

function mcNum(value) {
  if (value === null || value === undefined || value === "" || value === "*") return NaN;
  return Number(value);
}

function mcNumDef() {
  return "const mcNum = (value) => (value === null || value === undefined || value === '' || value === '*') ? NaN : Number(value);";
}
