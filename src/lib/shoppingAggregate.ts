import { Ingredient } from "@/types/recipe";
import { itemFor, type CatalogItem } from "@/lib/ingredientItems";

export interface ShoppingRow extends Ingredient {
  /** Como o item aparece nas receitas */
  details?: string[];
}

export const normalizeText = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");

const UNICODE_FRACTIONS: Record<string, number> = {
  "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125,
};

/** Converte "2", "2,5", "1/2", "1 1/2", "½" em número. Retorna null se não for numérico. */
export function parseQuantity(raw: string): number | null {
  let text = (raw ?? "").trim().replace(",", ".").replace(/^(\d+) e (\d+\/\d+)$/, "$1 $2");
  if (!text) return null;

  let total = 0;
  for (const [symbol, value] of Object.entries(UNICODE_FRACTIONS)) {
    if (text.includes(symbol)) {
      total += value;
      text = text.replace(symbol, " ").trim();
    }
  }
  if (!text) return total || null;

  const mixed = text.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return total + Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);

  const fraction = text.match(/^(\d+)\/(\d+)$/);
  if (fraction && Number(fraction[2]) !== 0) {
    return total + Number(fraction[1]) / Number(fraction[2]);
  }

  if (/^\d+(\.\d+)?$/.test(text)) return total + Number(text);
  return null;
}

export function formatQuantity(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace(".", ",");
}

type Family = "mass" | "volume" | "other";
interface UnitInfo {
  canonical: string;
  family: Family;
  /** fator para a unidade base da família (g ou ml) */
  factor: number;
}

const UNIT_TABLE: Array<[string[], UnitInfo]> = [
  [["g", "gr", "grama", "gramas"], { canonical: "g", family: "mass", factor: 1 }],
  [["kg", "quilo", "quilos", "kilo", "kilos", "quilograma", "quilogramas"], { canonical: "kg", family: "mass", factor: 1000 }],
  [["mg"], { canonical: "mg", family: "mass", factor: 0.001 }],
  [["ml", "mililitro", "mililitros"], { canonical: "ml", family: "volume", factor: 1 }],
  [["l", "lt", "litro", "litros"], { canonical: "l", family: "volume", factor: 1000 }],
  [["xicara", "xicaras", "xic", "xic."], { canonical: "xícara", family: "other", factor: 1 }],
  [["colher de sopa", "colheres de sopa", "c. sopa", "c. de sopa", "cs", "colher (sopa)", "colheres (sopa)"], { canonical: "colher de sopa", family: "other", factor: 1 }],
  [["colher de cha", "colheres de cha", "c. cha", "c. de cha", "cc", "colher (cha)", "colheres (cha)"], { canonical: "colher de chá", family: "other", factor: 1 }],
  [["colher de sobremesa", "colheres de sobremesa"], { canonical: "colher de sobremesa", family: "other", factor: 1 }],
  [["un", "un.", "unid", "unid.", "unidade", "unidades", ""], { canonical: "un", family: "other", factor: 1 }],
  [["dente", "dentes"], { canonical: "dente", family: "other", factor: 1 }],
  [["pitada", "pitadas"], { canonical: "pitada", family: "other", factor: 1 }],
  [["lata", "latas"], { canonical: "lata", family: "other", factor: 1 }],
  [["pacote", "pacotes"], { canonical: "pacote", family: "other", factor: 1 }],
  [["fatia", "fatias"], { canonical: "fatia", family: "other", factor: 1 }],
  [["maco", "macos"], { canonical: "maço", family: "other", factor: 1 }],
  [["cabeca", "cabecas"], { canonical: "cabeça", family: "other", factor: 1 }],
];

const UNIT_LOOKUP = new Map<string, UnitInfo>();
UNIT_TABLE.forEach(([aliases, info]) =>
  aliases.forEach((alias) => UNIT_LOOKUP.set(normalizeText(alias), info)),
);

export function resolveUnit(unit: string): UnitInfo {
  const key = normalizeText(unit);
  return UNIT_LOOKUP.get(key) ?? { canonical: key, family: "other", factor: 1 };
}

/** Singulariza de forma simples, para juntar "tomate" e "tomates". */
export function singularize(name: string): string {
  return normalizeText(name)
    .split(" ")
    .map((word) => (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word))
    .join(" ");
}

function displayMeasure(family: Family, base: number, fallbackUnit: string): { quantity: string; unit: string } {
  if (family === "mass") {
    return base >= 1000
      ? { quantity: formatQuantity(base / 1000), unit: "kg" }
      : { quantity: formatQuantity(base), unit: "g" };
  }
  if (family === "volume") {
    return base >= 1000
      ? { quantity: formatQuantity(base / 1000), unit: "l" }
      : { quantity: formatQuantity(base), unit: "ml" };
  }
  return { quantity: formatQuantity(base), unit: fallbackUnit };
}

/** "2" vira [2, 2]; "2 a 3" vira [2, 3]. */
function parseRange(raw: string): [number, number] | null {
  const parts = (raw ?? "").split(/\s+(?:a|ou|até)\s+|\s*[-–]\s*/).map(parseQuantity);
  if (parts.length > 2 || parts.some((p) => p === null)) return null;
  return [parts[0]!, parts[parts.length - 1]!];
}

const PLURALS: Record<string, string> = {
  dente: "dentes", cabeça: "cabeças", xícara: "xícaras", lata: "latas", pacote: "pacotes",
  fatia: "fatias", maço: "maços", pitada: "pitadas", "colher de sopa": "colheres de sopa",
  "colher de chá": "colheres de chá", "colher de sobremesa": "colheres de sobremesa",
};

interface Measure {
  family: Family;
  canonicalUnit: string;
  displayUnit: string;
  min: number;
  max: number;
}

interface Bucket {
  key: string;
  name: string;
  item?: string;
  measures: Map<string, Measure>;
  /** Quantidades que não dá para somar, como estão escritas */
  texts: string[];
  details: string[];
}

function formatMeasure({ family, canonicalUnit, displayUnit, min, max }: Measure, joined: boolean) {
  const high = displayMeasure(family, max, displayUnit);
  let quantity = high.quantity;
  if (min !== max) {
    const low = displayMeasure(family, min, displayUnit);
    quantity = `${low.unit === high.unit ? low.quantity : `${low.quantity} ${low.unit}`} a ${high.quantity}`;
  }
  // Junto de outras medidas, a unidade precisa concordar e "un" some.
  let unit = high.unit;
  if (joined && family === "other") unit = canonicalUnit === "un" ? "" : (max > 1 && PLURALS[canonicalUnit]) || canonicalUnit;
  return { quantity, unit };
}

/** Uma linha por item de compra; sem item conhecido, por nome e família de unidade. */
export function aggregateIngredients(source: Ingredient[], catalog: CatalogItem[] = []): ShoppingRow[] {
  const buckets = new Map<string, Bucket>();

  for (const ingredient of source) {
    const name = ingredient.name?.trim();
    if (!name) continue;

    const item = itemFor(ingredient, catalog);
    // "Cabeças de alho" sem unidade: a unidade está no começo do nome.
    const fromName = ingredient.unit?.trim() ? "" : (/^(cabe[cç]a|dente)s? de /i.exec(name)?.[1] ?? "");
    const rawUnit = ingredient.unit?.trim() || fromName;
    const unit = resolveUnit(rawUnit);
    const unitKey = unit.family === "other" ? unit.canonical : unit.family;
    const key = item ? singularize(item) : `${singularize(name)}|${unitKey}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        key,
        name: item ? item.charAt(0).toUpperCase() + item.slice(1) : name,
        item,
        measures: new Map(),
        texts: [],
        details: [],
      };
      buckets.set(key, bucket);
    }
    if (item && singularize(name) !== singularize(item) && !bucket.details.includes(name.toLowerCase())) {
      bucket.details.push(name.toLowerCase());
    }

    const quantity = (ingredient.quantity ?? "").trim();
    const range = parseRange(quantity);
    if (!range) {
      const text = [quantity, ingredient.unit?.trim()].filter(Boolean).join(" ");
      if (quantity && !bucket.texts.includes(text)) bucket.texts.push(text);
      continue;
    }
    const measure = bucket.measures.get(unitKey) ?? {
      family: unit.family,
      canonicalUnit: unit.canonical,
      displayUnit: rawUnit,
      min: 0,
      max: 0,
    };
    measure.min += range[0] * unit.factor;
    measure.max += range[1] * unit.factor;
    bucket.measures.set(unitKey, measure);
  }

  return Array.from(buckets.values())
    .map((bucket): ShoppingRow => {
      const measures = Array.from(bucket.measures.values());
      const joined = measures.length + bucket.texts.length > 1;
      let quantity: string;
      let unit = "";
      if (!joined && measures.length === 1) {
        ({ quantity, unit } = formatMeasure(measures[0], false));
      } else {
        quantity = [
          ...measures.map((m) => {
            const formatted = formatMeasure(m, true);
            return [formatted.quantity, formatted.unit].filter(Boolean).join(" ");
          }),
          ...bucket.texts,
        ].join(" + ");
      }
      return {
        id: bucket.key,
        name: bucket.name,
        quantity,
        unit,
        ...(bucket.item && { item: bucket.item }),
        ...(bucket.details.length && { details: bucket.details }),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export type Aisle =
  | "Hortifruti"
  | "Carnes e peixes"
  | "Laticínios e ovos"
  | "Padaria e mercearia"
  | "Temperos e condimentos"
  | "Bebidas"
  | "Outros";

export const AISLE_ORDER: Aisle[] = [
  "Hortifruti",
  "Carnes e peixes",
  "Laticínios e ovos",
  "Padaria e mercearia",
  "Temperos e condimentos",
  "Bebidas",
  "Outros",
];

const AISLE_KEYWORDS: Array<[Aisle, string[]]> = [
  ["Laticínios e ovos", ["leite", "queijo", "manteiga", "iogurte", "creme de leite", "requeijao", "ovo", "nata", "mussarela", "parmesao", "ricota", "margarina"]],
  ["Carnes e peixes", ["carne", "frango", "peito", "coxa", "bacon", "linguica", "salsicha", "presunto", "peixe", "file", "camarao", "atum", "salmao", "bife", "costela", "porco", "lombo", "acem", "patinho", "calabresa"]],
  ["Temperos e condimentos", ["sal", "pimenta", "oregano", "cominho", "canela", "noz moscada", "colorau", "paprica", "louro", "cravo", "curry", "fermento", "essencia", "baunilha", "tempero", "acafrao", "molho", "vinagre", "azeite", "oleo", "mostarda", "ketchup", "maionese", "shoyu"]],
  ["Bebidas", ["vinho", "cerveja", "agua", "suco", "refrigerante", "cachaca", "vodka", "rum", "licor", "cafe", "cha "]],
  ["Padaria e mercearia", ["farinha", "acucar", "arroz", "feijao", "macarrao", "massa", "pao", "chocolate", "cacau", "aveia", "amido", "maisena", "fuba", "polvilho", "granola", "castanha", "amendoa", "nozes", "leite condensado", "gelatina", "biscoito", "bolacha", "mel", "tapioca", "lentilha", "grao"]],
  ["Hortifruti", ["tomate", "cebola", "alho", "batata", "cenoura", "limao", "laranja", "banana", "maca", "abobora", "abobrinha", "pimentao", "alface", "rucula", "espinafre", "couve", "brocolis", "cheiro verde", "salsa", "cebolinha", "coentro", "manjericao", "hortela", "mandioca", "milho", "ervilha", "cogumelo", "champignon", "pepino", "beterraba", "gengibre", "abacate", "morango", "uva", "mamao", "manga", "abacaxi", "fruta", "legume", "verdura", "berinjela", "repolho", "quiabo", "chuchu", "vagem", "erva"]],
];

export function categorizeIngredient(name: string): Aisle {
  const text = ` ${normalizeText(name)} `;
  for (const [aisle, keywords] of AISLE_KEYWORDS) {
    if (keywords.some((k) => new RegExp(`(^|[^a-z])${k.trim()}s?([^a-z]|$)`).test(text))) {
      return aisle;
    }
  }
  return "Outros";
}

export function groupByAisle<T extends Ingredient>(items: T[]): Array<{ aisle: Aisle; items: T[] }> {
  const groups = new Map<Aisle, T[]>();
  items.forEach((item) => {
    const aisle = categorizeIngredient(item.name);
    groups.set(aisle, [...(groups.get(aisle) ?? []), item]);
  });
  return AISLE_ORDER.filter((a) => groups.has(a)).map((aisle) => ({ aisle, items: groups.get(aisle)! }));
}
