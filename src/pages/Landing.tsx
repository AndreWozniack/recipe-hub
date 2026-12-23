import { Link } from "react-router-dom";
import { ChefHat, ClipboardList, Camera, LinkIcon, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: LinkIcon,
    title: "Da internet",
    description: "Cole o link e a receita entra no seu livro, com ingredientes e passos separados.",
  },
  {
    icon: Camera,
    title: "Do caderno da sua mãe",
    description: "Tire uma foto da página, do recorte ou do print. Não precisa digitar.",
  },
  {
    icon: Share2,
    title: "Para quem você quiser",
    description: "Mande uma receita por link ou monte um livro em conjunto com a família.",
  },
  {
    icon: ClipboardList,
    title: "Na hora das compras",
    description: "Escolha as receitas e a lista sai somada e separada por corredor.",
  },
];

export default function Landing() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary">
              <ChefHat className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-semibold text-foreground">Minhas Receitas</span>
          </div>
          <Button variant="ghost" asChild>
            <Link to="/auth">Entrar</Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl flex-1 px-4 py-12 sm:py-20">
        <h1 className="font-display text-4xl font-bold text-foreground sm:text-5xl">
          Seu livro de receitas, sempre com você
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Guarde as receitas da internet e as de família no mesmo lugar, compartilhe e leve a lista pronta
          para o mercado.
        </p>
        <Button size="lg" className="mt-8" asChild>
          <Link to="/auth">Começar meu livro</Link>
        </Button>

        <ul className="mt-14 grid gap-4 sm:grid-cols-2">
          {features.map(({ icon: Icon, title, description }) => (
            <li key={title} className="rounded-2xl bg-card p-6 shadow-card">
              <Icon className="h-6 w-6 text-primary" />
              <h2 className="mt-3 font-display text-xl font-semibold text-foreground">{title}</h2>
              <p className="mt-1 text-muted-foreground">{description}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
