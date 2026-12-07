import { applyTheme, currentTheme, toggleTheme } from "./theme";
import { parseRoute } from "./router";
import { cliPage, docsPage, examplesPage, homePage, referencePage, statusPage } from "./pages";

const TITLES: Record<string, string> = { home: "zenitd — init i menedżer usług w Z#", docs: "Dokumentacja", reference: "Dyrektywy", cli: "Polecenia", examples: "Przykłady", status: "Status" };

function render(): void {
  const root = document.getElementById("app");
  if (!root) return;
  const r = parseRoute(location.hash);
  document.querySelectorAll<HTMLAnchorElement>("nav.main a[data-page]").forEach((a) => {
    a.classList.toggle("active", a.dataset["page"] === r.page);
    if (a.dataset["page"] === r.page) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  document.title = r.page === "home" ? (TITLES["home"] as string) : `${TITLES[r.page]} · zenitd`;
  switch (r.page) {
    case "home": homePage(root); break;
    case "docs": void docsPage(root, r.doc, r.anchor); break;
    case "reference": referencePage(root, r.query); break;
    case "cli": cliPage(root, r.command); break;
    case "examples": examplesPage(root, r.example); break;
    case "status": statusPage(root); break;
  }
  if (r.page !== "docs" || !r.anchor) window.scrollTo(0, 0);
}

function init(): void {
  applyTheme(currentTheme());
  const button = document.getElementById("theme-toggle");
  const label = (): string => (currentTheme() === "dark" ? "☀️ Jasny" : "🌙 Ciemny");
  if (button) button.textContent = label();
  button?.addEventListener("click", () => { toggleTheme(); button.textContent = label(); });
  window.addEventListener("hashchange", render);
  render();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
