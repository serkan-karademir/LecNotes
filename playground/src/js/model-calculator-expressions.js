const modelCalculatorExpressionFuncs = {
  sqrt: { js: "Math.sqrt", label: "\\sqrt", name: "sqrt" },
  abs: { js: "Math.abs", label: "\\operatorname{abs}", name: "absolute value" },
  log: { js: "Math.log", label: "\\log", name: "log" },
  logbase: { js: "Math.log", label: "\\log", name: "log" }
};

const modelCalculatorExpressionConstants = {
  e: { js: "Math.E", label: "e" },
  pi: { js: "Math.PI", label: "\\pi" }
};

const mcExprNumDef = "const mcNum = (value) => (value === null || value === undefined || value === '' || value === '*') ? NaN : Number(value);";

export function modelCalculatorValidateTerm(tokens, rows, terms) {
  if (!tokens.length) return mcExprFail("Build a term before adding it.");
  const syntax = mcExprValidateSyntax(tokens);
  if (!syntax.ok) return syntax;
  const latex = modelCalculatorTokensToLatex(tokens);
  if (terms.some((term) => term.latex === latex)) return mcExprFail("This term is already in the model.");
  const expr = modelCalculatorJsExpression(tokens);
  try {
    const fn = Function("row", `${mcExprNumDef} return ${expr};`);
    const usable = rows.filter((row) => Number.isFinite(fn(row))).length;
    if (!usable) return mcExprFail("This term has no complete numeric observations.");
  } catch {
    return mcExprFail("This term cannot be evaluated.");
  }
  return { ok: true };
}

export function modelCalculatorJsExpression(tokens) {
  return mcExprJsRange(tokens, 0, tokens.length);
}

export function modelCalculatorTokensToLatex(tokens, cursor = null) {
  const latex = mcExprLatexRange(tokens, 0, tokens.length, cursor).trim();
  return latex || "\\;\\vert\\;";
}

export function modelCalculatorTokensContainVar(tokens, key) {
  return tokens.some((token) => token.type === "var" && token.value === key);
}

function mcExprValidateSyntax(tokens) {
  let depth = 0, prev = null;
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.type === "placeholder") return mcExprFail("Fill every placeholder before adding the term.");
    if (token.type === "number" && !Number.isFinite(Number(token.value))) return mcExprFail("Finish the number before adding the term.");
    if (token.type === "comma") {
      if (!mcExprCommaBelongsToLogBase(tokens, index)) return mcExprFail("Commas are only valid inside log base expressions.");
      if (depth === 0 || !prev || ["op", "open", "comma", "func"].includes(prev.type)) return mcExprFail("The log base expression is incomplete.");
    } else if (token.type === "open") {
      if (prev && ["var", "const", "number", "close"].includes(prev.type)) return mcExprFail("Add an operation before opening a parenthesis.");
      depth += 1;
    } else if (token.type === "close") {
      if (!prev || ["op", "open", "comma", "func"].includes(prev.type)) return mcExprFail("Close the parenthesis after a complete expression.");
      depth -= 1;
      if (depth < 0) return mcExprFail("There is an extra closing parenthesis.");
    } else if (token.type === "op" && token.value === "^" && mcExprHasPriorExponent(tokens, index)) return mcExprFail("Double exponent: use parentheses to clarify.");
    else if (token.type === "op" && (!prev || ["op", "open", "comma", "func"].includes(prev.type))) return mcExprFail("An operation needs a term on its left.");
    else if (["var", "const", "number"].includes(token.type) && prev && ["var", "const", "number", "close"].includes(prev.type)) return mcExprFail("Add an operation between adjacent terms.");
    else if (token.type === "func" && prev && ["var", "const", "number", "close"].includes(prev.type)) return mcExprFail(`Add an operation before ${modelCalculatorExpressionFuncs[token.value].name}.`);
    else if (token.type === "func" && token.value !== "logbase" && !mcExprParseUnary(tokens, index)) return mcExprFail(`${modelCalculatorExpressionFuncs[token.value].name} needs parentheses.`);
    else if (token.type === "func" && token.value === "logbase" && !mcExprParseLogBase(tokens, index)) return mcExprFail("The log base expression is incomplete.");
    prev = token;
  }
  if (depth !== 0) return mcExprFail("Parentheses are not balanced.");
  if (!prev || ["op", "open", "comma", "func"].includes(prev.type)) return mcExprFail("The term is incomplete.");
  return { ok: true };
}

function mcExprJsRange(tokens, start, end) {
  const out = [];
  for (let i = start; i < end; i += 1) {
    const token = tokens[i];
    const parsed = token.type === "func" && token.value === "logbase" ? mcExprParseLogBase(tokens, i) : null;
    if (parsed) {
      out.push(`(Math.log(${mcExprJsRange(tokens, parsed.argStart, parsed.argEnd)}) / Math.log(${mcExprJsRange(tokens, parsed.baseStart, parsed.baseEnd)}))`);
      i = parsed.end;
    } else if (token.type === "var") out.push(`mcNum(row[${JSON.stringify(token.value)}])`);
    else if (token.type === "const") out.push(modelCalculatorExpressionConstants[token.value].js);
    else if (token.type === "number") out.push(token.value);
    else if (token.type === "op") out.push(token.value === "^" ? "**" : token.value);
    else if (token.type === "func") out.push(modelCalculatorExpressionFuncs[token.value].js);
    else out.push(token.value);
  }
  return out.join(" ");
}

function mcExprLatexRange(tokens, start, end, cursor = null) {
  const out = [];
  for (let i = start; i < end; i += 1) {
    if (cursor === i) out.push(mcExprCursorLatex());
    const token = tokens[i];
    const logBase = token.type === "func" && token.value === "logbase" ? mcExprParseLogBase(tokens, i) : null;
    const unary = token.type === "func" && token.value !== "logbase" ? mcExprParseUnary(tokens, i) : null;
    if (logBase) {
      out.push(`\\log_{${mcExprLatexRange(tokens, logBase.baseStart, logBase.baseEnd, cursor)}}(${mcExprLatexRange(tokens, logBase.argStart, logBase.argEnd, cursor)})`);
      i = logBase.end;
    } else if (unary) {
      out.push(mcExprUnaryLatex(token.value, mcExprLatexRange(tokens, unary.argStart, unary.argEnd, cursor)));
      i = unary.end;
    } else if (token.type === "op" && token.value === "^") {
      if (mcExprHasPriorExponent(tokens, i)) out.push("{}");
      const power = mcExprExponentLatex(tokens, i + 1, end, cursor);
      out.push(`^{${power.text}}`);
      i = power.end;
    } else out.push(mcExprTokenLatex(token, tokens[i + 1]));
  }
  if (cursor === end) out.push(mcExprCursorLatex());
  return out.join(" ");
}

function mcExprTokenLatex(token, next = null) {
  if (token.type === "placeholder") return mcExprPlaceholderLatex(token.label);
  if (token.type === "var" && next?.type === "op" && next.value === "^" && token.label.includes("_")) return `(${token.label})`;
  if (token.type === "var" || token.type === "const" || token.type === "number") return token.label;
  if (token.type === "op" && token.value === "*") return "\\times";
  if (token.type === "op" && token.value === "/") return "\\div";
  if (token.type === "func") return modelCalculatorExpressionFuncs[token.value].label;
  return token.label || token.value;
}

function mcExprCursorLatex() {
  return "\\class{mccursor}{\\vert}";
}

function mcExprPlaceholderLatex(label) {
  const width = label === "base" ? "xx" : "x";
  return `\\class{mcplaceholder}{\\phantom{${width}}}`;
}

function mcExprExponentLatex(tokens, start, end, cursor) {
  if (start >= end) return { text: "\\square", end: start - 1 };
  if (tokens[start].type === "open") {
    const close = mcExprFindClose(tokens, start);
    if (close > start) return { text: mcExprLatexRange(tokens, start + 1, close, innerCursor(cursor, start + 1, close)), end: close };
  }
  return { text: mcExprLatexRange(tokens, start, start + 1, innerCursor(cursor, start, start + 1)), end: start };
}

function innerCursor(cursor, start, end) {
  return cursor >= start && cursor < end ? cursor : null;
}

function mcExprUnaryLatex(name, inner) {
  if (name === "sqrt") return `\\sqrt{${inner}}`;
  if (name === "abs") return `\\lvert ${inner} \\rvert`;
  return `\\log(${inner})`;
}

function mcExprParseUnary(tokens, index) {
  if (tokens[index + 1]?.type !== "open") return null;
  const close = mcExprFindClose(tokens, index + 1);
  return close > index ? { argStart: index + 2, argEnd: close, end: close } : null;
}

function mcExprParseLogBase(tokens, index) {
  const unary = mcExprParseUnary(tokens, index);
  if (!unary) return null;
  const comma = mcExprFindComma(tokens, unary.argStart, unary.argEnd);
  return comma < 0 ? null : { baseStart: unary.argStart, baseEnd: comma, argStart: comma + 1, argEnd: unary.argEnd, end: unary.end };
}

function mcExprFindClose(tokens, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < tokens.length; i += 1) {
    if (tokens[i].type === "open") depth += 1;
    if (tokens[i].type === "close") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function mcExprFindOpen(tokens, closeIndex) {
  let depth = 0;
  for (let i = closeIndex; i >= 0; i -= 1) {
    if (tokens[i].type === "close") depth += 1;
    if (tokens[i].type === "open") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function mcExprFindComma(tokens, start, end) {
  let depth = 0;
  for (let i = start; i < end; i += 1) {
    if (tokens[i].type === "open") depth += 1;
    if (tokens[i].type === "close") depth -= 1;
    if (tokens[i].type === "comma" && depth === 0) return i;
  }
  return -1;
}

function mcExprCommaBelongsToLogBase(tokens, index) {
  const open = mcExprFindContainingOpen(tokens, index);
  if (open <= 0 || tokens[open - 1]?.type !== "func" || tokens[open - 1].value !== "logbase") return false;
  const close = mcExprFindClose(tokens, open);
  return close > open && mcExprTopLevelCommaCount(tokens, open + 1, close) === 1;
}

function mcExprFindContainingOpen(tokens, index) {
  const stack = [];
  for (let i = 0; i < index; i += 1) {
    if (tokens[i].type === "open") stack.push(i);
    if (tokens[i].type === "close") stack.pop();
  }
  return stack.length ? stack[stack.length - 1] : -1;
}

function mcExprTopLevelCommaCount(tokens, start, end) {
  let depth = 0, count = 0;
  for (let i = start; i < end; i += 1) {
    if (tokens[i].type === "open") depth += 1;
    if (tokens[i].type === "close") depth -= 1;
    if (tokens[i].type === "comma" && depth === 0) count += 1;
  }
  return count;
}

function mcExprHasPriorExponent(tokens, index) {
  const previous = tokens[index - 1];
  if (!previous) return false;
  if (previous.type === "close") {
    const open = mcExprFindOpen(tokens, index - 1);
    return tokens[open - 1]?.type === "op" && tokens[open - 1].value === "^";
  }
  return tokens[index - 2]?.type === "op" && tokens[index - 2].value === "^";
}

function mcExprFail(message) {
  return { ok: false, message };
}

if (typeof window !== "undefined") {
  window.modelCalculatorExpressionApi = {
    jsExpression: modelCalculatorJsExpression,
    tokensContainVar: modelCalculatorTokensContainVar,
    tokensToLatex: modelCalculatorTokensToLatex,
    validateTerm: modelCalculatorValidateTerm,
  };
}
