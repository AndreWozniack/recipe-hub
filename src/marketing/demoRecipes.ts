import type { Ingredient } from "@/types/recipe";

export interface DemoRecipe {
  id: string;
  tabLabel: string;
  title: string;
  author: string;
  note: string;
  prepTime: number;
  servings: number;
  ingredients: Ingredient[];
  steps: string[];
}

export const DEMO_RECIPES: DemoRecipe[] = [
  {
    id: "lasanha",
    tabLabel: "Lasanha da Vó",
    title: "Lasanha de domingo da Vó Lúcia",
    author: "Vó Lúcia",
    note: "Anotada do caderno azul da família. O segredo é deixar o molho apurar devagar.",
    prepTime: 50,
    servings: 4,
    ingredients: [
      { id: "l-1", section: "Molho", quantity: "500", unit: "g", name: "carne moída", item: "carne moída" },
      { id: "l-2", section: "Molho", quantity: "2", unit: "xícaras", name: "molho de tomate caseiro", item: "molho de tomate" },
      { id: "l-3", section: "Molho", quantity: "3", unit: "dentes", name: "alho picado", item: "alho" },
      { id: "l-4", section: "Montagem", quantity: "300", unit: "g", name: "massa fresca para lasanha", item: "massa para lasanha" },
      { id: "l-5", section: "Montagem", quantity: "300", unit: "g", name: "mussarela fatiada", item: "mussarela" },
      { id: "l-6", section: "Montagem", quantity: "300", unit: "ml", name: "leite integral para o molho branco", item: "leite" },
      { id: "l-7", section: "Montagem", quantity: "2", unit: "un", name: "ovos cozidos picados", item: "ovo" },
    ],
    steps: [
      "Refogue o alho e a carne moída até dourar, junte o molho de tomate e cozinhe por 15 minutos em fogo baixo.",
      "Monte em camadas alternando molho, massa, mussarela, ovo picado e o leite com um toque de noz-moscada.",
      "Leve ao forno preaquecido a 180 °C por cerca de 30 minutos até borbulhar e gratinar.",
    ],
  },
  {
    id: "frango",
    tabLabel: "Frango assado",
    title: "Frango assado com batatas e alecrim",
    author: "Tia Marina",
    note: "Tudo em uma assadeira só, dourado por fora e macio por dentro.",
    prepTime: 55,
    servings: 4,
    ingredients: [
      { id: "f-1", section: "Assadeira", quantity: "800", unit: "g", name: "coxas e sobrecoxas de frango", item: "frango" },
      { id: "f-2", section: "Assadeira", quantity: "600", unit: "g", name: "batatas bolinha cortadas ao meio", item: "batata" },
      { id: "f-3", section: "Tempero", quantity: "4", unit: "dentes", name: "alho amassado", item: "alho" },
      { id: "f-4", section: "Tempero", quantity: "1", unit: "un", name: "limão espremido", item: "limão" },
      { id: "f-5", section: "Tempero", quantity: "1", unit: "maço", name: "alecrim e ervas frescas", item: "ervas frescas" },
    ],
    steps: [
      "Tempere o frango com alho amassado, suco de limão e as ervas frescas. Deixe descansar 15 minutos.",
      "Espalhe as batatas cortadas na assadeira e acomode os pedaços de frango por cima.",
      "Asse a 200 °C por cerca de 45 minutos, virando na metade para dourar por igual.",
    ],
  },
  {
    id: "pudim",
    tabLabel: "Pudim",
    title: "Pudim de leite condensado",
    author: "André",
    note: "Liso, sem furinhos, assado em banho-maria baixo.",
    prepTime: 60,
    servings: 6,
    ingredients: [
      { id: "p-1", section: "Calda", quantity: "1", unit: "xícara", name: "açúcar para a calda", item: "açúcar" },
      { id: "p-2", section: "Creme", quantity: "1", unit: "lata", name: "leite condensado", item: "leite condensado" },
      { id: "p-3", section: "Creme", quantity: "400", unit: "ml", name: "leite integral", item: "leite" },
      { id: "p-4", section: "Creme", quantity: "3", unit: "un", name: "ovos inteiros", item: "ovo" },
    ],
    steps: [
      "Derreta o açúcar em fogo baixo até formar um caramelo dourado e espalhe pela forma com furo central.",
      "Misture leite condensado, leite e ovos delicadamente com um fouet, sem fazer espuma.",
      "Asse em banho-maria a 160 °C por 50 minutos e leve à geladeira antes de desenformar.",
    ],
  },
];

export const PANTRY_SAMPLE = ["Sal", "Azeite", "Pimenta-do-reino"];
