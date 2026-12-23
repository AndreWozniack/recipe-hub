import { Link } from "react-router-dom";
import { REFUND, TERMS } from "@/content/legal";

export function LegalLinks({ className = "" }) {
  return (
    <nav aria-label="Termos" className={`flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs ${className}`}>
      {[TERMS, REFUND].map((doc) => (
        <Link key={doc.path} to={doc.path} className="text-muted-foreground underline hover:text-foreground">
          {doc.title}
        </Link>
      ))}
    </nav>
  );
}
