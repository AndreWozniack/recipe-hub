// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { sharePage, shareImage } from "./_share.js";

const ORIGIN = "https://receitas.wozniack.com.br";
const DB = "https://recipes-hub-2b2c3-default-rtdb.firebaseio.com";
const APP = '<html><head><title>Hub Receitas</title><meta name="robots" content="noindex" /></head></html>';

const fakeFetch = (data: Record<string, unknown>) =>
  vi.fn(async (input: string | URL) => {
    const url = String(input);
    if (url === `${ORIGIN}/app.html`) return new Response(APP);
    if (!url.startsWith(DB)) throw new Error("url inesperada: " + url);
    return Response.json(data[url.slice(DB.length)] ?? null);
  });

const share = (recipe: object) => ({ "/sharedRecipes/abc.json": { recipe } });
const page = async (data: Record<string, unknown>, url = `${ORIGIN}/api/share?id=abc`) =>
  (await sharePage(new Request(url), fakeFetch(data))).text();

describe("sharePage", () => {
  it("põe nome, descrição e foto do banco na página do app", async () => {
    const html = await page(share({ title: "Bolo", description: "Fofinho", imageUrl: "rtdb:u1/i1" }));
    expect(html).toContain("<title>Bolo · Hub Receitas</title>");
    expect(html).toContain('<meta property="og:title" content="Bolo" />');
    expect(html).toContain('<meta property="og:description" content="Fofinho" />');
    expect(html).toContain(`<meta property="og:image" content="${ORIGIN}/api/share-image?id=abc" />`);
    expect(html).toContain('<meta name="robots" content="noindex" />');
  });

  it("resume a receita sem descrição e usa a imagem padrão sem foto", async () => {
    const html = await page(share({ title: "Bolo", ingredients: [{}, {}], prepTime: 40, servings: 1 }));
    expect(html).toContain('content="2 ingredientes · 40 min · 1 porção"');
    expect(html).toContain(`<meta property="og:image" content="${ORIGIN}/og.png" />`);
  });

  it("usa a foto externa direto e aceita o caminho original", async () => {
    const data = share({ title: "Bolo", imageUrl: "https://exemplo.com/bolo.jpg" });
    const html = await page(data, `${ORIGIN}/compartilhar/abc?salvar=1`);
    expect(html).toContain('content="https://exemplo.com/bolo.jpg"');
  });

  it("escapa o texto da receita", async () => {
    const html = await page(share({ title: '</title><script>"$&' }));
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;/title&gt;&lt;script&gt;&quot;$&amp;");
  });

  it("entrega o app sem prévia se o link não existe, é inválido ou o banco falha", async () => {
    expect(await page({})).toBe(APP);
    expect(await page({}, `${ORIGIN}/api/share?id=..%2Fusers`)).toBe(APP);
    const broken = vi.fn(async (input: string | URL) => {
      if (String(input).startsWith(DB)) throw new Error("fora do ar");
      return new Response(APP);
    });
    const response = await sharePage(new Request(`${ORIGIN}/api/share?id=abc`), broken);
    expect(await response.text()).toBe(APP);
  });
});

describe("shareImage", () => {
  const request = new Request(`${ORIGIN}/api/share-image?id=abc`);

  it("devolve o JPEG guardado", async () => {
    const data = {
      ...share({ imageUrl: "rtdb:u1/i1" }),
      "/recipeImages/u1/i1.json": "data:image/jpeg;base64," + Buffer.from("foto").toString("base64"),
    };
    const response = await shareImage(request, fakeFetch(data));
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(await response.text()).toBe("foto");
  });

  it("cai na imagem padrão quando não há foto", async () => {
    const response = await shareImage(request, fakeFetch(share({ imageUrl: "rtdb:u1/sumiu" })));
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/og.png`);
  });
});
