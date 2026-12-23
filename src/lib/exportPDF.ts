import { CATEGORIES, DIFFICULTY_LABELS, Recipe } from "@/types/recipe";

// Título e passos podem vir de sites e links de terceiros: nunca entram como HTML.
const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

function recipeHtml(recipe: Recipe) {
  const categories = (recipe.categories ?? [])
    .map((id) => CATEGORIES.find((category) => category.id === id)?.label)
    .filter(Boolean);
  const instructions = recipe.steps?.length
    ? recipe.steps.map((step, i) => `${i + 1}. ${step}`).join("\n")
    : recipe.instructions;

  return `
    <article>
      <div class="header">
        <h1>${escapeHtml(recipe.title)}</h1>
        ${recipe.description ? `<p class="description">${escapeHtml(recipe.description)}</p>` : ""}
        <div class="categories">
          ${categories.map((label) => `<span class="category-badge">${label}</span>`).join("")}
        </div>
      </div>

      <div class="meta-info">
        ${recipe.prepTime ? `<div class="meta-item">⏱️ Tempo: ${escapeHtml(recipe.prepTime)} min</div>` : ""}
        ${recipe.servings ? `<div class="meta-item">👥 Porções: ${escapeHtml(recipe.servings)}</div>` : ""}
        ${recipe.difficulty ? `<div class="meta-item">📊 Dificuldade: ${escapeHtml(DIFFICULTY_LABELS[recipe.difficulty])}</div>` : ""}
      </div>

      <h2>📋 Ingredientes</h2>
      <ul class="ingredients-list">
        ${(recipe.ingredients ?? [])
          .map(
            (ing) =>
              `<li><span class="ingredient-name">${escapeHtml(ing.name)}</span> ${
                ing.quantity
                  ? `<span class="ingredient-qty">(${escapeHtml(`${ing.quantity} ${ing.unit || ""}`.trim())})</span>`
                  : ""
              }</li>`,
          )
          .join("")}
      </ul>

      <h2>👨‍🍳 Modo de Preparo</h2>
      <div class="instructions">${escapeHtml(instructions)}</div>
    </article>`;
}

export function buildRecipesHtml(recipes: Recipe[], title: string) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>${escapeHtml(title)}</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            max-width: 800px;
            margin: 0;
            padding: 20px;
            line-height: 1.6;
            color: #333;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 3px solid #ff6b6b;
            padding-bottom: 20px;
          }
          h1 {
            margin: 0;
            font-size: 32px;
            color: #ff6b6b;
          }
          .description {
            font-size: 14px;
            color: #666;
            margin-top: 10px;
            font-style: italic;
          }
          .meta-info {
            display: flex;
            gap: 20px;
            margin: 20px 0;
            flex-wrap: wrap;
          }
          .meta-item {
            padding: 8px 12px;
            background: #f5f5f5;
            border-radius: 8px;
            font-size: 13px;
          }
          .categories {
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
            margin-top: 10px;
          }
          .category-badge {
            background: #ffe0e0;
            color: #ff6b6b;
            padding: 4px 10px;
            border-radius: 16px;
            font-size: 12px;
            font-weight: 600;
          }
          h2 {
            color: #ff6b6b;
            border-bottom: 2px solid #ff6b6b;
            padding-bottom: 8px;
            margin-top: 30px;
            margin-bottom: 15px;
          }
          .ingredients-list {
            list-style: none;
            padding: 0;
          }
          .ingredients-list li {
            padding: 8px 0;
            border-bottom: 1px solid #f0f0f0;
          }
          .ingredients-list li:last-child {
            border-bottom: none;
          }
          .ingredient-name {
            font-weight: 600;
          }
          .ingredient-qty {
            color: #666;
          }
          .instructions {
            white-space: pre-wrap;
            background: #f9f9f9;
            padding: 15px;
            border-radius: 8px;
            line-height: 1.8;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #e0e0e0;
            text-align: center;
            font-size: 12px;
            color: #999;
          }
          article + article {
            break-before: page;
          }
          @media print {
            body {
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        ${recipes.map(recipeHtml).join("")}
        <div class="footer">
          <p>Gerado em ${new Date().toLocaleDateString("pt-BR")} - Recipe Hub</p>
        </div>
      </body>
    </html>
  `;
}

function print(html: string) {
  const printWindow = window.open("", "", "height=800,width=800");
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  }
}

export function exportRecipeToPDF(recipe: Recipe) {
  print(buildRecipesHtml([recipe], recipe.title));
}

export function exportAllRecipesToPDF(recipes: Recipe[]) {
  print(buildRecipesHtml(recipes, "Meu livro de receitas"));
}
