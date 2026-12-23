import { useEffect } from "react";
import { Link } from "react-router-dom";
import { LegalLinks } from "@/components/LegalLinks";
import { LEGAL_UPDATED, LegalDoc } from "@/content/legal";

export default function Legal({ doc }: { doc: LegalDoc }) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${doc.title} | Hub Receitas`;
    window.scrollTo(0, 0);
    return () => {
      document.title = previous;
    };
  }, [doc]);

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto max-w-2xl px-4 py-10">
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
          ← Hub Receitas
        </Link>
        <h1 className="mt-6 font-display text-3xl font-bold text-foreground">{doc.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Última atualização: {LEGAL_UPDATED}</p>
        {doc.sections.map(({ heading, blocks }) => (
          <section key={heading} className="mt-8 space-y-3">
            <h2 className="font-display text-xl font-semibold text-foreground">{heading}</h2>
            {blocks.map((block, index) =>
              Array.isArray(block) ? (
                <ul key={index} className="list-disc space-y-1 pl-5 text-muted-foreground">
                  {block.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p key={index} className="text-muted-foreground">
                  {block}
                </p>
              ),
            )}
          </section>
        ))}
        <LegalLinks className="mt-12 border-t border-border pt-6" />
      </main>
    </div>
  );
}
