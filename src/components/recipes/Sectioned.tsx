import { ReactNode } from "react";
import { groupBySection } from "@/lib/sections";

interface Props<T> {
  items: T[];
  sectionOf: (item: T, index: number) => string | undefined;
  as?: "ul" | "ol";
  className?: string;
  /** Devolve o <li> do item; o índice é o da lista inteira. */
  children: (item: T, index: number) => ReactNode;
}

/** Lista com um subtítulo a cada divisão da receita. */
export function Sectioned<T>({ items, sectionOf, as: List = "ul", className, children }: Props<T>) {
  return (
    <div className="space-y-5">
      {groupBySection(items, sectionOf).map((group) => (
        <div key={group.items[0].index} className="space-y-3">
          {group.section && <h3 className="font-semibold text-primary">{group.section}</h3>}
          <List className={className}>{group.items.map(({ item, index }) => children(item, index))}</List>
        </div>
      ))}
    </div>
  );
}
