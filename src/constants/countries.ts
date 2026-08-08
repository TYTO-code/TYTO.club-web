export interface CountryOption {
  code: string;
  label: string;
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { code: 'BR', label: '🇧🇷 Brasil (BR)' },
  { code: 'US', label: '🇺🇸 Estados Unidos (US)' },
  { code: 'PT', label: '🇵🇹 Portugal (PT)' },
  { code: 'ES', label: '🇪🇸 Espanha (ES)' },
  { code: 'MA', label: '🇲🇦 Marrocos (MA)' },
  { code: 'IE', label: '🇮🇪 Irlanda (IE)' },
  { code: 'UK', label: '🇬🇧 Grã-Bretanha (UK)' },
  { code: 'GLOBAL', label: '🌐 Global (Sem restrição)' },
];
