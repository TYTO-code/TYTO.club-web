/** Ferramentas de desenvolvedor que aparecem no catálogo do Research Lab (dados puros; os componentes ficam em researchLabDevTools.ts). */
export interface DevToolMeta {
  id: string;
  keywords: string[];
}

export const DEV_TOOLS_META: DevToolMeta[] = [
  { id: 'json', keywords: ['json', 'formatar', 'validar', 'format'] },
  { id: 'jwt', keywords: ['jwt', 'token', 'decodificar', 'decode'] },
  { id: 'uuid', keywords: ['uuid', 'guid', 'identificador', 'id'] },
  { id: 'hash', keywords: ['hash', 'md5', 'sha1', 'sha256', 'sha512'] },
  { id: 'base64', keywords: ['base64', 'codificar', 'encode', 'decode'] },
  { id: 'timestamp', keywords: ['timestamp', 'unix', 'data', 'date'] },
  { id: 'fakedata', keywords: ['fake', 'dados fictícios', 'mock', 'teste'] },
  { id: 'sql', keywords: ['sql', 'consulta', 'query', 'formatar'] },
  { id: 'theme', keywords: ['tema', 'theme', 'cores', 'visual'] },
  { id: 'halftone-lab', keywords: ['halftone', 'pontos', 'tema'] },
  { id: 'medieval-lab', keywords: ['medieval', 'castelo', 'tema'] },
  { id: 'device-transfer', keywords: ['celular', 'phone', 'enviar', 'arquivo', 'transferir', 'mobile', 'móvil'] },
];
