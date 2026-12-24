import { describe, expect, it } from "vitest";
import { itemFor } from "@/lib/ingredientItems";
import { aggregateIngredients } from "@/lib/shoppingAggregate";

const catalog = [
  { name: "alho", aliases: [] },
  { name: "cebola", aliases: [] },
  { name: "batata", aliases: [] },
  { name: "batata bolinha", aliases: ["batatinha"] },
  { name: "limão", aliases: [] },
  { name: "limão siciliano", aliases: [] },
  { name: "leite", aliases: [] },
  { name: "tomate", aliases: [] },
];
const ing = (name: string, quantity = "", unit = "", item?: string) => ({ id: name, name, quantity, unit, item });

describe("itemFor", () => {
  it.each([
    ["alho amassado", "alho"],
    ["Alho bem picado ou ralado", "alho"],
    ["Cabeças de alho inteiras", "alho"],
    ["Cebola grande cortada em 4 partes", "cebola"],
    ["cebolas pequenas", "cebola"],
    ["Batatas bolinha com casca", "batata bolinha"],
    ["Raspas de limão siciliano", "limão siciliano"],
    ["limão", "limão"],
  ])("%s é %s", (name, item) => {
    expect(itemFor(ing(name), catalog)).toBe(item);
  });

  it("não junta produtos diferentes", () => {
    expect(itemFor(ing("leite de amêndoas"), catalog)).toBeUndefined();
    expect(itemFor(ing("molho de tomate"), catalog)).toBeUndefined();
  });

  it("o item salvo vale mais, passando pelos apelidos", () => {
    expect(itemFor(ing("batatinhas", "", "", "batatinha"), catalog)).toBe("batata bolinha");
    expect(itemFor(ing("x", "", "", "cumaru"), catalog)).toBe("cumaru");
  });
});

describe("lista unificada por item", () => {
  it("soma o alho dos dentes e junta as cabeças na mesma linha", () => {
    const [alho, ...rest] = aggregateIngredients(
      [
        ing("alho amassado", "5", "dentes"),
        ing("Alho amassado", "1 e 1/2", "dentes"),
        ing("Alho bem picado ou ralado", "2", "dentes"),
        ing("Cabeças de alho inteiras", "2 a 3"),
      ],
      catalog,
    );
    expect(rest).toEqual([]);
    expect(alho).toMatchObject({ name: "Alho", quantity: "8,5 dentes + 2 a 3 cabeças", unit: "" });
    expect(alho.details).toContain("alho amassado");
  });

  it("soma cebolas escritas de jeitos diferentes", () => {
    const [cebola] = aggregateIngredients(
      [
        ing("Cebola", "1", "unidade"),
        ing("Cebola grande cortada em 4 partes", "1"),
        ing("cebola pequena", "1", "unidade"),
        ing("Cebola picada", "0,5"),
      ],
      catalog,
    );
    expect(cebola).toMatchObject({ name: "Cebola", quantity: "3,5", unit: "unidade" });
  });

  it("não perde quantidade que não sabe somar", () => {
    const [batata] = aggregateIngredients(
      [ing("Batatas bolinha", "800 g a 1", "kg"), ing("batata bolinha", "500", "g")],
      catalog,
    );
    expect(batata.quantity).toBe("500 g + 800 g a 1 kg");
  });

  it("sem item conhecido, a linha fica como está escrita", () => {
    const [row] = aggregateIngredients([ing("Cumaru ralado", "1")], catalog);
    expect(row.name).toBe("Cumaru ralado");
    expect(row.details).toBeUndefined();
  });
});
