// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buildSite } from "./render";
import { PAGES, SITE_URL } from "./pages";

const template = readFileSync("index.html", "utf8");
const files = buildSite(template);
const fileFor = (path: string) => (path === "/" ? "index.html" : `${path.slice(1)}/index.html`);

describe("buildSite", () => {
  it.each(PAGES)("$path sai pronta, com metadados próprios", (page) => {
    const html = files[fileFor(page.path)];
    expect(html).toContain(`<title>${page.title}</title>`);
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${page.path}" />`);
    expect(html).toContain('<meta name="description"');
    expect(html).toContain(`<meta property="og:image" content="${SITE_URL}/og.png" />`);
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toContain(page.h1);
    expect(html).toContain("data-prerender");
    expect(html).not.toContain("noindex");
  });

  it("entrega a casca do app vazia e fora do índice", () => {
    const shell = files["app.html"];
    expect(shell).toContain('<meta name="robots" content="noindex" />');
    expect(shell).toContain('<div id="root"></div>');
    expect(shell).not.toContain("rel=\"canonical\"");
  });

  it("lista as quatro páginas no sitemap", () => {
    for (const page of PAGES) expect(files["sitemap.xml"]).toContain(`<loc>${SITE_URL}${page.path}</loc>`);
    expect(files["sitemap.xml"].match(/<loc>/g)).toHaveLength(4);
  });

  it("inclui a primeira receita e o livro da família no HTML estático da home", () => {
    const html = files["index.html"];
    expect(html).toContain("Receitas da Família");
    expect(html).toContain("Lasanha de domingo da Vó Lúcia");
  });

  it("usa modo claro por padrão sem seguir prefers-color-scheme: dark automaticamente", () => {
    const html = files["index.html"];
    expect(html).not.toContain("prefers-color-scheme: dark");
    expect(html).toContain('if (theme === "dark") document.documentElement.classList.add("dark")');
  });

  it("escapa texto nos atributos", () => {
    const html = buildSite(template, [{ ...PAGES[0], description: 'Doce & "salgado" $&' }])["index.html"];
    expect(html).toContain('content="Doce &amp; &quot;salgado&quot; $&amp;"');
  });
});
