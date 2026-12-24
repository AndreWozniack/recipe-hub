// Prévia de receita compartilhada: o WhatsApp não roda JavaScript, então os dados vão no HTML.
// Arquivos com "_" não viram função na Vercel.
const DB = "https://recipes-hub-2b2c3-default-rtdb.firebaseio.com";
const STORED = /^rtdb:([\w-]+)\/([\w-]+)$/;

type Fetch = (input: string | URL, init?: RequestInit) => Promise<Response>;

interface SharedRecipeData {
  title?: string;
  description?: string;
  ingredients?: object;
  prepTime?: number;
  servings?: number;
  imageUrl?: string;
}

async function read(path: string, fetcher: Fetch): Promise<unknown> {
  const response = await fetcher(`${DB}/${path}.json`, { signal: AbortSignal.timeout(4000) });
  return response.ok ? response.json() : null;
}

function shareIdOf(url: URL): string | null {
  const id = url.searchParams.get("id") ?? url.pathname.match(/\/compartilhar\/([^/]+)/)?.[1] ?? "";
  return /^[a-zA-Z0-9]+$/.test(id) ? id : null;
}

async function loadRecipe(id: string | null, fetcher: Fetch): Promise<SharedRecipeData | null> {
  if (!id) return null;
  const data = (await read(`sharedRecipes/${id}`, fetcher)) as { recipe?: SharedRecipeData } | null;
  return data?.recipe ?? null;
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
  ].join("\n    ");
}

/** O app.html publicado, com os metadados da receita no <head>. */
export async function sharePage(request: Request, fetcher: Fetch = fetch): Promise<Response> {
  const url = new URL(request.url);
  const shell = await fetcher(`${url.origin}/app.html`);
  let html = await shell.text();
  if (!shell.ok) return new Response("Indisponível. Tente de novo.", { status: 503 });
  try {
    const id = shareIdOf(url);
    const recipe = await loadRecipe(id, fetcher);
    // Função em replace: o texto pode conter "$&".
    if (recipe) html = html.replace(/<title>[\s\S]*?<\/title>/, () => tags(recipe, id!, url.origin));
  } catch (error) {
    console.error("[share]", error);
  }
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
  });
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
