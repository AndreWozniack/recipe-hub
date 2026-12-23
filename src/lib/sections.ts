/** Divisões de uma receita: rótulos nos itens de uma lista plana. */

export interface SectionGroup<T> {
  section: string;
  items: { item: T; index: number }[];
}

/** Agrupa itens seguidos da mesma divisão, mantendo a ordem. */
export function groupBySection<T>(
  items: T[],
  sectionOf: (item: T, index: number) => string | undefined,
): SectionGroup<T>[] {
  const groups: SectionGroup<T>[] = [];
  items.forEach((item, index) => {
    const section = sectionOf(item, index) ?? "";
    const last = groups[groups.length - 1];
    if (last && last.section === section) last.items.push({ item, index });
    else groups.push({ section, items: [{ item, index }] });
  });
  return groups;
}

/** Forma editável: o nome é do bloco, para renomear sem mexer nos itens. */
export interface Block<T> {
  key: string;
  name: string;
  items: T[];
}

export function toBlocks<T>(
  items: T[],
  sectionOf: (item: T, index: number) => string | undefined,
  empty: () => T,
): Block<T>[] {
  const groups = groupBySection(items, sectionOf);
  if (groups.length === 0) return [{ key: crypto.randomUUID(), name: "", items: [empty()] }];
  return groups.map((group) => ({
    key: crypto.randomUUID(),
    name: group.section,
    items: group.items.map(({ item }) => item),
  }));
}

/** Volta à lista plana. Um bloco sem nome depois de um nomeado se junta a ele. */
export function fromBlocks<T>(blocks: Block<T>[], keep: (item: T) => boolean): { item: T; section: string }[] {
  let current = "";
  return blocks.flatMap((block) => {
    const items = block.items.filter(keep);
    if (items.length === 0) return [];
    current = block.name.trim() || current;
    return items.map((item) => ({ item, section: current }));
  });
}
