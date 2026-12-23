import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { isAdmin } from "@/lib/adminApi";

/** Só monta com o menu aberto, então a API é consultada apenas quando preciso. */
export function AdminMenuItem({ uid }: { uid: string }) {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let active = true;
    void isAdmin(uid).then((result) => active && setAllowed(result));
    return () => {
      active = false;
    };
  }, [uid]);

  if (!allowed) return null;

  return (
    <DropdownMenuItem asChild>
      <Link to="/admin" className="cursor-pointer">
        <Shield className="mr-2 h-4 w-4" />
        Painel
      </Link>
    </DropdownMenuItem>
  );
}
