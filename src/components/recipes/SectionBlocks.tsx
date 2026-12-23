import { Fragment, ReactNode } from "react";
import { FolderPlus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Block } from "@/lib/sections";

interface Props<T> {
  blocks: Block<T>[];
  onChange: (blocks: Block<T>[]) => void;
  empty: () => T;
  addLabel: string;
  namePlaceholder: string;
  renderRow: (
    item: T,
    index: number,
    actions: { update: (next: T) => void; remove: () => void; canRemove: boolean },
  ) => ReactNode;
}

/** Editor de uma lista que pode ser dividida em blocos com nome. */
export function SectionBlocks<T>({ blocks, onChange, empty, addLabel, namePlaceholder, renderRow }: Props<T>) {
  const named = blocks.length > 1 || blocks[0]?.name !== "";
  const total = blocks.reduce((sum, block) => sum + block.items.length, 0);
  const setBlock = (key: string, patch: Partial<Block<T>>) =>
    onChange(blocks.map((block) => (block.key === key ? { ...block, ...patch } : block)));

  // Tirar a divisão mantém os itens, que passam para o bloco vizinho.
  const removeDivision = (position: number) => {
    if (blocks.length === 1) return onChange([{ ...blocks[0], name: "" }]);
    const target = position === 0 ? 1 : position - 1;
    const items =
      position === 0
        ? [...blocks[0].items, ...blocks[1].items]
        : [...blocks[target].items, ...blocks[position].items];
    onChange(
      blocks
        .map((block, i) => (i === target ? { ...block, items } : block))
        .filter((_, i) => i !== position),
    );
  };

  let index = 0;
  return (
    <div className="space-y-5">
      {blocks.map((block, position) => (
        <div key={block.key} className="space-y-3">
          {named && (
            <div className="flex gap-2">
              <Input
                aria-label="Nome da divisão"
                placeholder={namePlaceholder}
                value={block.name}
                onChange={(e) => setBlock(block.key, { name: e.target.value })}
                className="font-semibold"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remover divisão"
                onClick={() => removeDivision(position)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
          {block.items.map((item, i) => {
            const row = renderRow(item, index++, {
              update: (next) => setBlock(block.key, { items: block.items.map((x, j) => (j === i ? next : x)) }),
              remove: () => {
                const items = block.items.filter((_, j) => j !== i);
                if (items.length) setBlock(block.key, { items });
                else onChange(blocks.filter((other) => other.key !== block.key));
              },
              canRemove: total > 1,
            });
            return <Fragment key={(item as { id: string }).id}>{row}</Fragment>;
          })}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1"
            onClick={() => setBlock(block.key, { items: [...block.items, empty()] })}
          >
            <Plus className="h-4 w-4" />
            {addLabel}
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={() => onChange([...blocks, { key: crypto.randomUUID(), name: "", items: [empty()] }])}
      >
        <FolderPlus className="h-4 w-4" />
        Adicionar divisão
      </Button>
    </div>
  );
}
