export interface UserProfile {
  uid: string;
  name?: string;
  displayName?: string;
  email?: string;
  tier?: string;
  xp?: number;
  dracmas?: number;
  countryCode: string;
  githubUrl?: string;
  photoUrl?: string;
  locale?: string;
  clickupEmail?: string;
  [key: string]: string | number | boolean | undefined | null | unknown;
}
