const modelCalculatorFuncs = {
  sqrt: { js: "Math.sqrt", label: "\\sqrt", name: "sqrt" },
  abs: { js: "Math.abs", label: "\\operatorname{abs}", name: "absolute value" },
  log: { js: "Math.log", label: "\\log", name: "log" },
  logbase: { js: "Math.log", label: "\\log", name: "log" }
};

const modelCalculatorConstants = {
  e: { js: "Math.E", label: "e" },
  pi: { js: "Math.PI", label: "\\pi" }
};

export function modelCalculatorAddToken(state, spec) {
  const [kind, value] = spec.split(":");
  if (kind === "var") insertValue(state, { type: "var", value, label: state.labels?.[value] || value });
  else if (kind === "const") insertValue(state, { type: "const", value, label: modelCalculatorConstants[value].label });
  else if (kind === "op") addOperator(state, value);
  else if (kind === "num") addNumber(state, value);
  else if (kind === "group") insertToken(state, { type: value === "(" ? "open" : "close", value, label: value });
  else if (kind === "func") addUnaryFunction(state, value);
}

export function modelCalculatorAddPower(state, fixedPower = null) {
  const needsBase = !hasLeftOperand(state);
  if (needsBase) insertToken(state, placeholder("base"));
  const baseCursor = state.cursor - 1;
  insertToken(state, { type: "op", value: "^", label: "^" });
  if (fixedPower === null) {
    insertToken(state, placeholder("n"));
    state.cursor = needsBase ? baseCursor : state.cursor - 1;
  } else {
    insertToken(state, { type: "number", value: String(fixedPower), label: String(fixedPower) });
    if (needsBase) state.cursor = baseCursor;
  }
}

export function modelCalculatorAddPowerExpression(state) {
  if (!hasLeftOperand(state)) {
    const start = state.cursor;
    insertTokens(state, [placeholder("a"), { type: "op", value: "^", label: "^" }, { type: "open", value: "(", label: "(" }, placeholder("b"), { type: "close", value: ")", label: ")" }]);
    state.cursor = start;
    return;
  }
  const start = state.cursor;
  insertTokens(state, [{ type: "op", value: "^", label: "^" }, { type: "open", value: "(", label: "(" }, placeholder("b"), { type: "close", value: ")", label: ")" }]);
  state.cursor = start + 2;
}

export function modelCalculatorAddLogBase(state) {
  const start = state.cursor;
  insertTokens(state, [
    { type: "func", value: "logbase", label: "\\log" },
    { type: "open", value: "(", label: "(" },
    placeholder("n"),
    { type: "comma", value: ",", label: "," },
    placeholder("x"),
    { type: "close", value: ")", label: ")" }
  ]);
  state.cursor = start + 2;
}

export function modelCalculatorAddAbs(state) {
  addUnaryFunction(state, "abs");
}

export function modelCalculatorMoveCursor(state, delta) {
  const placeholder = delta > 0 ? nextPlaceholder(state) : previousPlaceholder(state);
  if (placeholder >= 0) state.cursor = placeholder;
  else state.cursor = Math.max(0, Math.min(state.tokens.length, state.cursor + delta));
}

export function modelCalculatorBackspace(state) {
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

function addOperator(state, value) {
  const atCursor = state.tokens[state.cursor];
  if (atCursor?.type === "placeholder" && value === "-") {
    state.tokens.splice(state.cursor, 1, { type: "number", value: "-", label: "-" });
    state.cursor += 1;
    return;
  }
  insertToken(state, { type: "op", value, label: value === "*" ? "\\times" : value });
}

function addNumber(state, value) {
  const atCursor = state.tokens[state.cursor];
  if (atCursor?.type === "placeholder") {
    const index = state.cursor, number = value === "." ? "0." : value;
    state.tokens.splice(index, 1, { type: "number", value: number, label: number });
    state.cursor = index + 1;
    return;
  }
  const previous = state.tokens[state.cursor - 1];
  if (previous?.type === "number") {
    if (value === "." && previous.value.includes(".")) return;
    previous.value = previous.value === "-" && value === "." ? "-0." : previous.value + value;
    previous.label = previous.value;
    return;
  }
  insertToken(state, { type: "number", value: value === "." ? "0." : value, label: value === "." ? "0." : value });
}

function addUnaryFunction(state, value) {
  const func = { type: "func", value, label: modelCalculatorFuncs[value].label };
  const open = { type: "open", value: "(", label: "(" };
  const close = { type: "close", value: ")", label: ")" };
  if (state.cursor === state.tokens.length && hasLeftOperand(state)) {
    state.tokens = [func, open, ...state.tokens, close];
    state.cursor = state.tokens.length;
    return;
  }
  const start = state.cursor;
  if (state.tokens[start]?.type === "placeholder") {
    state.tokens.splice(start, 1, func, open, placeholder("x"), close);
  } else {
    insertTokens(state, [func, open, placeholder("x"), close]);
  }
  state.cursor = start + 2;
}

function insertValue(state, token) {
  if (state.tokens[state.cursor]?.type === "placeholder") {
    const index = state.cursor;
    state.tokens.splice(index, 1, token);
    state.cursor = index + 1;
    return;
  }
  insertToken(state, token);
}

function insertTokens(state, tokens) {
  state.tokens.splice(state.cursor, 0, ...tokens);
  state.cursor += tokens.length;
}

function insertToken(state, token) {
  insertTokens(state, [token]);
}

function placeholder(label) {
  return { type: "placeholder", value: "", label };
}

function hasLeftOperand(state) {
  const left = state.tokens[state.cursor - 1];
  return left && ["var", "const", "number", "close"].includes(left.type);
}

function nextPlaceholder(state) {
  return state.tokens.findIndex((token, index) => index > state.cursor && token.type === "placeholder");
}

function previousPlaceholder(state) {
  for (let index = state.cursor - 1; index >= 0; index -= 1) {
    if (state.tokens[index].type === "placeholder") return index;
  }
  return -1;
}

if (typeof window !== "undefined") {
  window.modelCalculatorTokenApi = {
    addAbs: modelCalculatorAddAbs,
    addLogBase: modelCalculatorAddLogBase,
    addPower: modelCalculatorAddPower,
    addPowerExpression: modelCalculatorAddPowerExpression,
    addToken: modelCalculatorAddToken,
    backspace: modelCalculatorBackspace,
    moveCursor: modelCalculatorMoveCursor,
  };
}
