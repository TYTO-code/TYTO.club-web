/** Textos das Missões do Conselho (painel do Conselheiro e página do projeto), em pt, en e es. */
import type { Locale } from '../hooks/useTranslation';
import type { CouncilMissionKind, MissionGroupId, ProjectHealth } from '../utils/councilMissions';

export interface CouncilMissionsContent {
  title: string;
  intro: string;
  loading: string;
  loadError: string;
  retry: string;
  empty: string;
  groups: Record<MissionGroupId, string>;
  /** Rótulo curto do tipo. */
  kinds: Record<CouncilMissionKind, string>;
  /** Frase das missões que não têm nome próprio ({n}). */
  headlines: Partial<Record<CouncilMissionKind, string>>;
  softHouseNoClients: string;
  due: string;
  returned: string;
  take: string;
  joinIn: string;
  working: string;
  you: string;
  finish: string;
  still: string;
  stillDone: string;
  leave: string;
  remove: string;
  confirmRemove: string;
  openTask: string;
  openClients: string;
  openBoard: string;
  resultLabel: string;
  resultPlaceholder: string;
  send: string;
  back: string;
  finished: string;
  awaitingTitle: string;
  awaitingOther: string;
  confirm: string;
  giveBack: string;
  reasonPlaceholder: string;
  confirmed: string;
  doneTitle: string;
  projectsTitle: string;
  health: Record<ProjectHealth, string>;
  leader: string;
  noLeaderContact: string;
  nextMilestone: string;
  noMilestone: string;
  clients: string;
  overdue: string;
  doneThisWeek: string;
  bringClient: string;
  closeClients: string;
  clientsIntro: string;
  softHouseIntro: string;
  write: string;
  writeTitle: string;
  writePlaceholder: string;
  detailPlaceholder: string;
  urgent: string;
  askTitle: string;
  askIntro: string;
  askButton: string;
}

const pt: CouncilMissionsContent = {
  title: 'Missões do Conselho',
  intro: 'Escolha uma e resolva, sem pedir autorização. Cada missão confirmada vale {xp} XP.',
  loading: 'Carregando missões…',
  loadError: 'Não foi possível carregar as missões do Conselho.',
  retry: 'Tentar de novo',
  empty: 'Nenhuma missão em aberto neste reino.',
  groups: { mine: 'Você está resolvendo', urgent: 'Urgentes', important: 'Importantes', later: 'Podem esperar' },
  kinds: {
    manual: 'Pedido', task_late: 'Task atrasada', task_unassigned: 'Task sem responsável', milestone_late: 'Marco vencido', stalled: 'Projeto parado',
    clients_due: 'Clientes', no_clients: 'Clientes', mission_nobody: 'Missão sem ninguém', slow_pace: 'Ritmo lento',
  },
  headlines: {
    stalled: 'Sem movimento há {n} dias', clients_due: 'Clientes esperando retorno: {n}', no_clients: 'Trazer o primeiro cliente',
    slow_pace: 'No ritmo atual, faltam {n} semanas para terminar o que está aberto',
  },
  softHouseNoClients: 'Trazer um cliente para a soft house',
  due: 'Prazo',
  returned: 'Devolvida',
  take: 'Eu resolvo',
  joinIn: 'Trabalhar junto',
  working: 'Trabalhando nisso',
  you: 'você',
  finish: 'Resolvi',
  still: 'Ainda estou nisso',
  stillDone: 'Anotado. A missão continua com você por mais 7 dias.',
  leave: 'Sair',
  remove: 'Apagar',
  confirmRemove: 'Apagar esta missão?',
  openTask: 'Abrir no ClickUp',
  openClients: 'Ver clientes',
  openBoard: 'Abrir quadro de missões',
  resultLabel: 'O que foi feito?',
  resultPlaceholder: 'Ex.: falei com a cliente e a reunião ficou para terça.',
  send: 'Enviar',
  back: 'Voltar',
  finished: 'Missão entregue. O XP entra quando o líder ou outro Conselheiro confirmar.',
  awaitingTitle: 'Esperam confirmação',
  awaitingOther: 'Espera o líder ou outro Conselheiro',
  confirm: 'Confirmar',
  giveBack: 'Devolver',
  reasonPlaceholder: 'O que falta?',
  confirmed: 'Missão confirmada.',
  doneTitle: 'Resolvidas nos últimos 30 dias',
  projectsTitle: 'Como está cada projeto',
  health: { ok: 'Em dia', attention: 'Com atrasos', stalled: 'Parado', inactive: 'Pausado', no_data: 'Sem dados do ClickUp' },
  leader: 'Líder',
  noLeaderContact: 'sem contato no perfil',
  nextMilestone: 'Próximo marco',
  noMilestone: 'Nenhum marco combinado',
  clients: 'Clientes: {open} em andamento, {closed} fechados',
  overdue: 'atrasadas: {n}',
  doneThisWeek: 'entregues na semana: {n}',
  bringClient: 'Trazer cliente',
  closeClients: 'Fechar clientes',
  clientsIntro: 'Cadastre e acompanhe os clientes que você trouxer. O líder do projeto é avisado, sem precisar aprovar.',
  softHouseIntro: 'Clientes de serviço que ainda não são de um projeto. Todos os Conselheiros do reino veem e acompanham.',
  write: 'Escrever missão',
  writeTitle: 'O que precisa ser resolvido?',
  writePlaceholder: 'Ex.: achar um designer para o site',
  detailPlaceholder: 'Detalhes que ajudam quem for resolver (opcional)',
  urgent: 'É urgente (avisa os Conselheiros agora)',
  askTitle: 'Conselho',
  askIntro: 'Peça ao Conselho o que o projeto precisa e veja quem está resolvendo.',
  askButton: 'Pedir ao Conselho',
};

const en: CouncilMissionsContent = {
  title: 'Council Missions',
  intro: 'Pick one and solve it, no permission needed. Each confirmed mission is worth {xp} XP.',
  loading: 'Loading missions…',
  loadError: 'Could not load the Council missions.',
  retry: 'Try again',
  empty: 'No open missions in this realm.',
  groups: { mine: 'You are working on', urgent: 'Urgent', important: 'Important', later: 'Can wait' },
  kinds: {
    manual: 'Request', task_late: 'Overdue task', task_unassigned: 'Unassigned task', milestone_late: 'Missed milestone', stalled: 'Stalled project',
    clients_due: 'Clients', no_clients: 'Clients', mission_nobody: 'Mission nobody took', slow_pace: 'Slow pace',
  },
  headlines: {
    stalled: 'No activity for {n} days', clients_due: 'Clients waiting for a reply: {n}', no_clients: 'Bring in the first client',
    slow_pace: 'At the current pace, {n} weeks to finish what is open',
  },
  softHouseNoClients: 'Bring a client to the soft house',
  due: 'Due',
  returned: 'Sent back',
  take: 'I will solve it',
  joinIn: 'Work together',
  working: 'Working on it',
  you: 'you',
  finish: 'Solved',
  still: 'Still on it',
  stillDone: 'Noted. The mission stays with you for 7 more days.',
  leave: 'Leave',
  remove: 'Delete',
  confirmRemove: 'Delete this mission?',
  openTask: 'Open in ClickUp',
  openClients: 'See clients',
  openBoard: 'Open mission board',
  resultLabel: 'What was done?',
  resultPlaceholder: 'E.g. I talked to the client and we meet on Tuesday.',
  send: 'Send',
  back: 'Back',
  finished: 'Mission delivered. XP arrives when the leader or another Councilor confirms.',
  awaitingTitle: 'Waiting for confirmation',
  awaitingOther: 'Waiting for the leader or another Councilor',
  confirm: 'Confirm',
  giveBack: 'Send back',
  reasonPlaceholder: 'What is missing?',
  confirmed: 'Mission confirmed.',
  doneTitle: 'Solved in the last 30 days',
  projectsTitle: 'How each project is doing',
  health: { ok: 'On track', attention: 'Has delays', stalled: 'Stalled', inactive: 'Paused', no_data: 'No ClickUp data' },
  leader: 'Leader',
  noLeaderContact: 'no contact on profile',
  nextMilestone: 'Next milestone',
  noMilestone: 'No milestone agreed',
  clients: 'Clients: {open} in progress, {closed} closed',
  overdue: 'overdue: {n}',
  doneThisWeek: 'delivered this week: {n}',
  bringClient: 'Bring a client',
  closeClients: 'Close clients',
  clientsIntro: 'Add and follow the clients you bring. The project leader is notified and does not need to approve.',
  softHouseIntro: 'Service clients that do not belong to a project yet. Every Councilor of the realm sees and follows them.',
  write: 'Write a mission',
  writeTitle: 'What needs to be solved?',
  writePlaceholder: 'E.g. find a designer for the website',
  detailPlaceholder: 'Details that help whoever solves it (optional)',
  urgent: 'It is urgent (notifies Councilors now)',
  askTitle: 'Council',
  askIntro: 'Ask the Council for what the project needs and see who is working on it.',
  askButton: 'Ask the Council',
};

const es: CouncilMissionsContent = {
  title: 'Misiones del Consejo',
  intro: 'Elige una y resuélvela, sin pedir autorización. Cada misión confirmada vale {xp} XP.',
  loading: 'Cargando misiones…',
  loadError: 'No se pudieron cargar las misiones del Consejo.',
  retry: 'Intentar de nuevo',
  empty: 'No hay misiones abiertas en este reino.',
  groups: { mine: 'Estás resolviendo', urgent: 'Urgentes', important: 'Importantes', later: 'Pueden esperar' },
  kinds: {
    manual: 'Pedido', task_late: 'Tarea atrasada', task_unassigned: 'Tarea sin responsable', milestone_late: 'Hito vencido', stalled: 'Proyecto parado',
    clients_due: 'Clientes', no_clients: 'Clientes', mission_nobody: 'Misión sin nadie', slow_pace: 'Ritmo lento',
  },
  headlines: {
    stalled: 'Sin movimiento hace {n} días', clients_due: 'Clientes esperando respuesta: {n}', no_clients: 'Traer el primer cliente',
    slow_pace: 'Al ritmo actual, faltan {n} semanas para terminar lo que está abierto',
  },
  softHouseNoClients: 'Traer un cliente para la soft house',
  due: 'Plazo',
  returned: 'Devuelta',
  take: 'Yo lo resuelvo',
  joinIn: 'Trabajar juntos',
  working: 'Trabajando en esto',
  you: 'tú',
  finish: 'Resuelto',
  still: 'Sigo en esto',
  stillDone: 'Anotado. La misión sigue contigo 7 días más.',
  leave: 'Salir',
  remove: 'Borrar',
  confirmRemove: '¿Borrar esta misión?',
  openTask: 'Abrir en ClickUp',
  openClients: 'Ver clientes',
  openBoard: 'Abrir tablero de misiones',
  resultLabel: '¿Qué se hizo?',
  resultPlaceholder: 'Ej.: hablé con la clienta y la reunión quedó para el martes.',
  send: 'Enviar',
  back: 'Volver',
  finished: 'Misión entregada. El XP llega cuando el líder u otro Consejero confirme.',
  awaitingTitle: 'Esperan confirmación',
  awaitingOther: 'Espera al líder o a otro Consejero',
  confirm: 'Confirmar',
  giveBack: 'Devolver',
  reasonPlaceholder: '¿Qué falta?',
  confirmed: 'Misión confirmada.',
  doneTitle: 'Resueltas en los últimos 30 días',
  projectsTitle: 'Cómo está cada proyecto',
  health: { ok: 'Al día', attention: 'Con atrasos', stalled: 'Parado', inactive: 'Pausado', no_data: 'Sin datos de ClickUp' },
  leader: 'Líder',
  noLeaderContact: 'sin contacto en el perfil',
  nextMilestone: 'Próximo hito',
  noMilestone: 'Ningún hito acordado',
  clients: 'Clientes: {open} en curso, {closed} cerrados',
  overdue: 'atrasadas: {n}',
  doneThisWeek: 'entregadas en la semana: {n}',
  bringClient: 'Traer cliente',
  closeClients: 'Cerrar clientes',
  clientsIntro: 'Registra y sigue a los clientes que traigas. El líder del proyecto recibe un aviso, sin tener que aprobar.',
  softHouseIntro: 'Clientes de servicio que aún no son de un proyecto. Todos los Consejeros del reino los ven y los siguen.',
  write: 'Escribir misión',
  writeTitle: '¿Qué hay que resolver?',
  writePlaceholder: 'Ej.: encontrar un diseñador para el sitio',
  detailPlaceholder: 'Detalles que ayuden a quien lo resuelva (opcional)',
  urgent: 'Es urgente (avisa a los Consejeros ahora)',
  askTitle: 'Consejo',
  askIntro: 'Pide al Consejo lo que el proyecto necesita y mira quién lo está resolviendo.',
  askButton: 'Pedir al Consejo',
};

export const COUNCIL_MISSIONS_CONTENT: Record<Locale, CouncilMissionsContent> = { pt, en, es };
