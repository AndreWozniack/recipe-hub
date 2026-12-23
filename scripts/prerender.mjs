// Roda depois do `vite build`: grava o HTML pronto das páginas públicas em dist/.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
  const { buildSite } = await vite.ssrLoadModule("/src/marketing/render.tsx");
  const files = buildSite(await readFile("dist/index.html", "utf8"));
  for (const [name, content] of Object.entries(files)) {
    const target = path.join("dist", name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
    console.log("prerender:", target);
  }
} finally {
  await vite.close();
}
