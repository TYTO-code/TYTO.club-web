/**
 * Textos da página de tutoriais e dos tours, em pt, en e es. Só texto: a estrutura (quais tutoriais,
 * passos e alvos) fica em `src/data/tutorials.ts`. O texto descreve só o que as telas já fazem. Para
 * mudar uma frase, mude aqui nos três idiomas; `src/utils/tutorials.test.ts` falha se faltar algum.
 */
import type { TutorialGroup, TutorialId } from '../data/tutorials';

export interface TutorialText {
  title: string;
  summary: string;
  steps: Record<string, { title: string; text: string }>;
}

export interface TutorialsContent {
  page: {
    title: string;
    subtitle: string;
    start: string;
    stepsOne: string;
    stepsMany: string;
    guide: string;
    navHint: string;
  };
  ui: { next: string; back: string; done: string; skip: string; progress: string };
  groups: Record<TutorialGroup, string>;
  tutorials: Record<TutorialId, TutorialText>;
}

const pt: TutorialsContent = {
  page: {
    title: 'Tutoriais',
    subtitle: 'Escolha um assunto e a TYTO mostra, na própria tela, onde clicar. Nada é enviado ou aceito durante o tour.',
    start: 'Começar',
    stepsOne: '1 passo',
    stepsMany: '{count} passos',
    guide: 'Guia geral',
    navHint: 'Setas do teclado avançam e voltam; Esc fecha o tour.',
  },
  ui: { next: 'Próximo', back: 'Voltar', done: 'Concluir', skip: 'Pular', progress: '{current} de {total}' },
  groups: { dracmas: 'Dracmas', missions: 'Missões', community: 'Comunidade', account: 'Sua conta' },
  tutorials: {
    overview: {
      title: 'Visão geral da plataforma',
      summary: 'Um passeio de 11 passos pelas áreas principais: Domus, missões, patentes, Dracmas, duelos, mapa e estudos.',
      steps: {},
    },
    'send-dracmas': {
      title: 'Enviar Dracmas a um membro',
      summary: 'Do saldo à confirmação: escolher quem recebe, o valor e revisar antes de enviar.',
      steps: {
        balance: {
          title: 'Seu saldo',
          text: 'Aqui no Domus está o seu saldo de Dracmas. O envio sempre sai dele, e nunca pode passar do que você tem.',
        },
        open: {
          title: 'Abra o envio',
          text: 'O botão "Enviar Dracmas" abre o formulário. Toque em Próximo e eu abro para você.',
        },
        recipient: {
          title: 'Para quem',
          text: 'Busque o membro pelo nome (a busca ignora acento e maiúscula) e escolha na lista. Só nome e patente aparecem, nunca o saldo dos outros.',
        },
        amount: {
          title: 'Quanto',
          text: 'Digite o valor ou use "Máx" para usar todo o saldo. O campo avisa se o valor passa do que você tem.',
        },
        review: {
          title: 'Revise e confirme',
          text: '"Revisar" mostra para quem vai, quanto e como fica o seu saldo, antes de qualquer envio. A transferência só acontece quando você confirma, e é definitiva: só quem recebe pode devolver.',
        },
      },
    },
    'wallet-statement': {
      title: 'Ler a Carteira e o extrato',
      summary: 'Saldo, propensão futura e o extrato auditável de cada movimentação.',
      steps: {
        balance: {
          title: 'Saldo atual',
          text: 'O topo da Carteira mostra quantos Dracmas você tem agora.',
        },
        forecast: {
          title: 'Propensão futura',
          text: 'Uma projeção simples a partir do seu ritmo dos últimos dias. Não é promessa: é "se esse ritmo continuar, é isso que dá".',
        },
        statement: {
          title: 'Extrato auditável',
          text: 'Cada entrada e saída de Dracmas fica registrada aqui, com o motivo. O extrato sempre bate com o saldo.',
        },
      },
    },
    'accept-mission': {
      title: 'Aceitar uma missão',
      summary: 'Encontrar uma missão no mural, ler os detalhes e assinar o contrato.',
      steps: {
        scope: {
          title: 'Escolha o tipo',
          text: 'Alterne entre todas as missões, as públicas e as de projeto. Missões de projeto só aparecem para quem participa dele.',
        },
        search: {
          title: 'Busque e filtre',
          text: 'Procure pelo nome e filtre por categoria para achar uma missão do seu nível e do seu interesse.',
        },
        card: {
          title: 'Abra uma missão',
          text: 'Cada cartão é uma missão. Clique para ver descrição, recompensa e patente mínima. Toque em Próximo e eu abro uma para você.',
        },
        accept: {
          title: 'Assine o contrato',
          text: 'Este botão aceita a missão e ela passa a aparecer nos seus contratos ativos no Domus. Se a sua patente ainda não alcança a missão, aparece o aviso de patente mínima no lugar.',
        },
      },
    },
    'finish-mission': {
      title: 'Concluir e enviar uma missão',
      summary: 'Do contrato ativo ao envio da conclusão, e o que acontece nas missões da comunidade.',
      steps: {
        contracts: {
          title: 'Seus contratos ativos',
          text: 'As missões que você aceitou ficam aqui, no Domus, com a recompensa em XP e Dracmas.',
        },
        finish: {
          title: 'Finalizar',
          text: 'Quando terminar o trabalho, use "Finalizar" no contrato. Clicar abre o contrato com os detalhes; o envio acontece pelo botão do próprio contrato.',
        },
        review: {
          title: 'E se for missão da comunidade?',
          text: 'Missões da comunidade não pagam na hora: o contrato fica "aguardando confirmação" até um Conselheiro, o Rex ou um admin conferir. Se recusarem, aparece o motivo e você pode reenviar.',
        },
      },
    },
    'challenge-duel': {
      title: 'Desafiar um membro para um duelo',
      summary: 'Do perfil de um membro ao desafio com aposta de Dracmas, e como o duelo termina.',
      steps: {
        search: {
          title: 'Encontre o membro',
          text: 'Busque pelo nome na lista de membros.',
        },
        card: {
          title: 'Abra o perfil',
          text: 'Clique no cartão do membro para ver o perfil completo. Toque em Próximo e eu abro um para você.',
        },
        challenge: {
          title: 'Desafie',
          text: '"Desafiar para um duelo" abre o formulário do desafio. Você não pode desafiar a si mesmo.',
        },
        flow: {
          title: 'Como o duelo segue',
          text: 'O outro membro aceita ou recusa. Se aceitar, o resultado é reportado e confirmado, e só então a aposta é paga. Em caso de contestação, o Conselho arbitra. Acompanhe tudo em Duelos.',
        },
      },
    },
    'polis-map': {
      title: 'Explorar o Mapa das Pólis',
      summary: 'Ler o globo, achar uma Pólis na lista e abrir o cartão dela, inclusive para doar ao Pote Régio.',
      steps: {
        globe: {
          title: 'O globo',
          text: 'Cada ponto é uma Pólis, a cidade onde há membros. Arraste para girar e clique em um ponto para abri-lo.',
        },
        list: {
          title: 'A lista de Pólis',
          text: 'Tudo o que o globo mostra também está nesta lista, que funciona com teclado. Cada linha traz o país e quantos membros a Pólis tem.',
        },
        polis: {
          title: 'Escolha uma Pólis',
          text: 'Selecionar uma Pólis abre o cartão dela. Toque em Próximo e eu seleciono a primeira para você.',
        },
        card: {
          title: 'O cartão e o Pote Régio',
          text: 'O cartão mostra os dados da Pólis. Logo abaixo, quando o reino tem Pote (ou é o seu), aparece "Doar ao Pote": é por aqui que se doa Dracmas, com o seu nome no histórico.',
        },
      },
    },
    'study-links': {
      title: 'Guardar suas notas de estudo',
      summary: 'Links de Notas na conta, Central de Notas e snippets de código.',
      steps: {
        links: {
          title: 'Links de Notas',
          text: 'Guarde atalhos para as suas notas no GitHub, Notion, Obsidian, Google Docs e outros, com tags. Ficam na sua conta e são privados por padrão.',
        },
        notes: {
          title: 'Central de Notas',
          text: 'Um bloco de notas rápido. Atenção: ele fica só neste navegador, não vai para a sua conta.',
        },
        snippets: {
          title: 'Code Snippets',
          text: 'Trechos de código que você quer reaproveitar. Assim como a Central de Notas, ficam só neste navegador.',
        },
      },
    },
    'edit-profile': {
      title: 'Completar o seu perfil',
      summary: 'Foto, tecnologias e links: o que falta para o perfil contar como completo.',
      steps: {
        avatar: {
          title: 'Abra o editor',
          text: 'O editor abre ao clicar na sua foto, no canto do menu do topo (no celular, ela fica dentro do menu ☰). Toque em Próximo e eu abro para você.',
        },
        name: {
          title: 'Nome de exibição',
          text: 'É o nome que os outros membros veem nas listas, nos duelos e no mapa.',
        },
        stack: {
          title: 'Tech stack',
          text: 'Adicione as tecnologias que você usa. Um perfil completo tem foto, pelo menos uma tecnologia e um link (GitHub, LinkedIn ou site).',
        },
        save: {
          title: 'Salve',
          text: 'Nada muda até você salvar. Com o GitHub preenchido, a atividade da organização acende a sua Pólis no mapa.',
        },
      },
    },
    customize: {
      title: 'Deixar a plataforma do seu jeito',
      summary: 'Tema, plano de fundo, idioma, sons e e-mails.',
      steps: {
        theme: {
          title: 'Tema',
          text: 'Troque o visual da plataforma. A escolha fica salva neste navegador.',
        },
        background: {
          title: 'Plano de fundo',
          text: 'Escolha uma imagem da galeria, uma cor ou uma imagem do seu aparelho. A imagem do aparelho nunca sai dele.',
        },
        language: {
          title: 'Idioma',
          text: 'Português, inglês ou espanhol. Fica salvo na sua conta e a página recarrega para aplicar.',
        },
        sounds: {
          title: 'Sons',
          text: 'Os efeitos sonoros vêm desligados. Aqui você liga, ajusta o volume e silencia cada som separadamente.',
        },
        email: {
          title: 'E-mails',
          text: 'Escolha quais avisos você quer receber por e-mail.',
        },
      },
    },
  },
};

const en: TutorialsContent = {
  page: {
    title: 'Tutorials',
    subtitle: 'Pick a topic and TYTO shows you, on the screen itself, where to click. Nothing is sent or accepted during a tour.',
    start: 'Start',
    stepsOne: '1 step',
    stepsMany: '{count} steps',
    guide: 'General guide',
    navHint: 'Arrow keys move forward and back; Esc closes the tour.',
  },
  ui: { next: 'Next', back: 'Back', done: 'Finish', skip: 'Skip', progress: '{current} of {total}' },
  groups: { dracmas: 'Dracmas', missions: 'Missions', community: 'Community', account: 'Your account' },
  tutorials: {
    overview: {
      title: 'Platform overview',
      summary: 'An 11-step walk through the main areas: Domus, missions, ranks, Dracmas, duels, map and study.',
      steps: {},
    },
    'send-dracmas': {
      title: 'Send Dracmas to a member',
      summary: 'From your balance to confirmation: pick who receives, the amount, and review before sending.',
      steps: {
        balance: {
          title: 'Your balance',
          text: 'Your Dracma balance is right here in Domus. A transfer always comes out of it and can never exceed what you have.',
        },
        open: {
          title: 'Open the transfer',
          text: 'The "Send Dracmas" button opens the form. Press Next and I will open it for you.',
        },
        recipient: {
          title: 'Who gets it',
          text: 'Search the member by name (the search ignores accents and case) and pick from the list. Only name and rank show, never other members’ balances.',
        },
        amount: {
          title: 'How much',
          text: 'Type the amount or use "Max" to use your whole balance. The field warns you if the amount is above what you have.',
        },
        review: {
          title: 'Review and confirm',
          text: '"Review" shows who gets it, how much, and what your balance will be, before anything is sent. The transfer only happens when you confirm, and it is final: only the recipient can send it back.',
        },
      },
    },
    'wallet-statement': {
      title: 'Read the Wallet and statement',
      summary: 'Balance, future outlook and the auditable statement of every movement.',
      steps: {
        balance: {
          title: 'Current balance',
          text: 'The top of the Wallet shows how many Dracmas you have right now.',
        },
        forecast: {
          title: 'Future outlook',
          text: 'A simple projection from your pace over the last days. It is not a promise: it is "if this pace continues, this is what you get".',
        },
        statement: {
          title: 'Auditable statement',
          text: 'Every Dracma in and out is recorded here, with the reason. The statement always matches your balance.',
        },
      },
    },
    'accept-mission': {
      title: 'Accept a mission',
      summary: 'Find a mission on the board, read the details and sign the contract.',
      steps: {
        scope: {
          title: 'Pick the type',
          text: 'Switch between all missions, public ones and project ones. Project missions only show for people in that project.',
        },
        search: {
          title: 'Search and filter',
          text: 'Search by name and filter by category to find a mission that fits your level and interest.',
        },
        card: {
          title: 'Open a mission',
          text: 'Each card is a mission. Click it to see the description, reward and minimum rank. Press Next and I will open one for you.',
        },
        accept: {
          title: 'Sign the contract',
          text: 'This button accepts the mission and it starts showing in your active contracts in Domus. If your rank does not reach the mission yet, a minimum-rank notice shows instead.',
        },
      },
    },
    'finish-mission': {
      title: 'Complete and submit a mission',
      summary: 'From the active contract to submitting your work, and what happens with community missions.',
      steps: {
        contracts: {
          title: 'Your active contracts',
          text: 'The missions you accepted live here, in Domus, with their XP and Dracma reward.',
        },
        finish: {
          title: 'Finish',
          text: 'When the work is done, use "Finish" on the contract. Clicking the contract itself opens its details; the submission happens through the contract’s own button.',
        },
        review: {
          title: 'What about community missions?',
          text: 'Community missions do not pay right away: the contract stays "awaiting confirmation" until a Councillor, the Rex or an admin checks it. If it is refused, the reason shows up and you can resubmit.',
        },
      },
    },
    'challenge-duel': {
      title: 'Challenge a member to a duel',
      summary: 'From a member’s profile to a challenge with a Dracma stake, and how a duel ends.',
      steps: {
        search: {
          title: 'Find the member',
          text: 'Search by name in the members list.',
        },
        card: {
          title: 'Open the profile',
          text: 'Click the member’s card to see the full profile. Press Next and I will open one for you.',
        },
        challenge: {
          title: 'Challenge',
          text: '"Challenge to a duel" opens the challenge form. You cannot challenge yourself.',
        },
        flow: {
          title: 'How the duel goes',
          text: 'The other member accepts or declines. If they accept, the result is reported and confirmed, and only then is the stake paid. If it is disputed, the Council arbitrates. Follow everything in Duels.',
        },
      },
    },
    'polis-map': {
      title: 'Explore the Polis Map',
      summary: 'Read the globe, find a Polis in the list and open its card, including donating to the Royal Pot.',
      steps: {
        globe: {
          title: 'The globe',
          text: 'Each dot is a Polis, a city where there are members. Drag to rotate and click a dot to open it.',
        },
        list: {
          title: 'The Polis list',
          text: 'Everything the globe shows is also in this list, which works with the keyboard. Each row has the country and how many members the Polis has.',
        },
        polis: {
          title: 'Pick a Polis',
          text: 'Selecting a Polis opens its card. Press Next and I will select the first one for you.',
        },
        card: {
          title: 'The card and the Royal Pot',
          text: 'The card shows the Polis details. Right below, when the kingdom has a Pot (or it is yours), "Donate to the Pot" shows up: this is where Dracmas are donated, with your name in the history.',
        },
      },
    },
    'study-links': {
      title: 'Keep your study notes',
      summary: 'Note links on your account, the Notes Hub and code snippets.',
      steps: {
        links: {
          title: 'Note links',
          text: 'Save shortcuts to your notes on GitHub, Notion, Obsidian, Google Docs and more, with tags. They live on your account and are private by default.',
        },
        notes: {
          title: 'Notes Hub',
          text: 'A quick notepad. Heads up: it stays in this browser only, it does not go to your account.',
        },
        snippets: {
          title: 'Code Snippets',
          text: 'Code you want to reuse. Like the Notes Hub, they stay in this browser only.',
        },
      },
    },
    'edit-profile': {
      title: 'Complete your profile',
      summary: 'Photo, technologies and links: what a complete profile needs.',
      steps: {
        avatar: {
          title: 'Open the editor',
          text: 'The editor opens when you click your photo, at the corner of the top menu (on mobile it is inside the ☰ menu). Press Next and I will open it for you.',
        },
        name: {
          title: 'Display name',
          text: 'This is the name other members see in lists, duels and on the map.',
        },
        stack: {
          title: 'Tech stack',
          text: 'Add the technologies you use. A complete profile has a photo, at least one technology and a link (GitHub, LinkedIn or website).',
        },
        save: {
          title: 'Save',
          text: 'Nothing changes until you save. With your GitHub filled in, the organization’s activity lights up your Polis on the map.',
        },
      },
    },
    customize: {
      title: 'Make the platform yours',
      summary: 'Theme, background, language, sounds and e-mails.',
      steps: {
        theme: {
          title: 'Theme',
          text: 'Change how the platform looks. The choice is saved in this browser.',
        },
        background: {
          title: 'Background',
          text: 'Pick an image from the gallery, a color or an image from your device. The device image never leaves it.',
        },
        language: {
          title: 'Language',
          text: 'Portuguese, English or Spanish. It is saved on your account and the page reloads to apply it.',
        },
        sounds: {
          title: 'Sounds',
          text: 'Sound effects come turned off. Here you turn them on, set the volume and mute each sound separately.',
        },
        email: {
          title: 'E-mails',
          text: 'Choose which notices you want to receive by e-mail.',
        },
      },
    },
  },
};

const es: TutorialsContent = {
  page: {
    title: 'Tutoriales',
    subtitle: 'Elige un tema y TYTO te muestra, en la propia pantalla, dónde hacer clic. Durante el tour no se envía ni se acepta nada.',
    start: 'Empezar',
    stepsOne: '1 paso',
    stepsMany: '{count} pasos',
    guide: 'Guía general',
    navHint: 'Las flechas del teclado avanzan y retroceden; Esc cierra el tour.',
  },
  ui: { next: 'Siguiente', back: 'Volver', done: 'Terminar', skip: 'Omitir', progress: '{current} de {total}' },
  groups: { dracmas: 'Dracmas', missions: 'Misiones', community: 'Comunidad', account: 'Tu cuenta' },
  tutorials: {
    overview: {
      title: 'Visión general de la plataforma',
      summary: 'Un recorrido de 11 pasos por las áreas principales: Domus, misiones, rangos, Dracmas, duelos, mapa y estudios.',
      steps: {},
    },
    'send-dracmas': {
      title: 'Enviar Dracmas a un miembro',
      summary: 'Del saldo a la confirmación: elegir quién recibe, el monto y revisar antes de enviar.',
      steps: {
        balance: {
          title: 'Tu saldo',
          text: 'Aquí en el Domus está tu saldo de Dracmas. El envío siempre sale de él y nunca puede superar lo que tienes.',
        },
        open: {
          title: 'Abre el envío',
          text: 'El botón "Enviar Dracmas" abre el formulario. Pulsa Siguiente y lo abro por ti.',
        },
        recipient: {
          title: 'Para quién',
          text: 'Busca al miembro por nombre (la búsqueda ignora acentos y mayúsculas) y elígelo en la lista. Solo se ven nombre y rango, nunca el saldo de los demás.',
        },
        amount: {
          title: 'Cuánto',
          text: 'Escribe el monto o usa "Máx" para usar todo el saldo. El campo avisa si el monto supera lo que tienes.',
        },
        review: {
          title: 'Revisa y confirma',
          text: '"Revisar" muestra a quién va, cuánto y cómo queda tu saldo, antes de enviar nada. La transferencia solo ocurre cuando confirmas y es definitiva: solo quien recibe puede devolverla.',
        },
      },
    },
    'wallet-statement': {
      title: 'Leer la Cartera y el extracto',
      summary: 'Saldo, propensión futura y el extracto auditable de cada movimiento.',
      steps: {
        balance: {
          title: 'Saldo actual',
          text: 'La parte de arriba de la Cartera muestra cuántos Dracmas tienes ahora.',
        },
        forecast: {
          title: 'Propensión futura',
          text: 'Una proyección simple a partir de tu ritmo de los últimos días. No es una promesa: es "si este ritmo continúa, esto es lo que da".',
        },
        statement: {
          title: 'Extracto auditable',
          text: 'Cada entrada y salida de Dracmas queda registrada aquí, con el motivo. El extracto siempre coincide con el saldo.',
        },
      },
    },
    'accept-mission': {
      title: 'Aceptar una misión',
      summary: 'Encontrar una misión en el tablero, leer los detalles y firmar el contrato.',
      steps: {
        scope: {
          title: 'Elige el tipo',
          text: 'Alterna entre todas las misiones, las públicas y las de proyecto. Las de proyecto solo aparecen para quien participa en él.',
        },
        search: {
          title: 'Busca y filtra',
          text: 'Busca por nombre y filtra por categoría para encontrar una misión de tu nivel y de tu interés.',
        },
        card: {
          title: 'Abre una misión',
          text: 'Cada tarjeta es una misión. Haz clic para ver descripción, recompensa y rango mínimo. Pulsa Siguiente y abro una por ti.',
        },
        accept: {
          title: 'Firma el contrato',
          text: 'Este botón acepta la misión y pasa a aparecer en tus contratos activos en el Domus. Si tu rango aún no alcanza la misión, aparece el aviso de rango mínimo en su lugar.',
        },
      },
    },
    'finish-mission': {
      title: 'Concluir y enviar una misión',
      summary: 'Del contrato activo al envío de la conclusión, y qué pasa con las misiones de la comunidad.',
      steps: {
        contracts: {
          title: 'Tus contratos activos',
          text: 'Las misiones que aceptaste quedan aquí, en el Domus, con la recompensa en XP y Dracmas.',
        },
        finish: {
          title: 'Finalizar',
          text: 'Cuando termines el trabajo, usa "Finalizar" en el contrato. Hacer clic en el contrato abre sus detalles; el envío se hace con el botón del propio contrato.',
        },
        review: {
          title: '¿Y si es una misión de la comunidad?',
          text: 'Las misiones de la comunidad no pagan al instante: el contrato queda "esperando confirmación" hasta que un Consejero, el Rex o un admin lo revise. Si lo rechazan, aparece el motivo y puedes reenviar.',
        },
      },
    },
    'challenge-duel': {
      title: 'Desafiar a un miembro a un duelo',
      summary: 'Del perfil de un miembro al desafío con apuesta de Dracmas, y cómo termina el duelo.',
      steps: {
        search: {
          title: 'Encuentra al miembro',
          text: 'Busca por nombre en la lista de miembros.',
        },
        card: {
          title: 'Abre el perfil',
          text: 'Haz clic en la tarjeta del miembro para ver el perfil completo. Pulsa Siguiente y abro uno por ti.',
        },
        challenge: {
          title: 'Desafía',
          text: '"Desafiar a un duelo" abre el formulario del desafío. No puedes desafiarte a ti mismo.',
        },
        flow: {
          title: 'Cómo sigue el duelo',
          text: 'El otro miembro acepta o rechaza. Si acepta, el resultado se reporta y se confirma, y solo entonces se paga la apuesta. Si hay impugnación, el Consejo arbitra. Sigue todo en Duelos.',
        },
      },
    },
    'polis-map': {
      title: 'Explorar el Mapa de las Polis',
      summary: 'Leer el globo, encontrar una Polis en la lista y abrir su tarjeta, incluso para donar al Bote Real.',
      steps: {
        globe: {
          title: 'El globo',
          text: 'Cada punto es una Polis, la ciudad donde hay miembros. Arrastra para girar y haz clic en un punto para abrirlo.',
        },
        list: {
          title: 'La lista de Polis',
          text: 'Todo lo que muestra el globo también está en esta lista, que funciona con teclado. Cada fila trae el país y cuántos miembros tiene la Polis.',
        },
        polis: {
          title: 'Elige una Polis',
          text: 'Al seleccionar una Polis se abre su tarjeta. Pulsa Siguiente y selecciono la primera por ti.',
        },
        card: {
          title: 'La tarjeta y el Bote Real',
          text: 'La tarjeta muestra los datos de la Polis. Justo debajo, cuando el reino tiene Bote (o es el tuyo), aparece "Donar al Bote": por aquí se donan Dracmas, con tu nombre en el historial.',
        },
      },
    },
    'study-links': {
      title: 'Guardar tus notas de estudio',
      summary: 'Enlaces de notas en la cuenta, Central de Notas y snippets de código.',
      steps: {
        links: {
          title: 'Enlaces de notas',
          text: 'Guarda atajos a tus notas en GitHub, Notion, Obsidian, Google Docs y más, con etiquetas. Quedan en tu cuenta y son privados por defecto.',
        },
        notes: {
          title: 'Central de Notas',
          text: 'Un bloc de notas rápido. Ojo: queda solo en este navegador, no va a tu cuenta.',
        },
        snippets: {
          title: 'Code Snippets',
          text: 'Fragmentos de código que quieres reutilizar. Igual que la Central de Notas, quedan solo en este navegador.',
        },
      },
    },
    'edit-profile': {
      title: 'Completar tu perfil',
      summary: 'Foto, tecnologías y enlaces: lo que falta para que el perfil cuente como completo.',
      steps: {
        avatar: {
          title: 'Abre el editor',
          text: 'El editor se abre al hacer clic en tu foto, en la esquina del menú superior (en el celular está dentro del menú ☰). Pulsa Siguiente y lo abro por ti.',
        },
        name: {
          title: 'Nombre visible',
          text: 'Es el nombre que ven los demás miembros en las listas, los duelos y el mapa.',
        },
        stack: {
          title: 'Tech stack',
          text: 'Añade las tecnologías que usas. Un perfil completo tiene foto, al menos una tecnología y un enlace (GitHub, LinkedIn o sitio web).',
        },
        save: {
          title: 'Guarda',
          text: 'Nada cambia hasta que guardes. Con tu GitHub completado, la actividad de la organización ilumina tu Polis en el mapa.',
        },
      },
    },
    customize: {
      title: 'Dejar la plataforma a tu manera',
      summary: 'Tema, fondo, idioma, sonidos y correos.',
      steps: {
        theme: {
          title: 'Tema',
          text: 'Cambia el aspecto de la plataforma. La elección queda guardada en este navegador.',
        },
        background: {
          title: 'Fondo',
          text: 'Elige una imagen de la galería, un color o una imagen de tu dispositivo. La imagen del dispositivo nunca sale de él.',
        },
        language: {
          title: 'Idioma',
          text: 'Portugués, inglés o español. Queda guardado en tu cuenta y la página se recarga para aplicarlo.',
        },
        sounds: {
          title: 'Sonidos',
          text: 'Los efectos de sonido vienen apagados. Aquí los enciendes, ajustas el volumen y silencias cada sonido por separado.',
        },
        email: {
          title: 'Correos',
          text: 'Elige qué avisos quieres recibir por correo.',
        },
      },
    },
  },
};

export const TUTORIALS_CONTENT: Record<'pt' | 'en' | 'es', TutorialsContent> = { pt, en, es };
