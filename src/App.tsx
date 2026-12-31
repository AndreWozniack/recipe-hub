import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { RecipeProvider } from "@/contexts/RecipeContext";
import { AuthProvider } from "@/auth/AuthContext";
import { APP_CHECK_SITE_KEY, authConfig } from "@/auth/authConfig";
import { getOrCreateFirebaseApp } from "@/lib/firebase";
import { initAppCheck } from "@/lib/appCheck";
import { initializeRepository } from "@/data/repositories";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Index from "./pages/Index";
import NewRecipe from "./pages/NewRecipe";
import ImportShared from "./pages/ImportShared";
import MealPlanPage from "./pages/MealPlanPage";
import ShoppingListPage from "./pages/ShoppingListPage";
import RecipeDetail from "./pages/RecipeDetail";
import SharedRecipe from "./pages/SharedRecipe";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import UserProfile from "./pages/UserProfile";
import BatchImport from "./pages/BatchImport";
import EditRecipe from "./pages/EditRecipe";
import Landing from "./pages/Landing";
import { MarketingPage } from "@/marketing/MarketingPage";
import { PAGES } from "@/marketing/pages";
import { hasSessionHint } from "@/lib/sessionHint";
import Legal from "./pages/Legal";
import { REFUND, TERMS } from "@/content/legal";
import { useAuth } from "@/auth/AuthContext";
import CookRecipe from "./pages/CookRecipe";
import Books from "./pages/Books";
import BookDetail from "./pages/BookDetail";
import BookRecipeView from "./pages/BookRecipeView";
import BookRecipeEdit from "./pages/BookRecipeEdit";
import JoinBook, { PENDING_INVITE_KEY } from "./pages/JoinBook";
import { PENDING_SAVE_KEY } from "@/lib/recipeSharing";

const queryClient = new QueryClient();

initAppCheck(getOrCreateFirebaseApp(authConfig.firebaseConfig!), APP_CHECK_SITE_KEY);

initializeRepository({
  provider: "firebase",
  firebaseConfig: authConfig.firebaseConfig!,
});

// Só o dono usa: fica fora do pacote principal.
const Admin = lazy(() => import("./pages/Admin"));

const HomeRoute = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    // Visitante vê a landing de imediato, igual à que já veio no HTML.
    if (!hasSessionHint()) return <Landing />;
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (isAuthenticated) {
    const pendingInvite = localStorage.getItem(PENDING_INVITE_KEY);
    if (pendingInvite) return <Navigate to={`/convite/${pendingInvite}`} replace />;
    const pendingSave = sessionStorage.getItem(PENDING_SAVE_KEY);
    if (pendingSave) return <Navigate to={`/compartilhar/${pendingSave}?salvar=1`} replace />;
    return <Index />;
  }
  return <Landing />;
};

const App = () => (
  <ErrorBoundary>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider config={authConfig}>
          <RecipeProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
              <Route path="/auth" element={<Auth />} />
              {PAGES.slice(1).map((page) => (
                <Route key={page.path} path={page.path} element={<MarketingPage page={page} />} />
              ))}
              {[TERMS, REFUND].map((doc) => (
                <Route key={doc.path} path={doc.path} element={<Legal doc={doc} />} />
              ))}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={null}>
                      <Admin />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route path="/importar" element={<ImportShared />} />
              <Route
                path="/semana"
                element={
                  <ProtectedRoute>
                    <MealPlanPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/compartilhar/:shareId" element={<SharedRecipe />} />
              <Route
                path="/"
                element={<HomeRoute />}
              />
              <Route
                path="/nova-receita"
                element={
                  <ProtectedRoute>
                    <NewRecipe />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/receita/:id"
                element={
                  <ProtectedRoute>
                    <RecipeDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/receita/:id/editar"
                element={
                  <ProtectedRoute>
                    <EditRecipe />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/receita/:id/fazer"
                element={
                  <ProtectedRoute>
                    <CookRecipe />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lista-de-compras"
                element={
                  <ProtectedRoute>
                    <ShoppingListPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/perfil"
                element={
                  <ProtectedRoute>
                    <UserProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/importar-lote"
                element={
                  <ProtectedRoute>
                    <BatchImport />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/livros"
                element={
                  <ProtectedRoute>
                    <Books />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/livros/:bookId"
                element={
                  <ProtectedRoute>
                    <BookDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/livros/:bookId/nova"
                element={
                  <ProtectedRoute>
                    <BookRecipeEdit />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/livros/:bookId/receita/:recipeId"
                element={
                  <ProtectedRoute>
                    <BookRecipeView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/livros/:bookId/receita/:recipeId/editar"
                element={
                  <ProtectedRoute>
                    <BookRecipeEdit />
                  </ProtectedRoute>
                }
              />
              <Route path="/convite/:code" element={<JoinBook />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </RecipeProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;
