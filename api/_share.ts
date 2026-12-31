// Prévia de receita compartilhada: o WhatsApp não roda JavaScript, então os dados vão no HTML.
// Arquivos com "_" não viram função na Vercel.
const DB = "https://recipes-hub-2b2c3-default-rtdb.firebaseio.com";
const STORED = /^rtdb:([\w-]+)\/([\w-]+)$/;

type Fetch = (input: string | URL, init?: RequestInit) => Promise<Response>;

interface SharedIngredient {
  name?: string;
  quantity?: string;
  unit?: string;
  section?: string;
}

interface SharedRecipeData {
  title?: string;
  description?: string;
  ingredients?: Record<string, SharedIngredient>;
  steps?: Record<string, string>;
  stepSections?: Record<string, string>;
  instructions?: string;
  prepTime?: number;
  servings?: number;
  imageUrl?: string;
  recipes?: SharedRecipeData[];
}

async function read(path: string, fetcher: Fetch): Promise<unknown> {
  const response = await fetcher(`${DB}/${path}.json`, { signal: AbortSignal.timeout(4000) });
  return response.ok ? response.json() : null;
}

function shareIdOf(url: URL): string | null {
  const id = url.searchParams.get("id") ?? url.pathname.match(/\/compartilhar\/([^/]+)/)?.[1] ?? "";
  return /^[a-zA-Z0-9]+$/.test(id) ? id : null;
}

/** Link de uma receita, ou de uma lista (com "recipes"). */
async function loadRecipe(id: string | null, fetcher: Fetch): Promise<SharedRecipeData | null> {
  if (!id) return null;
  const data = (await read(`sharedRecipes/${id}`, fetcher)) as {
    recipe?: SharedRecipeData;
    recipes?: Record<string, SharedRecipeData>;
  } | null;
  if (!data?.recipe) return null;
  return data.recipes ? { ...data.recipe, recipes: Object.values(data.recipes) } : data.recipe;
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function summary({ description, ingredients, prepTime, servings }: SharedRecipeData): string {
  const text = description?.replace(/\s+/g, " ").trim();
  if (text) return text.length > 160 ? `${text.slice(0, 157).trimEnd()}...` : text;
  const count = Object.keys(ingredients ?? {}).length;
  return (
    [
      count && `${count} ${count === 1 ? "ingrediente" : "ingredientes"}`,
      prepTime && `${prepTime} min`,
      servings && `${servings} ${servings === 1 ? "porção" : "porções"}`,
    ]
      .filter(Boolean)
      .join(" · ") || "Receita compartilhada no Hub Receitas"
  );
}

/** Itens agrupados pela divisão, na ordem em que aparecem. */
function groups<T>(items: T[], sectionOf: (item: T, index: number) => string | undefined) {
  const result: Array<{ section: string; items: T[] }> = [];
  items.forEach((item, index) => {
    const section = sectionOf(item, index)?.trim() ?? "";
    const last = result[result.length - 1];
    if (last && last.section === section) last.items.push(item);
    else result.push({ section, items: [item] });
  });
  return result;
}

/** O que alguém precisa para cozinhar, já em texto. */
function content(recipe: SharedRecipeData) {
  const line = (i: SharedIngredient) =>
    [i.quantity, i.unit, i.name].map((v) => String(v ?? "").trim()).filter(Boolean).join(" ");
  const ingredients = Object.values(recipe.ingredients ?? {}).filter((i) => i && line(i));
  const saved = Object.values(recipe.steps ?? {});
  const steps = (saved.length ? saved : String(recipe.instructions ?? "").split("\n"))
    .map((text, index) => ({ text: String(text ?? "").trim(), section: recipe.stepSections?.[index] }))
    .filter((step) => step.text);
  const facts = [
    recipe.prepTime && `Tempo de preparo: ${recipe.prepTime} min`,
    recipe.servings && `Porções: ${recipe.servings}`,
  ].filter(Boolean) as string[];
  return {
    title: recipe.title || "Receita",
    description: recipe.description?.trim() ?? "",
    facts,
    ingredients: groups(ingredients, (i) => i.section).map((g) => ({ ...g, items: g.items.map(line) })),
    steps: groups(steps, (s) => s.section).map((g) => ({ ...g, items: g.items.map((s) => s.text) })),
  };
}

function markdown(recipe: SharedRecipeData): string {
  if (recipe.recipes) return [`# ${recipe.title}`, ...recipe.recipes.map(markdown)].join("\n\n---\n\n");
  const c = content(recipe);
  const block = (list: typeof c.ingredients, mark: (i: number) => string) => {
    let n = 0;
    return list.map((g) =>
      [...(g.section ? [`### ${g.section}`] : []), ...g.items.map((item) => `${mark(n++)} ${item}`)].join("\n"),
    );
  };
  return [
    `# ${c.title}`,
    c.description,
    c.facts.join("\n"),
    "## Ingredientes",
    ...block(c.ingredients, () => "-"),
    "## Modo de preparo",
    ...block(c.steps, (i) => `${i + 1}.`),
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Vai dentro de #root: quem não roda JavaScript lê, e o app substitui ao abrir. */
function article(recipe: SharedRecipeData): string {
  if (recipe.recipes) return `<h1>${escape(recipe.title ?? "Receitas")}</h1>${recipe.recipes.map(article).join("")}`;
  const c = content(recipe);
  const list = (tag: "ul" | "ol", blocks: typeof c.ingredients) =>
    blocks
      .map(
        (g) =>
          (g.section ? `<h3>${escape(g.section)}</h3>` : "") +
          `<${tag}>${g.items.map((item) => `<li>${escape(item)}</li>`).join("")}</${tag}>`,
      )
      .join("");
  return [
    '<article style="max-width:42rem;margin:0 auto;padding:1.5rem">',
    `<h1>${escape(c.title)}</h1>`,
    c.description && `<p>${escape(c.description)}</p>`,
    ...c.facts.map((fact) => `<p>${escape(fact)}</p>`),
    "<h2>Ingredientes</h2>",
    list("ul", c.ingredients),
    "<h2>Modo de preparo</h2>",
    list("ol", c.steps),
    "</article>",
  ]
    .filter(Boolean)
    .join("");
}

/** schema.org/Recipe, o formato que importadores e assistentes entendem. */
function recipeData(recipe: SharedRecipeData, image?: string) {
  const c = content(recipe);
  return {
    "@type": "Recipe",
    name: c.title,
    ...(c.description && { description: c.description }),
    ...(image && { image }),
    ...(recipe.prepTime && { totalTime: `PT${recipe.prepTime}M` }),
    ...(recipe.servings && { recipeYield: String(recipe.servings) }),
    recipeIngredient: c.ingredients.flatMap((g) => g.items),
    recipeInstructions: c.steps.flatMap((g) => g.items.map((text) => ({ "@type": "HowToStep", text }))),
  };
}

function jsonLd(recipe: SharedRecipeData, image: string): string {
  const data = {
    "@context": "https://schema.org",
    ...(recipe.recipes
      ? {
          "@type": "ItemList",
          name: recipe.title,
          itemListElement: recipe.recipes.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: recipeData(item),
          })),
        }
      : recipeData(recipe, image)),
  };
  // "<" escapado: o texto da receita não pode fechar a tag script.
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

function tags(recipe: SharedRecipeData, id: string, origin: string): string {
  const title = recipe.title || "Receita";
  const description = summary(recipe);
  const photo = recipe.imageUrl ?? "";
  const image = STORED.test(photo)
    ? `${origin}/api/share-image?id=${id}`
    : photo.startsWith("https://")
      ? photo
      : `${origin}/og.png`;
  const meta = [
    ["og:type", "article"],
    ["og:site_name", "Hub Receitas"],
    ["og:locale", "pt_BR"],
    ["og:url", `${origin}/compartilhar/${id}`],
    ["og:title", title],
    ["og:description", description],
    ["og:image", image],
  ];
  return [
    `<title>${escape(title)} · Hub Receitas</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    ...meta.map(([property, content]) => `<meta property="${property}" content="${escape(content)}" />`),
    '<meta name="twitter:card" content="summary_large_image" />',
    `<link rel="alternate" type="text/markdown" href="${origin}/compartilhar/${id}?format=md" />`,
    jsonLd(recipe, image),
  ].join("\n    ");
}

/** O app.html publicado, com os metadados da receita no <head>. */
export async function sharePage(request: Request, fetcher: Fetch = fetch): Promise<Response> {
  const url = new URL(request.url);
  if (url.searchParams.get("format") === "md") return shareText(url, fetcher);
  const shell = await fetcher(`${url.origin}/app.html`);
  let html = await shell.text();
  if (!shell.ok) return new Response("Indisponível. Tente de novo.", { status: 503 });
  try {
    const id = shareIdOf(url);
    const recipe = await loadRecipe(id, fetcher);
    // Função em replace: o texto pode conter "$&".
    if (recipe) {
      html = html
        .replace(/<title>[\s\S]*?<\/title>/, () => tags(recipe, id!, url.origin))
        .replace('<div id="root"></div>', () => `<div id="root">${article(recipe)}</div>`);
    }
  } catch (error) {
    console.error("[share]", error);
  }
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
  });
}

/** A receita em texto puro (Markdown), para assistentes e scripts. */
async function shareText(url: URL, fetcher: Fetch): Promise<Response> {
  const headers = { "content-type": "text/markdown; charset=utf-8", "cache-control": "no-cache" };
  try {
    const recipe = await loadRecipe(shareIdOf(url), fetcher);
    if (recipe) return new Response(markdown(recipe), { headers });
    return new Response("Receita não encontrada.", { status: 404, headers });
  } catch (error) {
    console.error("[share-text]", error);
    return new Response("Indisponível. Tente de novo.", { status: 503, headers });
  }
}

/** A foto guardada no banco, só a partir de uma receita compartilhada. */
export async function shareImage(request: Request, fetcher: Fetch = fetch): Promise<Response> {
  const url = new URL(request.url);
  try {
    const recipe = await loadRecipe(shareIdOf(url), fetcher);
    const match = STORED.exec(recipe?.imageUrl ?? "");
    const data = match && (await read(`recipeImages/${match[1]}/${match[2]}`, fetcher));
    const prefix = "data:image/jpeg;base64,";
    if (typeof data === "string" && data.startsWith(prefix)) {
      return new Response(Buffer.from(data.slice(prefix.length), "base64"), {
        headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=300" },
      });
    }
  } catch (error) {
    console.error("[share-image]", error);
  }
  return Response.redirect(`${url.origin}/og.png`, 302);
}
