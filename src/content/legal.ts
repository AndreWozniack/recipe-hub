export interface LegalDoc {
  path: string;
  title: string;
  /** Parágrafo (string) ou lista (array). */
  sections: { heading: string; blocks: (string | string[])[] }[];
}

export const LEGAL_UPDATED = "23 de dezembro de 2026";
export const LEGAL_EMAIL = "andre_fabriciow@hotmail.com";

export const TERMS: LegalDoc = {
  path: "/termos",
  title: "Termos de Uso",
  sections: [
    {
      heading: "1. Quem somos",
      blocks: [
        "O Hub Receitas (https://receitas.wozniack.com.br) é oferecido por André Fabricio Wozniack, CNPJ 57.957.256/0001-09, Av. Carlos Eduardo Nichele, 1140, Fazenda Rio Grande - PR, CEP 83833-022.",
        `Contato: ${LEGAL_EMAIL}.`,
        "Ao criar uma conta ou usar o serviço, você concorda com estes termos.",
      ],
    },
    {
      heading: "2. O serviço",
      blocks: [
        "O Hub Receitas permite guardar e organizar receitas, criar livros de receitas compartilhados, planejar a semana, montar listas de compras, cozinhar passo a passo e usar recursos de inteligência artificial (IA) para importar e adaptar receitas.",
      ],
    },
    {
      heading: "3. Conta",
      blocks: [
        [
          "Você é responsável por manter o acesso à sua conta em segurança e pelo que for feito com ela.",
          "Para assinar um plano pago é preciso ter 18 anos ou mais, ou a autorização de um responsável.",
          `Para excluir sua conta e seus dados, escreva para ${LEGAL_EMAIL}. Cancele a assinatura antes, se houver.`,
        ],
      ],
    },
    {
      heading: "4. Seu conteúdo",
      blocks: [
        [
          "As receitas, fotos e textos que você adiciona continuam sendo seus.",
          "Você nos autoriza a armazenar, processar e exibir esse conteúdo apenas para o funcionamento do serviço.",
          "Só envie conteúdo que você tenha o direito de usar.",
          "Links públicos: quem tiver o link de uma receita compartilhada consegue vê-la.",
          "Livros compartilhados: os participantes têm acesso às receitas do livro.",
        ],
      ],
    },
    {
      heading: "5. Recursos de inteligência artificial",
      blocks: [
        [
          "Para gerar os resultados, o texto, a foto ou o link que você envia é processado por um fornecedor externo de IA (Anthropic).",
          "Resultados podem ser guardados por até 30 dias, sem vínculo com a sua conta, para reaproveitamento em pedidos idênticos.",
          "A IA pode errar. Confira sempre ingredientes, quantidades, tempos, temperaturas e alérgenos antes de cozinhar. As respostas não substituem orientação médica ou nutricional.",
        ],
      ],
    },
    {
      heading: "6. Planos e pagamento",
      blocks: [
        ["Gratuito: R$ 0, com 30 usos de IA por mês.", "Premium: R$ 9,90 por mês, com 150 usos de IA por mês."],
        "A cota se renova no início de cada mês e não acumula. O Premium é cobrado todo mês no cartão, com renovação automática, até você cancelar.",
        "O pagamento é processado pela Stripe. Não armazenamos o número do seu cartão. Se uma cobrança falhar, os benefícios do Premium podem ser suspensos até a regularização.",
        "Mudanças de preço serão avisadas com pelo menos 30 dias de antecedência e só valem a partir da cobrança seguinte. Cancelamento e reembolso seguem a Política de Reembolso.",
      ],
    },
    {
      heading: "7. Uso aceitável",
      blocks: [
        "Não é permitido usar o serviço para atividades ilegais, publicar conteúdo que viole direitos de terceiros, tentar acessar dados de outras pessoas, contornar limites de uso ou automatizar pedidos de forma abusiva.",
        "Podemos suspender ou encerrar contas que descumpram estes termos. Se uma conta paga for encerrada sem culpa do usuário, devolvemos o valor proporcional ao período não usado.",
      ],
    },
    {
      heading: "8. Disponibilidade e responsabilidade",
      blocks: [
        "Trabalhamos para manter o serviço no ar, mas pode haver falhas e interrupções. Guarde cópia das receitas que forem importantes para você. Nada nestes termos limita direitos garantidos pelo Código de Defesa do Consumidor.",
      ],
    },
    {
      heading: "9. Privacidade",
      blocks: [
        `Usamos dados como nome, e-mail, o conteúdo que você cria e os registros de uso apenas para operar o serviço, seguindo a Lei Geral de Proteção de Dados (Lei 13.709/2018). Pedidos sobre seus dados: ${LEGAL_EMAIL}.`,
      ],
    },
    {
      heading: "10. Mudanças nos termos",
      blocks: [
        "Podemos atualizar estes termos. Mudanças relevantes serão avisadas no site ou por e-mail. Se não concordar, você pode cancelar e encerrar a conta.",
      ],
    },
    { heading: "11. Lei e foro", blocks: ["Valem as leis do Brasil. Fica eleito o foro do domicílio do consumidor."] },
  ],
};

export const REFUND: LegalDoc = {
  path: "/reembolso",
  title: "Política de Cancelamento e Reembolso",
  sections: [
    {
      heading: "Cancelamento",
      blocks: [
        "Você pode cancelar quando quiser, sem multa: Perfil → Gerenciar assinatura → Cancelar.",
        "O cancelamento vale ao final do período já pago. Até lá o Premium continua ativo e não há nova cobrança. Depois, sua conta volta ao plano gratuito e suas receitas são mantidas.",
      ],
    },
    {
      heading: "Arrependimento em até 7 dias",
      blocks: [
        "Nos 7 dias corridos seguintes à contratação, você pode desistir e receber o valor integral de volta, mesmo que já tenha usado o serviço (art. 49 do Código de Defesa do Consumidor).",
        `Escreva para ${LEGAL_EMAIL} com o e-mail da sua conta. O Premium é encerrado junto com o reembolso.`,
      ],
    },
    {
      heading: "Depois dos 7 dias",
      blocks: [
        "Não devolvemos valores proporcionais de um mês já iniciado. Há reembolso em caso de:",
        [
          "cobrança em duplicidade ou indevida;",
          "falha nossa que impeça o uso do Premium por período relevante;",
          "encerramento do serviço ou da sua conta sem culpa sua, proporcional ao período não usado.",
        ],
      ],
    },
    {
      heading: "Como o reembolso é feito",
      blocks: [
        "O valor volta para o mesmo cartão usado na compra. Fazemos o pedido em até 5 dias úteis após a confirmação. O crédito aparece conforme o prazo da operadora do cartão, normalmente em até duas faturas.",
      ],
    },
    { heading: "Contato", blocks: [`André Fabricio Wozniack, CNPJ 57.957.256/0001-09: ${LEGAL_EMAIL}.`] },
  ],
};
