import { build } from "esbuild";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(root, "..");
const tmp = mkdtempSync(join(tmpdir(), "zd-site-test-"));
const entry = join(tmp, "entry.ts");
writeFileSync(entry, [
  `export * from ${JSON.stringify(join(root, "src/router.ts"))};`,
  `export * from ${JSON.stringify(join(root, "src/highlight.ts"))};`,
  `export * from ${JSON.stringify(join(root, "src/markdown.ts"))};`,
  `export * from ${JSON.stringify(join(root, "src/data.ts"))};`,
  `export { mdLinkToRoute } from ${JSON.stringify(join(root, "src/docs.ts"))};`,
].join("\n"));
const out = join(tmp, "entry.mjs");
await build({ entryPoints: [entry], outfile: out, bundle: true, format: "esm", platform: "node", logLevel: "silent" });
const m = await import(pathToFileURL(out).href);

let passed = 0;
const t = (name, fn) => { try { fn(); passed++; console.log("ok   " + name); } catch (e) { console.error("FAIL " + name + "\n  " + (e && e.message)); process.exitCode = 1; } };
const read = (p) => readFileSync(join(repo, p), "utf8");

t("router: trasy", () => {
  assert.deepEqual(m.parseRoute(""), { page: "home" });
  assert.deepEqual(m.parseRoute("#/docs/units#sekcja"), { page: "docs", doc: "units", anchor: "sekcja" });
  assert.deepEqual(m.parseRoute("#/reference/Restart"), { page: "reference", query: "Restart" });
  assert.deepEqual(m.parseRoute("#/cli/verify"), { page: "cli", command: "verify" });
  assert.deepEqual(m.parseRoute("#/examples/backup"), { page: "examples", example: "backup" });
  assert.deepEqual(m.parseRoute("#/nieznane"), { page: "home" });
  assert.equal(m.href({ page: "docs", doc: "units", anchor: null }), "#/docs/units");
  assert.equal(m.href({ page: "cli", command: "verify" }), "#/cli/verify");
});

t("kolorowanie: konkatenacja tokenów odtwarza wejście (Z#, INI, sh)", () => {
  const zs = 'extern "c" {\n    func getpid(): int;\n}\n$x = fn($a) => $a ** 2; # komentarz\nprintf("%s", 1.5e3);';
  assert.equal(m.tokenize(zs).map((x) => x.text).join(""), zs);
  for (const ex of m.EXAMPLES) for (const f of ex.files) {
    const toks = f.lang === "ini" ? m.tokenizeIni(f.code) : m.tokenizeShell(f.code);
    assert.equal(toks.map((x) => x.text).join(""), f.code, `${ex.id}/${f.name}`);
  }
  const ini = "[Unit]\nDescription = x  \n# c\nExecStart=/bin/a %i $MAINPID\n\n[Install]\nWantedBy=multi-user.target";
  assert.equal(m.tokenizeIni(ini).map((x) => x.text).join(""), ini);
  const sh = "zenitctl verify -q a.service && echo \"ok $HOME\" # koniec\n";
  assert.equal(m.tokenizeShell(sh).map((x) => x.text).join(""), sh);
});

t("kolorowanie: rodzaje tokenów", () => {
  const kinds = (toks) => toks.filter((x) => x.kind !== "space").map((x) => x.kind + ":" + x.text);
  assert.ok(kinds(m.tokenizeIni("[Service]\nRestart=always")).includes("section:[Service]"));
  assert.ok(kinds(m.tokenizeIni("[Service]\nRestart=always")).includes("key:Restart"));
  assert.ok(kinds(m.tokenizeIni("; c")).includes("comment:; c"));
  assert.ok(kinds(m.tokenizeIni("A=%i")).includes("variable:%i"));
  assert.ok(kinds(m.tokenizeShell("zenitctl status -n 5")).includes("function:zenitctl"));
  assert.ok(kinds(m.tokenizeShell("zenitctl status -n 5")).includes("option:-n"));
  assert.ok(kinds(m.tokenize("extern")).includes("keyword:extern"));
});

t("highlightFor: escapuje HTML i wybiera język", () => {
  for (const lang of ["ini", "sh", "zsharp", "text"]) assert.ok(!m.highlightFor(lang, "<script>alert(1)</script>").includes("<script>"), lang);
  assert.match(m.highlightFor("ini", "[Unit]"), /tok-section/);
  assert.equal(m.highlightFor("nieznany", "a<b"), "a&lt;b");
});

t("markdown: nagłówki, kod, tabele, linki", () => {
  const r = m.renderMarkdown("# Tytuł\n\n## Sekcja A\n\ntekst `kod` i **b**\n\n```ini\n[Unit]\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n[cli](CLI.md#verify)\n");
  assert.deepEqual(r.headings.map((x) => x.text), ["Tytuł", "Sekcja A"]);
  assert.match(r.html, /<table/);
  assert.match(r.html, /tok-section/);
  assert.match(r.html, /<strong>b<\/strong>/);
});

t("markdown: niebezpieczne linki są neutralizowane", () => {
  const r = m.renderMarkdown("[x](javascript:alert(1))");
  assert.ok(!/href="javascript:/i.test(r.html), r.html);
});

t("dokumenty: pliki istnieją, id i pliki są unikalne, linki .md prowadzą do znanych dokumentów", () => {
  assert.equal(new Set(m.DOCS.map((d) => d.id)).size, m.DOCS.length);
  assert.equal(new Set(m.DOCS.map((d) => d.file)).size, m.DOCS.length);
  for (const d of m.DOCS) {
    const path = d.file === "README.md" ? "README.md" : `docs/${d.file}`;
    assert.ok(existsSync(join(repo, path)), `brak ${path}`);
  }
  assert.equal(m.mdLinkToRoute("CLI.md#verify"), "#/docs/cli#verify");
  assert.equal(m.mdLinkToRoute("docs/COMPAT.md"), "#/docs/compat");
  assert.equal(m.mdLinkToRoute("GETTING-STARTED.md"), "#/docs/getting-started");
  assert.equal(m.mdLinkToRoute("https://example.com/"), null);
  for (const d of m.DOCS) {
    const text = read(d.file === "README.md" ? "README.md" : `docs/${d.file}`);
    for (const [, link] of text.matchAll(/\]\(([^)\s]+\.md[^)\s]*)\)/g)) {
      assert.notEqual(m.mdLinkToRoute(link), null, `${d.file}: link ${link} nie prowadzi do znanego dokumentu`);
    }
  }
});

t("dyrektywy w dokumentacji istnieją w kodzie (src/unit.zsharp knownKeys)", () => {
  const src = read("src/unit.zsharp");
  const known = {};
  for (const sec of ["Unit", "Install", "Service", "Socket", "Timer"]) {
    const re = new RegExp(`section == "${sec}"\\) \\{\\s*return "([^"]+)"`);
    const mm = re.exec(src);
    assert.ok(mm, `nie znaleziono knownKeys dla ${sec}`);
    known[sec] = new Set(mm[1].split(/\s+/));
  }
  const seen = new Set();
  for (const d of m.DIRECTIVES) {
    assert.ok(known[d.section].has(d.name), `${d.section}/${d.name} nie jest znaną dyrektywą w kodzie`);
    const key = d.section + "/" + d.name;
    assert.ok(!seen.has(key), `duplikat ${key}`);
    seen.add(key);
  }
});

t("obsługiwane dyrektywy [Service] z COMPAT.md są opisane na stronie", () => {
  const compat = read("docs/COMPAT.md");
  const row = /\| `\[Service\]` \| (.+?) \|\n/.exec(compat);
  assert.ok(row, "brak wiersza [Service] w COMPAT.md");
  const names = new Set(m.DIRECTIVES.filter((x) => x.section === "Service").map((x) => x.name));
  for (const must of ["Type", "ExecStart", "Restart", "WatchdogSec", "KillMode", "User", "MemoryMax", "CPUQuota", "PrivateTmp", "ProtectSystem"]) {
    assert.ok(row[1].includes(must), `COMPAT.md nie wspomina ${must}`);
    assert.ok(names.has(must), `DIRECTIVES nie opisuje ${must}`);
  }
});

t("polecenia: unikalne, pokrywają dispatcher ctl.zsharp", () => {
  assert.equal(new Set(m.COMMANDS.map((x) => x.id)).size, m.COMMANDS.length);
  const ctl = read("src/ctl.zsharp");
  for (const x of m.COMMANDS) assert.ok(ctl.includes(`"${x.id}"`), `polecenie ${x.id} nie występuje w src/ctl.zsharp`);
  assert.ok(m.COMMANDS.some((x) => x.id === "verify" && x.offline));
});

t("moduły: zgodne z członkami workspace w Z#.toml", () => {
  const toml = read("Z#.toml").replace(/\r\n/g, "\n");
  const block = /\[workspace\.members\]([\s\S]*?)(?:\n\n|\n\[|$)/.exec(toml);
  assert.ok(block, "brak [workspace.members]");
  const members = [...block[1].matchAll(/^(\w+)\s*=\s*"([^"]+)"/gm)].map((x) => [x[1], x[2]]);
  const names = new Set(m.SOURCE_MODULES.map((x) => x.name));
  for (const [name, file] of members) {
    assert.ok(names.has(name), `moduł ${name} z Z#.toml nie jest opisany w data.ts`);
    assert.equal(m.SOURCE_MODULES.find((x) => x.name === name).file, file);
    assert.ok(existsSync(join(repo, file)), `brak ${file}`);
  }
  assert.equal(m.SOURCE_MODULES.length, members.length, "MODULES i Z#.toml mają różną liczbę modułów");
});

t("przykłady: unikalne, zgodne z plikami data/examples", () => {
  assert.equal(new Set(m.EXAMPLES.map((e) => e.id)).size, m.EXAMPLES.length);
  for (const ex of m.EXAMPLES) {
    assert.ok(ex.files.length > 0, ex.id);
    if (ex.source) assert.ok(ex.files.some((f) => f.code.trim() === read(`data/examples/${ex.source}`).trim()), `${ex.id} różni się od data/examples/${ex.source}`);
  }
});

t("status: obszary mają treść", () => {
  assert.ok(m.AREAS.length >= 5);
  assert.equal(new Set(m.AREAS.map((a) => a.id)).size, m.AREAS.length);
  assert.ok(m.AREAS.every((a) => a.done.length > 0));
});

rmSync(tmp, { recursive: true, force: true });
console.log(`\n${passed} testów przeszło`);
