import { Navigate, useSearchParams } from "react-router-dom";
import { parseShared, storePendingShare } from "@/lib/shareTarget";

/** Destino do "Compartilhar para o app": guarda o conteúdo e abre a tela inicial. */
export default function ImportShared() {
  const [params] = useSearchParams();
  const shared = parseShared(params);
  if (shared) storePendingShare(shared);
  return <Navigate to="/" replace />;
}
