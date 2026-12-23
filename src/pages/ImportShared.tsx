import { Navigate, useSearchParams } from "react-router-dom";
import { parseShared, storePendingShare } from "@/lib/shareTarget";
import { shareIdFromUrl } from "@/lib/recipeSharing";

/** Destino do "Compartilhar para o app": guarda o conteúdo e abre a tela inicial. */
export default function ImportShared() {
  const [params] = useSearchParams();
  const shared = parseShared(params);
  const shareId = shared?.url ? shareIdFromUrl(shared.url) : null;
  if (shareId) return <Navigate to={`/compartilhar/${shareId}`} replace />;
  if (shared) storePendingShare(shared);
  return <Navigate to="/" replace />;
}
