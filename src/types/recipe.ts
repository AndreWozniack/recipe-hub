export type Category =
  | "entrada"
  | "prato-principal"
  | "sobremesa"
  | "tempero"
  | "acompanhamento"
  | "lanche"
  | "drink"
  | "molho"
  | "salada";

export type Difficulty = "facil" | "medio" | "dificil";

export interface Ingredient {
  id: string;
  name: string;
  quantity: string;
  unit: string;
  /** Divisão a que pertence, ex: "Para a farofa" */
  section?: string;
  /** O que se compra, ex: "alho" */
  item?: string;
}

export interface CookModeStep {
  id: string;
  title: string;
  instruction: string;
  estimatedMinutes?: number;
  ingredients: string[];
  tips: string[];
}

export interface CookMode {
  summary: string;
  estimatedTotalMinutes?: number;
  steps: CookModeStep[];
}

export interface Recipe {
  id: string;
  userId?: string; // Owner of the recipe
  folderId?: string | null;
  title: string;
  description?: string;
  categories: Category[];
  ingredients: Ingredient[];
  instructions: string;
  steps?: string[];
  /** Divisão de cada passo, alinhada a steps ("" = sem divisão) */
  stepSections?: string[];
  prepTime?: number;
  servings?: number;
  difficulty?: Difficulty;
  isFavorite: boolean;
  imageUrl?: string;
  tags?: string[];
  /** Pessoal: anotações e histórico de preparo */
  notes?: string;
  cookedCount?: number;
  lastCookedAt?: string;
  cookMode?: CookMode | null;
  createdAt: Date;
}

export interface RecipeFolder {
  id: string;
  name: string;
  createdAt: Date;
}

export interface CategoryInfo {
  id: Category;
  label: string;
  icon: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: "entrada", label: "Entrada", icon: "🥗" },
  { id: "prato-principal", label: "Prato Principal", icon: "🍽️" },
  { id: "sobremesa", label: "Sobremesa", icon: "🍰" },
  { id: "tempero", label: "Tempero", icon: "🧂" },
  { id: "acompanhamento", label: "Acompanhamento", icon: "🥔" },
  { id: "lanche", label: "Lanche", icon: "🥪" },
  { id: "drink", label: "Drink", icon: "🍹" },
  { id: "molho", label: "Molho", icon: "🫙" },
  { id: "salada", label: "Salada", icon: "🥬" },
];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  facil: "Fácil",
  medio: "Médio",
  dificil: "Difícil",
};
