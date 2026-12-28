/** Textos do painel "Meus assistentes" (ponte de dados para assistentes externos), em pt, en e es. */
import type { Locale } from '../hooks/useTranslation';
import type { AssistantScope, AssistantStatus } from '../utils/assistants';

export interface AssistantsContent {
  title: string;
  lead: string;
  empty: string;
  nameLabel: string;
  namePlaceholder: string;
  scopesLabel: string;
  scopes: Record<AssistantScope, { label: string; hint: string }>;
  ttlLabel: string;
  ttlOption: string;
  create: string;
  limitReached: string;
  status: Record<AssistantStatus, string>;
  expires: string;
  lastUsed: string;
  neverUsed: string;
  rotate: string;
  revoke: string;
  confirmRevoke: string;
  confirmRotate: string;
  tokenTitle: string;
  tokenWarning: string;
  tokenCopy: string;
  tokenCopied: string;
  tokenDone: string;
  howTo: string;
  baseUrl: string;
  privacy: string;
  created: string;
  revoked: string;
}

export const ASSISTANTS_CONTENT: Record<Locale, AssistantsContent> = {
  pt: {
    title: 'Meus assistentes',
    lead: 'Conecte um assistente virtual seu (com seus próprios prompts e preferências) aos seus dados na TYTO. Ele só lê, e só o que o seu papel já permite.',
    empty: 'Você ainda não conectou nenhum assistente.',
    nameLabel: 'Nome do assistente',
    namePlaceholder: 'Ex.: Meu copiloto de projeto',
    scopesLabel: 'O que ele pode ler',
    scopes: {
      perfil: { label: 'Perfil', hint: 'Seu nome.' },
      tasks: { label: 'Tasks', hint: 'As suas tasks e prazos.' },
      projetos: { label: 'Projetos', hint: 'Seus projetos e o retrato de cada um, sem dados de pessoas.' },
      gemeo: { label: 'Gêmeo Digital', hint: 'O seu próprio gêmeo e, se você lidera, o resumo da equipe (nunca por pessoa).' },
    },
    ttlLabel: 'Validade do token',
    ttlOption: '{days} dias',
    create: 'Conectar assistente',
    limitReached: 'Você chegou a {max} assistentes ativos. Revogue um para conectar outro.',
    status: { active: 'Ativo', revoked: 'Revogado', expired: 'Vencido' },
    expires: 'Vale até {date}',
    lastUsed: 'Último uso: {date}',
    neverUsed: 'Ainda não foi usado',
    rotate: 'Gerar novo token',
    revoke: 'Revogar',
    confirmRevoke: 'Revogar "{name}"? O assistente perde o acesso na hora e não volta.',
    confirmRotate: 'Gerar novo token para "{name}"? O token atual para de funcionar na hora.',
    tokenTitle: 'Token de "{name}"',
    tokenWarning: 'Copie agora: ele aparece só desta vez e vale como a sua procuração. Não compartilhe nem publique.',
    tokenCopy: 'Copiar token',
    tokenCopied: 'Token copiado.',
    tokenDone: 'Já copiei',
    howTo: 'Cole o token na API do seu assistente e envie em cada pedido o cabeçalho Authorization: Bearer <token>.',
    baseUrl: 'Endereço da ponte',
    privacy: 'O assistente vê no máximo o que você vê. Se o seu cargo mudar, o que ele vê muda junto.',
    created: 'Assistente conectado.',
    revoked: 'Assistente revogado.',
  },
  en: {
    title: 'My assistants',
    lead: 'Connect your own virtual assistant (with its own prompts and preferences) to your TYTO data. It is read-only, and only what your role already allows.',
    empty: "You haven't connected any assistant yet.",
    nameLabel: 'Assistant name',
    namePlaceholder: 'E.g. My project copilot',
    scopesLabel: 'What it can read',
    scopes: {
      perfil: { label: 'Profile', hint: 'Your name.' },
      tasks: { label: 'Tasks', hint: 'Your tasks and deadlines.' },
      projetos: { label: 'Projects', hint: 'Your projects and a snapshot of each, with no personal data.' },
      gemeo: { label: 'Digital Twin', hint: "Your own twin and, if you lead, the team summary (never per person)." },
    },
    ttlLabel: 'Token validity',
    ttlOption: '{days} days',
    create: 'Connect assistant',
    limitReached: 'You have {max} active assistants. Revoke one to connect another.',
    status: { active: 'Active', revoked: 'Revoked', expired: 'Expired' },
    expires: 'Valid until {date}',
    lastUsed: 'Last used: {date}',
    neverUsed: 'Not used yet',
    rotate: 'Generate new token',
    revoke: 'Revoke',
    confirmRevoke: 'Revoke "{name}"? The assistant loses access immediately and cannot be restored.',
    confirmRotate: 'Generate a new token for "{name}"? The current token stops working immediately.',
    tokenTitle: 'Token for "{name}"',
    tokenWarning: "Copy it now: it is shown only this once and works as your power of attorney. Don't share or publish it.",
    tokenCopy: 'Copy token',
    tokenCopied: 'Token copied.',
    tokenDone: 'I copied it',
    howTo: 'Paste the token into your assistant\'s API and send the header Authorization: Bearer <token> on every request.',
    baseUrl: 'Bridge address',
    privacy: 'The assistant sees at most what you see. If your role changes, what it sees changes too.',
    created: 'Assistant connected.',
    revoked: 'Assistant revoked.',
  },
  es: {
    title: 'Mis asistentes',
    lead: 'Conecta un asistente virtual tuyo (con tus propios prompts y preferencias) a tus datos en TYTO. Solo lee, y solo lo que tu rol ya permite.',
    empty: 'Todavía no conectaste ningún asistente.',
    nameLabel: 'Nombre del asistente',
    namePlaceholder: 'Ej.: Mi copiloto de proyecto',
    scopesLabel: 'Qué puede leer',
    scopes: {
      perfil: { label: 'Perfil', hint: 'Tu nombre.' },
      tasks: { label: 'Tareas', hint: 'Tus tareas y plazos.' },
      projetos: { label: 'Proyectos', hint: 'Tus proyectos y el panorama de cada uno, sin datos de personas.' },
      gemeo: { label: 'Gemelo Digital', hint: 'Tu propio gemelo y, si lideras, el resumen del equipo (nunca por persona).' },
    },
    ttlLabel: 'Vigencia del token',
    ttlOption: '{days} días',
    create: 'Conectar asistente',
    limitReached: 'Llegaste a {max} asistentes activos. Revoca uno para conectar otro.',
    status: { active: 'Activo', revoked: 'Revocado', expired: 'Vencido' },
    expires: 'Vale hasta {date}',
    lastUsed: 'Último uso: {date}',
    neverUsed: 'Aún no se usó',
    rotate: 'Generar nuevo token',
    revoke: 'Revocar',
    confirmRevoke: '¿Revocar "{name}"? El asistente pierde el acceso al instante y no se recupera.',
    confirmRotate: '¿Generar un nuevo token para "{name}"? El token actual deja de funcionar al instante.',
    tokenTitle: 'Token de "{name}"',
    tokenWarning: 'Cópialo ahora: aparece solo esta vez y vale como tu poder. No lo compartas ni lo publiques.',
    tokenCopy: 'Copiar token',
    tokenCopied: 'Token copiado.',
    tokenDone: 'Ya lo copié',
    howTo: 'Pega el token en la API de tu asistente y envía en cada solicitud el encabezado Authorization: Bearer <token>.',
    baseUrl: 'Dirección del puente',
    privacy: 'El asistente ve como máximo lo que tú ves. Si tu cargo cambia, lo que ve cambia también.',
    created: 'Asistente conectado.',
    revoked: 'Asistente revocado.',
  },
};
