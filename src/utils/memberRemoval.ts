/**
 * Remoção de conta aprovada pelo Conselho: a votação acontece aqui no site, mas apagar a conta (login,
 * perfil, dados pessoais) só a `TYTO.club-API` consegue (`POST /api/member-removals/:id/purge`). Antes
 * desta correção a aprovação só suspendia a conta e nada saía do Firebase.
 */

export interface PurgeablePlan {
  targetUid: string | null;
  alreadyPurged: boolean;
  blockers: Array<{ kind: string; detail: string }>;
  transferToPot: number;
  remove: {
    auth: boolean;
    users: boolean;
    publicUsers: boolean;
    emailPreferences: boolean;
    pushTokens: string[];
    studyLinks: string[];
    notifications: string[];
    projectMemberships: string[];
  };
  keep: string[];
}

export interface PurgeResult {
  plan: PurgeablePlan;
  executed: boolean;
  transferred: number;
}

/** Aprovada pelo Conselho e ainda não apagada de fato (o botão "Concluir remoção" aparece). */
export function needsPurge(request: { status?: unknown; resolution?: unknown; purgedAt?: unknown }): boolean {
  return request.status === 'resolved' && request.resolution === 'removido' && !request.purgedAt;
}

/** Resumo da simulação em frases curtas, para a confirmação antes de apagar. */
export function summarizePlan(plan: PurgeablePlan): string[] {
  if (plan.alreadyPurged) return ['A conta já foi apagada.'];
  if (plan.blockers.length > 0) return plan.blockers.map((b) => b.detail);
  const r = plan.remove;
  const lines: string[] = [];
  if (r.auth) lines.push('Apaga o login (Firebase Auth).');
  if (r.users || r.publicUsers) lines.push('Apaga o perfil (users e public_users).');
  const extras = r.pushTokens.length + r.studyLinks.length + r.notifications.length + (r.emailPreferences ? 1 : 0);
  if (extras > 0) lines.push(`Apaga ${extras} registro(s) pessoais (notificações, links de notas, aparelhos, preferências).`);
  if (r.projectMemberships.length > 0) lines.push(`Sai de ${r.projectMemberships.length} projeto(s).`);
  if (plan.transferToPot > 0) lines.push(`${plan.transferToPot} Ð restantes vão para o Pote Régio pelo Ledger.`);
  lines.push('Ledger, transações e a decisão do Conselho ficam (trilha de auditoria).');
  return lines;
}

/** Lê o envelope `{ success, data | message }` da API. */
export function readEnvelope<T>(status: number, ok: boolean, parsed: unknown): T {
  const body = (parsed ?? {}) as { success?: boolean; data?: T; message?: string };
  if (!ok || !body.success || body.data === undefined) {
    throw new Error(body.message ?? `Erro HTTP ${status}.`);
  }
  return body.data;
}

export interface RemovalCandidateDoc {
  uid: string;
  name?: string;
  tier?: string;
  countryCode?: string;
  accountType?: string;
  suspended?: boolean;
  conselheiro?: boolean;
}

export interface RemovalTarget {
  uid: string;
  name: string;
  tier: string;
  countryCode: string;
}

/**
 * Quem aparece na busca do Rex: membros do próprio reino e das Colônias dele. Colônia que já tem
 * Conselheiro em exercício decide por conta própria e sai da lista (mesma regra da API).
 */
export function removalTargets(docs: RemovalCandidateDoc[], rexCountryCode: string): RemovalTarget[] {
  const selfGoverned = new Set(
    docs.filter((d) => d.conselheiro === true && d.suspended !== true && d.countryCode !== rexCountryCode).map((d) => d.countryCode)
  );
  return docs
    .filter((d) => d.accountType !== 'merchant' && d.suspended !== true && !selfGoverned.has(d.countryCode))
    .map((d) => ({ uid: d.uid, name: d.name ?? 'Membro', tier: d.tier ?? '—', countryCode: d.countryCode ?? rexCountryCode }));
}

/** Reino cujo Conselho decide a solicitação: a Metrópole quando o alvo é de uma Colônia. */
export function decidingCountry(request: { countryCode: string; deciderCountryCode?: string }): string {
  return request.deciderCountryCode ?? request.countryCode;
}
