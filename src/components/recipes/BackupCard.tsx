import { Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRecipes } from "@/contexts/RecipeContext";
import { downloadBackup } from "@/lib/backup";
import { ExportPdfDialog } from "@/components/recipes/ExportPdfDialog";
import { sortRecipes } from "@/lib/recipeSearch";

export function BackupCard() {
  const { recipes, folders, mealPlan, pantry, loading } = useRecipes();
  const empty = loading || recipes.length === 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Guardar minhas receitas</CardTitle>
        <CardDescription>
          {recipes.length} receita{recipes.length !== 1 && "s"}. O PDF é para ler e imprimir; o arquivo de backup
          guarda todos os dados.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 sm:flex-row">
        <ExportPdfDialog
          recipes={sortRecipes(recipes, "name")}
          title="Meu livro de receitas"
          trigger={
            <Button variant="outline" className="gap-2" disabled={empty}>
              <FileText className="h-4 w-4" />
              Todas em PDF
            </Button>
          }
        />
        <Button
          variant="outline"
          className="gap-2"
          disabled={empty}
          onClick={() => downloadBackup({ recipes, folders, mealPlan, pantry })}
        >
          <Download className="h-4 w-4" />
          Baixar backup
        </Button>
      </CardContent>
    </Card>
  );
}
