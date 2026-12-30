export const SITE_URL = "https://receitas.wozniack.com.br";

export interface MarketingPageData {
  path: string;
  /** Nome curto, usado nos links entre páginas. */
  label: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  cta: string;
  stepsTitle: string;
  steps: { title: string; text: string }[];
  /** Desenho da tela: o que entra e o que o app devolve. */
  demo: { from: string; input: string[]; to: string; output: string[] };
  faq: { question: string; answer: string }[];
}

const COST = {
  question: "É grátis?",
  answer:
    "Começar é grátis. A importação com IA tem um limite mensal, e o plano Premium aumenta esse limite.",
};

export const PAGES: MarketingPageData[] = [
  {
    path: "/",
    label: "Início",
    title: "Hub Receitas: o livro de receitas digital da sua família",
    description:
      "Guarde receitas por link ou foto do caderno, consulte sem bagunça, ajuste porções e compartilhe livros e listas de compras com a família.",
    h1: "As receitas da sua família em um livro fácil de abrir e dividir",
    intro:
      "Reúna em um só lugar os links salvos, as páginas do caderno antigo e os pratos que todo mundo pede. Folheie sem propaganda na hora de cozinhar, aumente as porções em um toque e compartilhe com quem cozinha com você.",
    cta: "Começar meu livro grátis",
    stepsTitle: "Como funciona",
    steps: [
      { title: "Coloque a receita", text: "Cole um link ou um texto, tire uma foto do caderno ou digite você mesmo." },
      { title: "Ingredientes e passos vêm separados", text: "Revise rapidamente, ajuste o que preferir e salve no seu livro." },
      { title: "Cozinhe ou compartilhe", text: "Abra na bancada, aumente as porções e mande para a família ou para o mercado." },
    ],
    demo: {
      from: "Um link, uma foto ou um texto",
      input: ["receitas.exemplo.com/bolo-de-cenoura"],
      to: "Vira uma receita organizada",
      output: ["Bolo de cenoura", "3 cenouras · 4 ovos · 2 xícaras de farinha", "1. Bata no liquidificador…"],
    },
    faq: [
      {
        question: "Minha família precisa criar conta para ver uma receita?",
        answer:
          "Não para ver uma receita enviada por link: ela abre na hora no navegador. Se quiserem montar um livro juntos e adicionar receitas, basta aceitar seu convite.",
      },
      COST,
      {
        question: "Preciso instalar alguma coisa?",
        answer:
          "Não. Funciona no navegador do celular e do computador, e pode ser adicionado à tela inicial como um aplicativo.",
      },
      {
        question: "Funciona sem internet?",
        answer: "As receitas já abertas no aparelho continuam disponíveis quando a conexão cai.",
      },
    ],
  },
  {
    path: "/importar-receita-da-internet",
    label: "Salvar receitas da internet",
    title: "Como salvar receitas da internet · Hub Receitas",
    description:
      "Cole o link ou o texto de uma receita e guarde só o que importa: ingredientes e modo de preparo, no seu livro digital.",
    h1: "Salve receitas da internet sem perder o link",
    intro:
      "Favoritos se acumulam, páginas saem do ar e o print some na galeria. Cole o link no Hub Receitas e a receita fica no seu livro, com ingredientes e passos separados.",
    cta: "Salvar minha primeira receita",
    stepsTitle: "Como importar uma receita por link",
    steps: [
      { title: "Copie o endereço", text: "Na página da receita, copie o link ou o texto inteiro." },
      { title: "Cole no app", text: "Toque em “Importar com IA” e cole. Funciona com a maioria dos sites de receitas." },
      { title: "Revise e salve", text: "Confira ingredientes e preparo, escolha as categorias e guarde." },
    ],
    demo: {
      from: "Você cola",
      input: ["https://receitas.exemplo.com/risoto-de-cogumelos"],
      to: "O app guarda",
      output: ["Risoto de cogumelos", "Ingredientes separados, com quantidades", "Modo de preparo em passos"],
    },
    faq: [
      {
        question: "Funciona com qualquer site?",
        answer:
          "Funciona com a maioria dos sites de receitas. Se um link não der certo, copie o texto da receita e cole no lugar do link.",
      },
      {
        question: "Posso mandar o link direto do celular?",
        answer:
          "Sim, em aparelhos com suporte: com o app instalado na tela inicial, use “Compartilhar” no navegador e escolha o Hub Receitas.",
      },
      COST,
    ],
  },
  {
    path: "/digitalizar-caderno-de-receitas",
    label: "Digitalizar o caderno",
    title: "Digitalizar caderno de receitas por foto · Hub Receitas",
    description:
      "Fotografe a página do caderno, o recorte de revista ou o print e transforme em receita digital, sem digitar tudo.",
    h1: "Digitalize o caderno de receitas da família",
    intro:
      "A letra da avó vai apagando e a folha solta se perde. Tire uma foto da página e o Hub Receitas transforma em receita digital, para guardar e dividir com a família.",
    cta: "Digitalizar uma receita",
    stepsTitle: "Como digitalizar por foto",
    steps: [
      { title: "Fotografe a página", text: "Deixe o texto inteiro visível e bem iluminado." },
      { title: "Envie a foto", text: "Toque em “Importar com IA”, escolha “Foto” e envie a imagem." },
      { title: "Confira o resultado", text: "Letra manuscrita pode gerar erros: revise antes de salvar." },
    ],
    demo: {
      from: "Uma foto do caderno",
      input: ["Pudim da vó Lúcia", "1 lata de leite condensado, 3 ovos…"],
      to: "Vira receita digital",
      output: ["Pudim da vó Lúcia", "Ingredientes e passos editáveis", "Pronto para compartilhar"],
    },
    faq: [
      {
        question: "Lê letra escrita à mão?",
        answer:
          "Lê, mas o resultado depende da letra e da foto. Sempre confira quantidades antes de salvar.",
      },
      {
        question: "Serve para recorte de revista e print de vídeo?",
        answer: "Sim. Livro, caderno, recorte e print funcionam do mesmo jeito.",
      },
      COST,
    ],
  },
  {
    path: "/lista-de-compras-de-receitas",
    label: "Lista de compras",
    title: "Lista de compras a partir de receitas · Hub Receitas",
    description:
      "Escolha as receitas e receba a lista de compras com os ingredientes somados e separados por corredor.",
    h1: "Lista de compras pronta a partir das suas receitas",
    intro:
      "Somar ingredientes de três receitas no papel dá trabalho, e sempre falta alguma coisa. Escolha o que vai cozinhar e o Hub Receitas monta a lista para o mercado.",
    cta: "Montar minha lista",
    stepsTitle: "Como montar a lista",
    steps: [
      { title: "Escolha as receitas", text: "Adicione à lista o que você vai cozinhar, ou planeje o cardápio da semana." },
      { title: "Receba a lista somada", text: "Ingredientes repetidos são somados e separados por corredor." },
      { title: "Vá ao mercado", text: "Marque o que já pegou, inclua itens avulsos e envie a lista para alguém." },
    ],
    demo: {
      from: "Suas receitas",
      input: ["Bolo de cenoura: 4 ovos", "Pudim: 3 ovos"],
      to: "Sua lista",
      output: ["Ovos: 7", "Separado por corredor", "Itens avulsos junto"],
    },
    faq: [
      {
        question: "E o que eu já tenho em casa?",
        answer: "Marque na despensa o que você sempre tem e esses itens ficam fora da lista.",
      },
      {
        question: "Consigo mandar a lista para outra pessoa?",
        answer: "Sim. Copie a lista ou envie pelo WhatsApp.",
      },
      COST,
    ],
  },
];
