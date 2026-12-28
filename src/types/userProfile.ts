export interface UserProfile {
  uid: string;
  name?: string;
  displayName?: string;
  email?: string;
  tier?: string;
  xp?: number;
  dracmas?: number;
  countryCode: string;
  polisId?: string;
  githubUrl?: string;
  photoUrl?: string;
  locale?: string;
  clickupEmail?: string;
  discordId?: string;
  discordVerified?: boolean;
  /** WhatsApp em E.164 (`+5511999998888`); opcional — usado pelo bot Atena. */
  whatsapp?: string;
  accountType?: 'member' | 'merchant';
  duxVecturium?: boolean;
  conselheiro?: boolean;
  /** Representante do país no Dominatium (Art. II) — sempre um Conselheiro em
   * exercício; revogado automaticamente se deixar de ser Conselheiro. */
  dominatium?: boolean;
  suspended?: boolean;
  suspendedAt?: unknown;
  suspendedReason?: 'negative_balance' | 'loan_default' | string;
  reactivatedAt?: unknown;
  reactivatedBy?: string;
  [key: string]: string | number | boolean | undefined | null | unknown;
}
