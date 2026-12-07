export type TokenKind =
  | "comment" | "doc" | "string" | "variable" | "number" | "keyword" | "constant"
  | "module" | "function" | "operator" | "punct" | "ident" | "space" | "shebang" | "section" | "key" | "option";

export interface Token { kind: TokenKind; text: string; }

// ───────────── Z# ─────────────

export const KEYWORDS: ReadonlySet<string> = new Set([
  "func", "function", "return", "if", "elseif", "else", "switch", "case", "default", "match",
  "for", "foreach", "while", "do", "break", "continue", "as", "import", "namespace", "extern",
  "class", "interface", "trait", "extends", "implements", "new", "public", "private", "protected",
  "static", "abstract", "const", "try", "catch", "finally", "throw", "using", "await", "echo",
  "necho", "eecho", "and", "or", "xor", "instanceof", "fn",
]);
export const CONSTANTS: ReadonlySet<string> = new Set(["true", "false", "null"]);
export const MODULES: ReadonlySet<string> = new Set([
  "System", "Math", "File", "Directory", "Process", "Task", "Channel", "Socket", "Std", "Workspace",
]);

const OPERATORS = [
  "===", "!==", "??=", "...", "<<=", ">>=", "**=", "==", "!=", "<=", ">=", "&&", "||", "??", "->", "=>",
  "++", "--", "+=", "-=", "*=", "/=", ".=", "%=", "<<", ">>", "**", "+", "-", "*", "/", "%", "=", "<", ">",
  "!", "&", "|", "^", "~", "?", ":", ".",
];

const isDigit = (c: string): boolean => c >= "0" && c <= "9";
const isIdStart = (c: string): boolean => (c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || c === "_" || c > "\u007f";
const isIdPart = (c: string): boolean => isIdStart(c) || isDigit(c);

export function tokenize(src: string): Token[] {
  const out: Token[] = [];
  const n = src.length;
  let i = 0;
  const push = (kind: TokenKind, text: string): void => { out.push({ kind, text }); };

  if (src.startsWith("#!")) {
    const e = src.indexOf("\n");
    const end = e < 0 ? n : e;
    push("shebang", src.slice(0, end));
    i = end;
  }
  while (i < n) {
    const c = src[i] as string;
    if (c === " " || c === "\t" || c === "\n" || c === "\r") {
      let j = i + 1;
      while (j < n && " \t\n\r".includes(src[j] as string)) j++;
      push("space", src.slice(i, j)); i = j; continue;
    }
    if (c === "#") {
      if (src.startsWith("#(", i)) {
        const e = src.indexOf(")#", i + 2);
        const end = e < 0 ? n : e + 2;
        push("comment", src.slice(i, end)); i = end; continue;
      }
      if (src.startsWith("##", i)) {
        const e = src.indexOf("##", i + 2);
        const end = e < 0 ? n : e + 2;
        push("doc", src.slice(i, end)); i = end; continue;
      }
      let j = i;
      while (j < n && src[j] !== "\n") j++;
      push("comment", src.slice(i, j)); i = j; continue;
    }
    if (c === "\"" || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (src[j] === "\\" && j + 1 < n) j++; j++; }
      j = Math.min(n, j + 1);
      push("string", src.slice(i, j)); i = j; continue;
    }
    if (c === "$" && i + 1 < n && isIdStart(src[i + 1] as string)) {
      let j = i + 1;
      while (j < n && isIdPart(src[j] as string)) j++;
      push("variable", src.slice(i, j)); i = j; continue;
    }
    if (isDigit(c)) {
      let j = i + 1;
      if (c === "0" && /[xXbBoO]/.test(src[j] ?? "")) { j++; while (j < n && /[0-9a-fA-F_]/.test(src[j] as string)) j++; }
      else {
        while (j < n && (isDigit(src[j] as string) || src[j] === "_")) j++;
        if (src[j] === "." && isDigit(src[j + 1] ?? "")) { j++; while (j < n && (isDigit(src[j] as string) || src[j] === "_")) j++; }
        if (/[eE]/.test(src[j] ?? "") && /[0-9+-]/.test(src[j + 1] ?? "")) { j += 2; while (j < n && isDigit(src[j] as string)) j++; }
      }
      push("number", src.slice(i, j)); i = j; continue;
    }
    if (isIdStart(c)) {
      let j = i + 1;
      while (j < n && isIdPart(src[j] as string)) j++;
      const word = src.slice(i, j);
      let k = j;
      while (k < n && (src[k] === " " || src[k] === "\t")) k++;
      const prev = out.filter((t) => t.kind !== "space").at(-1);
      const afterFunc = prev?.kind === "keyword" && (prev.text === "func" || prev.text === "function" || prev.text === "class" || prev.text === "interface");
      if (KEYWORDS.has(word)) push("keyword", word);
      else if (CONSTANTS.has(word)) push("constant", word);
      else if (MODULES.has(word) || (/^[A-Z]/.test(word) && src[k] === "." && prev?.text !== "->")) push("module", word);
      else if (src[k] === "(" || afterFunc) push("function", word);
      else push("ident", word);
      i = j; continue;
    }
    const op = OPERATORS.find((o) => src.startsWith(o, i));
    if (op !== undefined) { push("operator", op); i += op.length; continue; }
    push("punct", c); i++;
  }
  return out;
}

// ───────────── pliki jednostek (INI) ─────────────

/** Linie: `[Sekcja]`, `Klucz=wartość`, komentarze `#`/`;`. Specyfikatory `%i` w wartości są wyróżniane jako zmienne. */
export function tokenizeIni(src: string): Token[] {
  const out: Token[] = [];
  const lines = src.split("\n");
  lines.forEach((line, idx) => {
    const nl = idx < lines.length - 1 ? "\n" : "";
    const lead = /^\s*/.exec(line)?.[0] ?? "";
    const body = line.slice(lead.length);
    if (lead) out.push({ kind: "space", text: lead });
    if (body === "") { /* pusta linia */ }
    else if (body.startsWith("#") || body.startsWith(";")) out.push({ kind: "comment", text: body });
    else if (/^\[[^\]]*\]\s*$/.test(body)) out.push({ kind: "section", text: body });
    else {
      const eq = body.indexOf("=");
      if (eq > 0 && /^[A-Za-z0-9_.@-]+\s*$/.test(body.slice(0, eq))) {
        const key = body.slice(0, eq);
        const keyTrim = key.replace(/\s+$/, "");
        out.push({ kind: "key", text: keyTrim });
        if (key.length > keyTrim.length) out.push({ kind: "space", text: key.slice(keyTrim.length) });
        out.push({ kind: "operator", text: "=" });
        for (const part of body.slice(eq + 1).split(/(%[a-zA-Z%]|\$\{?[A-Za-z_][A-Za-z0-9_]*\}?)/)) {
          if (part === "") continue;
          out.push({ kind: /^(%[a-zA-Z%]|\$)/.test(part) ? "variable" : "ident", text: part });
        }
      } else out.push({ kind: "ident", text: body });
    }
    if (nl) out.push({ kind: "space", text: nl });
  });
  return out;
}

// ───────────── powłoka ─────────────

export function tokenizeShell(src: string): Token[] {
  const out: Token[] = [];
  const n = src.length;
  let i = 0;
  let atLineStart = true;
  const push = (kind: TokenKind, text: string): void => { out.push({ kind, text }); };
  while (i < n) {
    const c = src[i] as string;
    if (c === "\n") { push("space", c); i++; atLineStart = true; continue; }
    if (c === " " || c === "\t" || c === "\r") {
      let j = i + 1;
      while (j < n && (src[j] === " " || src[j] === "\t" || src[j] === "\r")) j++;
      push("space", src.slice(i, j)); i = j; continue;
    }
    if (c === "#" && (atLineStart || /\s/.test(src[i - 1] ?? " "))) {
      let j = i;
      while (j < n && src[j] !== "\n") j++;
      push("comment", src.slice(i, j)); i = j; continue;
    }
    if (c === "\"" || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (c === "\"" && src[j] === "\\" && j + 1 < n) j++; j++; }
      j = Math.min(n, j + 1);
      push("string", src.slice(i, j)); i = j; atLineStart = false; continue;
    }
    if (c === "$") {
      const m = /^\$(\{[^}]*\}|[A-Za-z_][A-Za-z0-9_]*|[0-9@#?!$*-])/.exec(src.slice(i));
      if (m) { push("variable", m[0]); i += m[0].length; atLineStart = false; continue; }
    }
    if (c === "-" && /[\s]/.test(src[i - 1] ?? " ") && /[-A-Za-z]/.test(src[i + 1] ?? "")) {
      let j = i + 1;
      while (j < n && /[-A-Za-z0-9_=.,:/]/.test(src[j] as string)) j++;
      push("option", src.slice(i, j)); i = j; atLineStart = false; continue;
    }
    if (atLineStart && /[A-Za-z_./]/.test(c)) {
      let j = i;
      while (j < n && /[^\s;|&<>()]/.test(src[j] as string)) j++;
      push("function", src.slice(i, j)); i = j; atLineStart = false; continue;
    }
    if (/[|&;<>()]/.test(c)) { push("operator", c); i++; atLineStart = c === "|" || c === ";" || c === "&" || c === "("; continue; }
    let j = i + 1;
    while (j < n && /[^\s"'$|&;<>()#]/.test(src[j] as string)) j++;
    push("ident", src.slice(i, j)); i = j; atLineStart = false;
  }
  return out;
}

// ───────────── wspólne ─────────────

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function render(tokens: Token[]): string {
  return tokens
    .map((t) => (t.kind === "space" || t.kind === "punct" || t.kind === "ident" ? escapeHtml(t.text) : `<span class="tok-${t.kind}">${escapeHtml(t.text)}</span>`))
    .join("");
}

/** Kod Z# → HTML (`<span class="tok-…">`); wejście jest zawsze escapowane. */
export function highlightHtml(src: string): string { return render(tokenize(src)); }
export function highlightIniHtml(src: string): string { return render(tokenizeIni(src)); }
export function highlightShellHtml(src: string): string { return render(tokenizeShell(src)); }

/** Wybór kolorowania po etykiecie bloku kodu (```ini, ```sh, ```zsharp...). Nieznane → zwykły tekst. */
export function highlightFor(lang: string, src: string): string {
  switch (lang.toLowerCase()) {
    case "zsharp": case "zs": case "z#": case "php": return highlightHtml(src);
    case "ini": case "unit": case "service": case "socket": case "timer": case "target": case "conf": return highlightIniHtml(src);
    case "sh": case "bash": case "shell": case "console": return highlightShellHtml(src);
    default: return escapeHtml(src);
  }
}
