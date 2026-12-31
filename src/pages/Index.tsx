import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  ChefHat,
  Heart,
  FolderPlus,
  FolderOpen,
  Grip,
  Trash2,
  Inbox,
  SlidersHorizontal,
  Wand2,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { CategoryFilter } from "@/components/recipes/CategoryFilter";
import { RecipeCard } from "@/components/recipes/RecipeCard";
import { matchesQuery, SORT_LABELS, SortOrder, sortRecipes, withinTime } from "@/lib/recipeSearch";
import { AddToBookDialog } from "@/components/books/AddToBookDialog";
import { ShareListDialog } from "@/components/recipes/ShareListDialog";
import { ImportRecipeDialog } from "@/components/recipes/ImportRecipeDialog";
import { clearPendingShare, readPendingShare } from "@/lib/shareTarget";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useRecipes } from "@/contexts/RecipeContext";
import { Category } from "@/types/recipe";
import { toast } from "sonner";
import { AIRecipeResponse } from "@/lib/recipeAI";
import { saveImported } from "@/lib/saveImported";
import { useNavigate } from "react-router-dom";

type FolderFilter = "all" | "unfiled" | string;

const Index = () => {
  const navigate = useNavigate();
  const {
    recipes,
    folders,
    loading,
    error,
    createFolder,
    deleteFolder,
    updateRecipe,
    addRecipe,
  } = useRecipes();

  const handleQuickSave = async (parsed: AIRecipeResponse) => {
    const saved = await saveImported(parsed, addRecipe);
    toast.success(`"${saved.title}" salva!`, {
      action: { label: "Abrir", onClick: () => navigate(`/receita/${saved.id}`) },
    });
  };
  // Seleção para enviar várias a um livro; null = fora do modo de seleção.
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [sending, setSending] = useState(false);
  const [sharingList, setSharingList] = useState(false);
  const toggleSelected = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const [searchQuery, setSearchQuery] = useState("");
  const [maxTime, setMaxTime] = useState<number | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>("recent");
  const [shared] = useState(readPendingShare);
  useEffect(clearPendingShare, []);
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState<FolderFilter>("all");
  const [newFolderName, setNewFolderName] = useState("");
  const [dropTarget, setDropTarget] = useState<FolderFilter | null>(null);
  const [folderSheetOpen, setFolderSheetOpen] = useState(false);

  const filteredRecipes = useMemo(() => {
    const filtered = recipes.filter((recipe) => {
      const matchesSearch = matchesQuery(recipe, searchQuery) && withinTime(recipe, maxTime);

      // Category filter
      const matchesCategory =
        selectedCategories.length === 0 ||
        (recipe.categories ?? []).some((cat) => selectedCategories.includes(cat));

      // Favorites filter
      const matchesFavorites = !showFavorites || recipe.isFavorite;

      const matchesFolder =
        selectedFolder === "all"
          ? true
          : selectedFolder === "unfiled"
            ? !recipe.folderId
            : recipe.folderId === selectedFolder;

      return (
        matchesSearch && matchesCategory && matchesFavorites && matchesFolder
      );
    });
    return sortRecipes(filtered, sortOrder);
  }, [recipes, searchQuery, selectedCategories, showFavorites, selectedFolder, maxTime, sortOrder]);

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>();

    recipes.forEach((recipe) => {
      const key = recipe.folderId || "unfiled";
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    return counts;
  }, [recipes]);

  const handleToggleCategory = (category: Category) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category],
    );
  };

  const handleShowAll = () => {
    setSelectedCategories([]);
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      toast.error("Digite um nome para a pasta.");
      return;
    }

    await createFolder(newFolderName.trim());
    toast.success("Pasta criada.");
    setNewFolderName("");
  };

  const handleMoveRecipeToFolder = async (
    recipeId: string,
    targetFolder: FolderFilter,
  ) => {
    const folderId = targetFolder === "all" || targetFolder === "unfiled"
      ? null
      : targetFolder;
    await updateRecipe(recipeId, { folderId });
    toast.success(
      folderId
        ? "Receita movida para a pasta."
        : "Receita movida para Sem pasta.",
    );
    setDropTarget(null);
  };

  const handleFolderDrop =
    (targetFolder: FolderFilter) => async (event: React.DragEvent) => {
      event.preventDefault();
      const recipeId = event.dataTransfer.getData("text/recipe-id");
      if (!recipeId) {
        return;
      }
      await handleMoveRecipeToFolder(recipeId, targetFolder);
    };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <h1 className="sr-only">Minhas receitas</h1>

        <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
          {/* Sidebar — desktop */}
          <motion.aside
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08 }}
            className="hidden h-fit rounded-[28px] border border-border/70 bg-card/90 p-5 shadow-card lg:block"
          >
            <div className="flex items-center gap-2">
              <Grip className="h-4 w-4 text-primary" />
              <h2 className="font-display text-2xl text-foreground">
                Pastas
              </h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Arraste receitas para organizar seu livro digital visualmente.
            </p>

            <div className="mt-5 space-y-2">
              {[
                {
                  id: "all",
                  label: "Todas as receitas",
                  icon: FolderOpen,
                  count: recipes.length,
                },
                {
                  id: "unfiled",
                  label: "Sem pasta",
                  icon: Inbox,
                  count: folderCounts.get("unfiled") || 0,
                },
              ].map((item) => {
                const Icon = item.icon;
                const isActive = selectedFolder === item.id;
                const isDropTarget = dropTarget === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedFolder(item.id)}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDropTarget(item.id);
                    }}
                    onDragLeave={() => setDropTarget(null)}
                    onDrop={handleFolderDrop(item.id)}
                    className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all ${
                      isActive
                        ? "border-primary/30 bg-primary/10"
                        : "border-transparent bg-secondary/50 hover:bg-secondary"
                    } ${isDropTarget ? "ring-2 ring-primary/40" : ""}`}
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">
                      {item.count}
                    </span>
                  </button>
                );
              })}

              {folders.map((folder) => {
                const isActive = selectedFolder === folder.id;
                const isDropTarget = dropTarget === folder.id;

                return (
                  <div
                    key={folder.id}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDropTarget(folder.id);
                    }}
                    onDragLeave={() => setDropTarget(null)}
                    onDrop={handleFolderDrop(folder.id)}
                    className={`rounded-2xl border transition-all ${
                      isActive
                        ? "border-primary/30 bg-primary/10"
                        : "border-transparent bg-secondary/50"
                    } ${isDropTarget ? "ring-2 ring-primary/40" : ""}`}
                  >
                    <div className="flex items-center gap-2 px-4 py-3">
                      <button
                        onClick={() => setSelectedFolder(folder.id)}
                        className="flex flex-1 items-center justify-between text-left"
                      >
                        <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                          <FolderOpen className="h-4 w-4" />
                          {folder.name}
                        </span>
                        <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">
                          {folderCounts.get(folder.id) || 0}
                        </span>
                      </button>
                      <button
                        onClick={async () => {
                          if (
                            confirm(
                              `Excluir a pasta "${folder.name}"? As receitas continuarão salvas em "Sem pasta".`,
                            )
                          ) {
                            await deleteFolder(folder.id);
                            if (selectedFolder === folder.id) {
                              setSelectedFolder("all");
                            }
                            toast.success("Pasta removida.");
                          }
                        }}
                        className="rounded-full p-1 text-muted-foreground transition hover:bg-background hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 space-y-3 rounded-2xl border border-border/70 bg-background/80 p-4">
              <label className="text-sm font-medium text-foreground">
                Nova pasta
              </label>
              <Input
                value={newFolderName}
                onChange={(event) => setNewFolderName(event.target.value)}
                placeholder="Ex: Receitas da família"
              />
              <Button className="w-full gap-2" onClick={handleCreateFolder}>
                <FolderPlus className="h-4 w-4" />
                Criar pasta
              </Button>
            </div>
          </motion.aside>

          {/* Sidebar — mobile Sheet */}
          <Sheet open={folderSheetOpen} onOpenChange={setFolderSheetOpen}>
            <SheetContent side="left" className="w-80 overflow-y-auto p-0">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <Grip className="h-4 w-4 text-primary" />
                  Pastas
                </SheetTitle>
              </SheetHeader>
              <div className="px-6 pb-6">
                <p className="mb-4 text-sm leading-6 text-muted-foreground">
                  Organize suas receitas em pastas.
                </p>
                <div className="space-y-2">
                  {[
                    { id: "all", label: "Todas as receitas", icon: FolderOpen, count: recipes.length },
                    { id: "unfiled", label: "Sem pasta", icon: Inbox, count: folderCounts.get("unfiled") || 0 },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => { setSelectedFolder(item.id); setFolderSheetOpen(false); }}
                        className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all ${
                          selectedFolder === item.id
                            ? "border-primary/30 bg-primary/10"
                            : "border-transparent bg-secondary/50 hover:bg-secondary"
                        }`}
                      >
                        <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                          <Icon className="h-4 w-4" />
                          {item.label}
                        </span>
                        <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">
                          {item.count}
                        </span>
                      </button>
                    );
                  })}
                  {folders.map((folder) => (
                    <div
                      key={folder.id}
                      className={`rounded-2xl border transition-all ${
                        selectedFolder === folder.id
                          ? "border-primary/30 bg-primary/10"
                          : "border-transparent bg-secondary/50"
                      }`}
                    >
                      <div className="flex items-center gap-2 px-4 py-3">
                        <button
                          onClick={() => { setSelectedFolder(folder.id); setFolderSheetOpen(false); }}
                          className="flex flex-1 items-center justify-between text-left"
                        >
                          <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                            <FolderOpen className="h-4 w-4" />
                            {folder.name}
                          </span>
                          <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">
                            {folderCounts.get(folder.id) || 0}
                          </span>
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm(`Excluir a pasta "${folder.name}"?`)) {
                              await deleteFolder(folder.id);
                              if (selectedFolder === folder.id) setSelectedFolder("all");
                              toast.success("Pasta removida.");
                            }
                          }}
                          className="rounded-full p-1 text-muted-foreground transition hover:bg-background hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 space-y-3 rounded-2xl border border-border/70 bg-background/80 p-4">
                  <label className="text-sm font-medium text-foreground">Nova pasta</label>
                  <Input
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Ex: Receitas da família"
                  />
                  <Button className="w-full gap-2" onClick={handleCreateFolder}>
                    <FolderPlus className="h-4 w-4" />
                    Criar pasta
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <section>
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mb-8 space-y-4"
            >
              {/* Barra de busca + ações */}
              <div className="flex gap-2">
                {/* Botão de pastas — mobile only */}
                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0 lg:hidden"
                  onClick={() => setFolderSheetOpen(true)}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </Button>

                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Buscar por nome, ingrediente ou tag..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Favoritas */}
                <button
                  onClick={() => setShowFavorites(!showFavorites)}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                    showFavorites
                      ? "bg-destructive/10 text-destructive"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${showFavorites ? "fill-current" : ""}`} />
                  <span className="hidden sm:inline">Favoritas</span>
                </button>

                {/* Import IA */}
                <ImportRecipeDialog
                  shared={shared}
                  onQuickSave={handleQuickSave}
                  onRecipeImported={(recipe) =>
                    navigate("/nova-receita", { state: { importedRecipe: recipe } })
                  }
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm">
                <select
                  aria-label="Ordenar"
                  className="rounded-md border border-input bg-background px-3 py-2"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                >
                  {Object.entries(SORT_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Tempo de preparo"
                  className="rounded-md border border-input bg-background px-3 py-2"
                  value={maxTime ?? ""}
                  onChange={(e) => setMaxTime(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Qualquer tempo</option>
                  <option value="15">Até 15 min</option>
                  <option value="30">Até 30 min</option>
                  <option value="60">Até 1 hora</option>
                </select>
                {recipes.length > 0 && (
                  <Button variant="outline" onClick={() => setSelected(selected ? null : new Set())}>
                    {selected ? "Cancelar seleção" : "Selecionar"}
                  </Button>
                )}
              </div>

              {selected && (
                <div className="sticky top-20 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3 shadow-card">
                  <span role="status" className="flex-1 text-sm font-medium">
                    {selected.size} {selected.size === 1 ? "selecionada" : "selecionadas"}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelected(new Set([...selected, ...filteredRecipes.map((r) => r.id)]))}
                  >
                    Selecionar todas
                  </Button>
                  <Button size="sm" disabled={selected.size === 0} onClick={() => setSharingList(true)}>
                    Compartilhar por link
                  </Button>
                  <Button size="sm" variant="outline" disabled={selected.size === 0} onClick={() => setSending(true)}>
                    Enviar para um livro
                  </Button>
                </div>
              )}

              <CategoryFilter
                selectedCategories={selectedCategories}
                onToggleCategory={handleToggleCategory}
                showAll={selectedCategories.length === 0}
                onShowAll={handleShowAll}
              />
            </motion.section>

          {loading && (
            <div className="flex min-h-[30vh] items-center justify-center">
              <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
            </div>
          )}

          {!loading && error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center"
            >
              <h3 className="font-display text-xl font-semibold text-foreground">
                Falha ao carregar receitas
              </h3>
              <p className="mt-2 text-muted-foreground">{error.message}</p>
            </motion.div>
          )}

          {!loading && !error && filteredRecipes.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredRecipes.map((recipe, index) => (
                <div key={recipe.id} className="relative">
                  <RecipeCard
                    recipe={recipe}
                    index={index}
                    folder={
                      folders.find((folder) => folder.id === recipe.folderId) ||
                      null
                    }
                  />
                  {selected && (
                    <button
                      type="button"
                      aria-label={`Selecionar ${recipe.title}`}
                      aria-pressed={selected.has(recipe.id)}
                      onClick={() => toggleSelected(recipe.id)}
                      className={`absolute inset-0 z-10 flex items-start justify-end rounded-2xl border-4 p-3 ${
                        selected.has(recipe.id) ? "border-primary bg-primary/10" : "border-transparent"
                      }`}
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-primary bg-background text-primary">
                        {selected.has(recipe.id) ? "✓" : ""}
                      </span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : null}

          {!loading && !error && recipes.length === 0 ? (
            <div className="flex flex-col items-center py-20 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <ChefHat className="h-8 w-8 text-primary" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-foreground">
                Cole um link para começar
              </h2>
              <p className="mt-2 max-w-sm text-muted-foreground">
                Importe de um site, de um texto ou de uma foto. Ou escreva a sua.
              </p>
              <div className="mt-4 flex gap-2">
                <ImportRecipeDialog
                  onQuickSave={handleQuickSave}
                  onRecipeImported={(recipe) =>
                    navigate("/nova-receita", { state: { importedRecipe: recipe } })
                  }
                />
                <Button size="sm" onClick={() => navigate("/nova-receita")}>
                  Escrever receita
                </Button>
              </div>
            </div>
          ) : null}

          {!loading && !error && recipes.length > 0 && filteredRecipes.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
                <ChefHat className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-foreground">
                Nenhuma receita encontrada
              </h3>
              <p className="mt-2 text-muted-foreground">
                Tente ajustar os filtros, mudar de pasta ou adicionar uma nova receita.
              </p>
            </motion.div>
          ) : null}
          </section>
        </div>
        <ShareListDialog
          recipes={recipes.filter((r) => selected?.has(r.id))}
          open={sharingList}
          onOpenChange={setSharingList}
        />
        <AddToBookDialog
          recipes={recipes.filter((r) => selected?.has(r.id))}
          open={sending}
          onOpenChange={setSending}
          onSent={() => setSelected(null)}
        />
      </main>
    </div>
  );
};

export default Index;
