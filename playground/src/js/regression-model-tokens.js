const regressionTokenLabels = { c: "c", x_1: "x_1", x_2: "x_2" };
const regressionFuncs = {
  log: { js: "Math.log", label: "\\log" },
  sqrt: { js: "Math.sqrt", label: "\\sqrt" },
  abs: { js: "Math.abs", label: "\\operatorname{abs}" }
};

export function regressionAddToken(state, spec) {
  const [kind, value] = spec.split(":");
  if (kind === "var") regressionInsertToken(state, { type: "var", value, label: state.labels?.[value] || regressionTokenLabels[value] || value });
  else if (kind === "op") regressionAddOperator(state, value);
  else if (kind === "num") regressionAddNumber(state, value);
  else if (kind === "group") regressionInsertToken(state, { type: value === "(" ? "open" : "close", value, label: value });
  else if (kind === "func") regressionInsertTokens(state, [{ type: "func", value, label: regressionFuncs[value].label }, { type: "open", value: "(", label: "(" }]);
}

export function regressionAddPower(state, fixedPower = null) {
  regressionInsertToken(state, { type: "op", value: "^", label: "^" });
  if (fixedPower !== null) {
    regressionInsertToken(state, { type: "number", value: String(fixedPower), label: String(fixedPower) });
    return;
  }
  regressionInsertToken(state, { type: "placeholder", value: "", label: "\\square" });
  state.cursor -= 1;
}

export function regressionMoveCursor(state, delta) {
  state.cursor = Math.max(0, Math.min(state.tokens.length, state.cursor + delta));
}

export function regressionBackspace(state) {
  if (state.cursor === 0) return;
  const previous = state.tokens[state.cursor - 1];
  if (previous.type === "number" && previous.value.length > 1) {
    previous.value = previous.value.slice(0, -1);
    previous.label = previous.value;
    return;
  }
  state.tokens.splice(state.cursor - 1, 1);
  state.cursor -= 1;
}

export function regressionValidateTerm(tokens, rows, terms) {
  if (!tokens.length) return regressionFail("Build a term before adding it.");
  const syntax = regressionValidateSyntax(tokens);
  if (!syntax.ok) return syntax;
  const latex = regressionTokensToLatex(tokens);
  if (terms.some((term) => term.latex === latex)) return regressionFail("This term is already in the model.");
  const expr = regressionJsExpression(tokens);
  try {
    const fn = Function("row", `return ${expr};`);
    for (const row of rows) if (!Number.isFinite(fn(row))) return regressionFail("This term is undefined for at least one observation.");
  } catch {
    return regressionFail("This term cannot be evaluated.");
  }
  return { ok: true };
}

export function regressionJsExpression(tokens) {
  return tokens.map((token, index) => {
    if (token.type === "var") return `row.${token.value}`;
    if (token.type === "number") return tokens[index - 1]?.value === "^" ? `(${token.value})` : token.value;
    if (token.type === "op") return token.value === "^" ? "**" : token.value;
    if (token.type === "func") return regressionFuncs[token.value].js;
    return token.value;
  }).join(" ");
}

export function regressionTokensToLatex(tokens, cursor = null) {
  const out = [], openStack = [];
  let exponentNext = false;
  tokens.forEach((token, index) => {
    if (cursor === index) out.push("\\;\\vert\\;");
    if (token.type === "op" && token.value === "^") {
      out.push("^{");
      exponentNext = true;
      return;
    }
    regressionAppendTokenLatex(out, openStack, tokens, token, index);
    if (exponentNext && !["func", "open"].includes(token.type)) {
      out.push("}");
      exponentNext = false;
    }
  });
  if (cursor === tokens.length) out.push("\\;\\vert\\;");
  if (exponentNext) out.push("\\square}");
  while (openStack.length) regressionAppendClose(out, openStack.pop());
  return out.join(" ") || "\\;\\vert\\;";
}

function regressionAddOperator(state, value) {
  const atCursor = state.tokens[state.cursor];
  if (atCursor?.type === "placeholder" && value === "-") {
    state.tokens.splice(state.cursor, 1, { type: "number", value: "-", label: "-" });
    state.cursor += 1;
    return;
  }
  regressionInsertToken(state, { type: "op", value, label: value === "*" ? "\\times" : value });
}

function regressionAddNumber(state, value) {
  const atCursor = state.tokens[state.cursor];
  if (atCursor?.type === "placeholder") {
    const number = value === "." ? "0." : value;
    state.tokens.splice(state.cursor, 1, { type: "number", value: number, label: number });
    state.cursor += 1;
    return;
  }
  const previous = state.tokens[state.cursor - 1];
  if (previous?.type === "number") {
    if (value === "." && previous.value.includes(".")) return;
    previous.value = previous.value === "-" && value === "." ? "-0." : previous.value + value;
    previous.label = previous.value;
    return;
  }
  const number = value === "." ? "0." : value;
  regressionInsertToken(state, { type: "number", value: number, label: number });
}

function regressionInsertTokens(state, tokens) {
  state.tokens.splice(state.cursor, 0, ...tokens);
  state.cursor += tokens.length;
}

function regressionInsertToken(state, token) {
  regressionInsertTokens(state, [token]);
}

function regressionValidateSyntax(tokens) {
  let depth = 0, prev = null;
  for (const token of tokens) {
    if (token.type === "placeholder") return regressionFail("Choose a number for the exponent.");
    if (token.type === "number" && !Number.isFinite(Number(token.value))) return regressionFail("Finish the number before adding the term.");
    if (token.type === "open") {
      if (prev && ["var", "number", "close"].includes(prev.type)) return regressionFail("Add an operation before opening a parenthesis.");
      depth += 1;
    }
    if (token.type === "close") {
      if (!prev || ["op", "open", "func"].includes(prev.type)) return regressionFail("Close the parenthesis after a complete expression.");
      depth -= 1;
      if (depth < 0) return regressionFail("There is an extra closing parenthesis.");
    }
    if (token.type === "op" && (!prev || ["op", "open", "func"].includes(prev.type))) return regressionFail("An operation needs a term on its left.");
    if (["var", "number"].includes(token.type) && prev && ["var", "number", "close"].includes(prev.type)) return regressionFail("Add an operation between adjacent terms.");
    if (token.type === "func" && prev && ["var", "number", "close"].includes(prev.type)) return regressionFail("Add an operation before log.");
    prev = token;
  }
  if (depth !== 0) return regressionFail("Parentheses are not balanced.");
  if (!prev || ["op", "open", "func"].includes(prev.type)) return regressionFail("The term is incomplete.");
  return { ok: true };
}

function regressionAppendTokenLatex(out, openStack, tokens, token, index) {
  if (token.type === "var") out.push(token.value);
  else if (token.type === "number" || token.type === "placeholder") out.push(token.label);
  else if (token.type === "op" && token.value === "*") out.push("\\times");
  else if (token.type === "op" && token.value === "%") out.push("\\bmod");
  else if (token.type === "op") out.push(token.value);
  else if (token.type === "func") out.push(token.label);
  else if (token.type === "open") regressionAppendOpen(out, openStack, tokens[index - 1]?.value);
  else if (token.type === "close") regressionAppendClose(out, openStack.pop());
}

function regressionAppendOpen(out, openStack, func) {
  openStack.push(func || "group");
  if (func === "sqrt") out[out.length - 1] = "\\sqrt{";
  else if (func === "abs") out[out.length - 1] = "\\lvert";
  else out.push("(");
}

function regressionAppendClose(out, opener) {
  if (opener === "sqrt") out.push("}");
  else if (opener === "abs") out.push("\\rvert");
  else out.push(")");
}

function regressionFail(message) {
  return { ok: false, message };
}
