import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { MarketingPage } from "./MarketingPage";
import { PAGES, SITE_URL, MarketingPageData } from "./pages";

const SEO = /<!--seo-->[\s\S]*<!--\/seo-->/;
const ROOT = '<div id="root"></div>';

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function head({ path, title, description }: MarketingPageData) {
  const url = SITE_URL + path;
  const data = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Hub Receitas",
    url: SITE_URL + "/",
    description: PAGES[0].description,
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Web",
    inLanguage: "pt-BR",
  };
  return [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:site_name" content="Hub Receitas" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE_URL}/og.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`,
  ].join("\n    ");
}

/** Arquivo (relativo a dist/) → conteúdo, a partir do index.html já gerado pelo Vite. */
export function buildSite(template: string, pages: MarketingPageData[] = PAGES): Record<string, string> {
  if (!SEO.test(template) || !template.includes(ROOT)) {
    throw new Error("index.html sem os marcadores <!--seo--> ou sem a div #root");
  }
  const files: Record<string, string> = {
    "app.html": template.replace(
      SEO,
      () => '<title>Hub Receitas</title>\n    <meta name="robots" content="noindex" />',
    ),
  };
  for (const page of pages) {
    const body = renderToStaticMarkup(
      <StaticRouter location={page.path}>
        <MarketingPage page={page} />
      </StaticRouter>,
    );
    // Função em replace: o texto pode conter "$&".
    files[page.path === "/" ? "index.html" : `${page.path.slice(1)}/index.html`] = template
      .replace(SEO, () => head(page))
      .replace(ROOT, () => `<div id="root"><div data-prerender>${body}</div></div>`);
  }
  const urls = pages.map((page) => `  <url><loc>${SITE_URL}${page.path}</loc></url>`).join("\n");
  files["sitemap.xml"] =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return files;
}
