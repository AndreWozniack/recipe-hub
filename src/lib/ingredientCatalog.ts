import { useEffect, useState } from "react";
import { aiHeaders } from "@/lib/aiAuth";
import { aiError } from "@/lib/aiError";
import type { CatalogItem } from "@/lib/ingredientItems";

// Variável global definida pelo Vite em tempo de build
declare const __API_ENDPOINT__: string;

const STORAGE_KEY = "ingredient-catalog";
/** Limite de nomes por pedido na API. */
const BATCH = 300;

const endpoint = (path: string) => __API_ENDPOINT__.replace("/parseRecipe", path);

function stored(): CatalogItem[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

/** Catálogo da API, com a última cópia guardada para quando não houver rede. */
export function useIngredientCatalog(enabled: boolean): CatalogItem[] {
  const [catalog, setCatalog] = useState<CatalogItem[]>(stored);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void (async () => {
      try {
        const response = await fetch(endpoint("/ingredients/catalog"));
        if (!response.ok) return;
        const { items } = (await response.json()) as { items: CatalogItem[] };
        if (!active || !Array.isArray(items) || items.length === 0) return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        setCatalog(items);
      } catch {
        // Sem catálogo a lista continua funcionando, só junta menos.
      }
    })();
    return () => {
      active = false;
    };
  }, [enabled]);

  return catalog;
}

/** Pergunta à IA o item de compra de cada nome; devolve na mesma ordem. */
export async function identifyIngredientItems(names: string[]): Promise<string[]> {
  const items: string[] = [];
  for (let i = 0; i < names.length; i += BATCH) {
    const response = await fetch(endpoint("/ingredients/identify"), {
      method: "POST",
      headers: await aiHeaders(),
      body: JSON.stringify({ names: names.slice(i, i + BATCH) }),
    });
    if (!response.ok) throw await aiError(response, "Não foi possível organizar os ingredientes");
    items.push(...((await response.json()) as { items: string[] }).items);
  }
  return items;
}
