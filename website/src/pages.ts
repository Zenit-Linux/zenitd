import { h, html, clear } from "./dom";
import { AREAS, COMMANDS, DIRECTIVES, DOCS, EXAMPLES, SOURCE_MODULES, type Support } from "./data";
import { highlightFor } from "./highlight";
import { loadDoc, mdLinkToRoute } from "./docs";
import { href } from "./router";

const SUPPORT_LABEL: Record<Support, string> = { full: "obsługiwane", partial: "częściowo", unsupported: "nieobsługiwane" };
const HEALTH_LABEL = { done: "✅ gotowe", partial: "🟡 częściowo", planned: "⏳ planowane" } as const;

function codeBlock(src: string, lang: string): HTMLElement {
  const copy = h("button", { class: "copy", type: "button", "aria-label": "Kopiuj kod" }, "Kopiuj");
  copy.addEventListener("click", () => {
    void navigator.clipboard?.writeText(src).then(() => { copy.textContent = "Skopiowano"; setTimeout(() => { copy.textContent = "Kopiuj"; }, 1400); });
  });
  const pre = html("pre", "code", `<code>${highlightFor(lang, src)}</code>`);
  pre.dataset["lang"] = lang;
  return h("div", { class: "codewrap" }, copy, pre);
}

export function homePage(root: HTMLElement): void {
  clear(root);
  const first = EXAMPLES[0];
  root.append(
    h("section", { class: "hero" },
      h("h1", {}, "zenitd"),
      h("p", { class: "lead" }, "Init (PID 1) i menedżer usług dla Zenit Linux, napisany w całości w Z#. Lekki następca systemd bez molocha: jedna binarka, jednostki w formacie systemd, warstwa zgodności dla programów oczekujących systemctl i journalctl."),
      h("div", { class: "cta" },
        h("a", { class: "btn primary", href: href({ page: "docs", doc: "getting-started", anchor: null }) }, "Szybki start"),
        h("a", { class: "btn", href: href({ page: "docs", doc: "units", anchor: null }) }, "Jednostki"),
        h("a", { class: "btn", href: href({ page: "reference", query: null }) }, "Dyrektywy"),
        h("a", { class: "btn", href: href({ page: "cli", command: null }) }, "Polecenia")),
    ),
    h("section", { class: "grid" },
      ...[
        ["Jedna binarka", "zenitd, zenitctl, journalctl, shutdown, systemd-notify — aplety wybierane po nazwie wywołania. Zero demonów w tle poza samym zenitd."],
        ["Pliki jednostek systemd", "service, target, socket, timer, mount i swap; zależności, szablony, drop-iny, aliasy, maskowanie. Istniejące pliki z dystrybucji działają bez zmian."],
        ["Nadzór i zasoby", "Wszystkie polityki Restart=, limity startów, watchdog, sd_notify, cgroup v2 na jednostkę, izolacja procesów."],
        ["Kontener i sesja użytkownika", "Jako PID 1 kontenera pomija mounty i kończy się kodem wyjścia; z --user zarządza usługami sesji."],
        ["Kontrola offline", "zenitctl verify sprawdza pliki jednostek bez uruchomionego demona — idealne do CI i budowy obrazów."],
        ["Czysta logika, testowalna", "Cała logika zależy od obiektu Sys; testy działają na fałszywej warstwie, bez roota i bez jądra."],
      ].map(([t, d]) => h("article", { class: "card" }, h("h3", {}, t as string), h("p", {}, d as string))),
    ),
    ...(first ? [h("section", {}, h("h2", {}, "Pierwsza usługa"), codeBlock(first.files[0]?.code ?? "", "ini"),
      h("p", {}, "Więcej: ", h("a", { href: href({ page: "examples", example: null }) }, "przykłady jednostek"), "."))] : []),
    h("section", {}, h("h2", {}, "Dokumentacja"),
      h("ul", { class: "doclist" }, ...DOCS.map((d) => h("li", {}, h("a", { href: href({ page: "docs", doc: d.id, anchor: null }) }, d.title), ` — ${d.summary}`)))),
  );
}

export async function docsPage(root: HTMLElement, docId: string | null, anchor: string | null): Promise<void> {
  clear(root);
  if (docId === null) {
    root.append(h("h1", {}, "Dokumentacja"), h("ul", { class: "doclist" },
      ...DOCS.map((d) => h("li", {}, h("a", { href: href({ page: "docs", doc: d.id, anchor: null }) }, d.title), ` — ${d.summary}`))));
    return;
  }
  root.append(h("p", { class: "muted" }, "Ładowanie…"));
  try {
    const doc = await loadDoc(docId);
    clear(root);
    if (!doc) { root.append(h("h1", {}, "Nie znaleziono dokumentu"), h("a", { href: "#/docs" }, "← wszystkie dokumenty")); return; }
    const others = h("ul", { class: "doc-switch" }, ...DOCS.map((d) =>
      h("li", {}, h("a", { href: href({ page: "docs", doc: d.id, anchor: null }), ...(d.id === docId ? { "aria-current": "page" } : {}) }, d.title))));
    const toc = h("nav", { class: "toc", "aria-label": "Spis treści" },
      h("strong", {}, "Dokumenty"), others,
      h("strong", {}, "Na tej stronie"),
      h("ul", {}, ...doc.rendered.headings.filter((x) => x.level >= 2 && x.level <= 3).map((x) =>
        h("li", { class: `lvl${x.level}` }, h("a", { href: `#/docs/${docId}#${x.id}` }, x.text)))));
    const body = html("article", "prose", doc.rendered.html);
    body.querySelectorAll("a[href]").forEach((a) => {
      const target = mdLinkToRoute(a.getAttribute("href") ?? "");
      if (target) a.setAttribute("href", target);
    });
    root.append(h("div", { class: "doc-layout" }, toc, body));
    if (anchor) document.getElementById(anchor)?.scrollIntoView();
  } catch (e) {
    clear(root);
    root.append(h("h1", {}, "Nie udało się wczytać dokumentu"), h("p", { class: "error" }, String(e instanceof Error ? e.message : e)),
      h("p", {}, "Zbuduj stronę poleceniem ", h("code", {}, "npm run build"), " w katalogu website/ (kopiuje dokumenty do dist/content)."));
  }
}

export function referencePage(root: HTMLElement, query: string | null): void {
  clear(root);
  const input = h("input", { type: "search", placeholder: "Szukaj dyrektywy (np. Restart, MemoryMax, After)…", "aria-label": "Szukaj dyrektywy" }) as HTMLInputElement;
  input.value = query ?? "";
  const filter = h("select", { "aria-label": "Sekcja" }) as HTMLSelectElement;
  for (const [v, l] of [["", "wszystkie sekcje"], ["Unit", "[Unit]"], ["Service", "[Service]"], ["Socket", "[Socket]"], ["Timer", "[Timer]"], ["Install", "[Install]"]] as const) filter.append(h("option", { value: v }, l));
  const list = h("div", { class: "table-wrap" });
  const render = (): void => {
    const q = input.value.trim().toLowerCase();
    const sec = filter.value;
    const rows = DIRECTIVES.filter((x) => (sec === "" || x.section === sec) && (q === "" || x.name.toLowerCase().includes(q) || x.summary.toLowerCase().includes(q)));
    clear(list);
    if (rows.length === 0) { list.append(h("p", { class: "muted" }, "Brak wyników.")); return; }
    list.append(h("table", {},
      h("thead", {}, h("tr", {}, h("th", {}, "Dyrektywa"), h("th", {}, "Sekcja"), h("th", {}, "Opis"), h("th", {}, "Status"))),
      h("tbody", {}, ...rows.map((x) => h("tr", { id: x.name },
        h("td", {}, h("code", {}, x.name)), h("td", {}, `[${x.section}]`), h("td", {}, x.summary),
        h("td", {}, h("span", { class: `badge sup-${x.support}` }, SUPPORT_LABEL[x.support])))))));
  };
  input.addEventListener("input", render);
  filter.addEventListener("change", render);
  render();
  root.append(h("h1", {}, "Dyrektywy jednostek"),
    h("p", {}, `${DIRECTIVES.length} najważniejszych dyrektyw. Pełna lista i znaczenie modyfikatorów: `, h("a", { href: href({ page: "docs", doc: "compat", anchor: null }) }, "Zgodność z systemd"),
      ". Nieznane klucze dają ostrzeżenie, a ", h("code", {}, "zenitctl verify"), " wyłapuje literówki."),
    h("div", { class: "toolbar" }, input, filter), list);
}

export function cliPage(root: HTMLElement, command: string | null): void {
  clear(root);
  const groups = [...new Set(COMMANDS.map((x) => x.group))];
  const cmd = COMMANDS.find((x) => x.id === command);
  root.append(h("h1", {}, "Polecenia zenitctl"),
    h("p", {}, "Działa też jako ", h("code", {}, "systemctl"), ". Pełny opis wraz z journalctl, shutdown i systemd-notify: ",
      h("a", { href: href({ page: "docs", doc: "cli", anchor: null }) }, "dokumentacja poleceń"), "."),
    ...(cmd ? [h("article", { class: "card highlight", id: cmd.id },
      h("h3", {}, cmd.id, cmd.offline ? h("span", { class: "badge" }, "działa offline") : null),
      h("p", {}, cmd.summary), codeBlock(cmd.usage, "sh"))] : []),
    ...groups.flatMap((g) => [h("h2", {}, g), h("div", { class: "table-wrap" }, h("table", {},
      h("thead", {}, h("tr", {}, h("th", {}, "Polecenie"), h("th", {}, "Opis"), h("th", {}, "Offline"))),
      h("tbody", {}, ...COMMANDS.filter((x) => x.group === g).map((x) => h("tr", { id: x.id },
        h("td", {}, h("a", { href: href({ page: "cli", command: x.id }) }, h("code", {}, x.usage))), h("td", {}, x.summary), h("td", {}, x.offline ? "tak" : "")))))) ]));
}

export function examplesPage(root: HTMLElement, exampleId: string | null): void {
  clear(root);
  const ex = EXAMPLES.find((e) => e.id === exampleId) ?? EXAMPLES[0];
  root.append(h("h1", {}, "Przykłady"),
    h("div", { class: "tabs", role: "tablist" }, ...EXAMPLES.map((e) =>
      h("a", { class: "tab" + (e.id === ex?.id ? " active" : ""), role: "tab", href: href({ page: "examples", example: e.id }) }, e.title))),
    ...(ex ? [h("p", { class: "muted" }, ex.description),
      ...ex.files.flatMap((f) => [h("h3", {}, h("code", {}, f.name)), codeBlock(f.code, f.lang)])] : []));
}

export function statusPage(root: HTMLElement): void {
  clear(root);
  const done = AREAS.filter((m) => m.health === "done").length;
  root.append(
    h("h1", {}, "Status projektu"),
    h("p", { class: "lead" }, `Obszary w pełni gotowe: ${done} z ${AREAS.length}.`),
    h("div", { class: "progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(AREAS.length), "aria-valuenow": String(done) },
      h("div", { class: "fill", style: `width:${Math.round((done / AREAS.length) * 100)}%` })),
    ...AREAS.map((m) => h("article", { class: `card milestone ${m.health}`, id: m.id },
      h("h3", {}, `${m.title} `, h("span", { class: "badge" }, HEALTH_LABEL[m.health])),
      m.done.length ? h("ul", { class: "done" }, ...m.done.map((x) => h("li", {}, x))) : null,
      m.todo.length ? h("ul", { class: "todo" }, ...m.todo.map((x) => h("li", {}, x))) : null)),
    h("h2", {}, "Moduły źródłowe"),
    h("div", { class: "table-wrap" }, h("table", {},
      h("thead", {}, h("tr", {}, h("th", {}, "Moduł"), h("th", {}, "Warstwa"), h("th", {}, "Opis"))),
      h("tbody", {}, ...SOURCE_MODULES.map((m) => h("tr", {}, h("td", {}, h("code", {}, m.file)), h("td", {}, m.layer), h("td", {}, m.summary)))))),
    h("p", {}, "Szczegóły weryfikacji: ", h("a", { href: href({ page: "docs", doc: "testing", anchor: null }) }, "dokumentacja testów"), "."));
}
