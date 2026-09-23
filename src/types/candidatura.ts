export interface CandidaturaPayload {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  specialty: string;
  howFound?: string;
  message: string;
  portfolioUrl?: string;
  consent: boolean;
}
