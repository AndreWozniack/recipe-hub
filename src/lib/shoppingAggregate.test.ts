import { describe, expect, it } from "vitest";
import {
  aggregateIngredients,
  categorizeIngredient,
  parseQuantity,
} from "./shoppingAggregate";

const ing = (name: string, quantity: string, unit: string) => ({ id: name + unit, name, quantity, unit });

describe("parseQuantity", () => {
  it.each([
    ["2", 2], ["2,5", 2.5], ["1/2", 0.5], ["1 1/2", 1.5], ["½", 0.5], ["1½", 1.5],
  ])("%s", (raw, expected) => expect(parseQuantity(raw)).toBeCloseTo(expected));
  it("retorna null para texto", () => {
    expect(parseQuantity("a gosto")).toBeNull();
    expect(parseQuantity("")).toBeNull();
  });
});

describe("aggregateIngredients", () => {
  it("soma g e kg convertendo", () => {
    const [r] = aggregateIngredients([ing("Farinha", "500", "g"), ing("farinha", "1", "kg")]);
    expect(r).toMatchObject({ quantity: "1,5", unit: "kg" });
  });
  it("soma ml e litros", () => {
    const [r] = aggregateIngredients([ing("Leite", "250", "ml"), ing("Leite", "1", "litro")]);
    expect(r).toMatchObject({ quantity: "1,25", unit: "l" });
  });
  it("junta plural, acento e frações", () => {
    const r = aggregateIngredients([ing("Cebola", "1/2", "un"), ing("cebolas", "1", ""), ing("Açúcar", "1", "xícara"), ing("acucar", "2", "xícaras")]);
    expect(r).toHaveLength(2);
    expect(r.find((x) => x.name.startsWith("Cebola"))?.quantity).toBe("1,5");
    expect(r.find((x) => x.name.startsWith("A"))?.quantity).toBe("3");
  });
  it("não mistura unidades incompatíveis", () => {
    expect(aggregateIngredients([ing("Sal", "1", "colher de chá"), ing("Sal", "1", "colher de sopa")])).toHaveLength(2);
  });
  it("mantém 'a gosto'", () => {
    const [r] = aggregateIngredients([ing("Sal", "a gosto", ""), ing("Sal", "a gosto", "")]);
    expect(r.quantity).toBe("a gosto");
  });
});

describe("categorizeIngredient", () => {
  it.each([
    ["Tomate", "Hortifruti"], ["Peito de frango", "Carnes e peixes"], ["Leite condensado", "Laticínios e ovos"],
    ["Farinha de trigo", "Padaria e mercearia"], ["Sal", "Temperos e condimentos"], ["Ovos", "Laticínios e ovos"], ["Xyz", "Outros"],
  ])("%s -> %s", (name, aisle) => expect(categorizeIngredient(name)).toBe(aisle));
});
