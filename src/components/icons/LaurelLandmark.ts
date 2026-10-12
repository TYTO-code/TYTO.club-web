import { createLucideIcon } from 'lucide-react';

/**
 * Ícone do Dominus: o Landmark (instituição) cercado por uma coroa de louros.
 *
 * O lucide não tem coroa de louros, então este ícone é próprio, no mesmo formato (24×24, traço `currentColor`),
 * e entra em qualquer lugar que aceite um `LucideIcon` (`className`, `size`). Os traços são fixos e finos
 * (1,15 nos louros, 1,2 no templo) para as folhas não virarem uma mancha em tamanho pequeno; por isso este
 * ícone não segue o `strokeWidth` recebido. Gerado por geometria (arco de raio 8,4 com folhas a cada 21°).
 */
export const LaurelLandmark = createLucideIcon('LaurelLandmark', [
  ['path', { d: 'M10.54 20.87A8.4 8.4 0 0 1 8.58 4.93', strokeWidth: '1.15', key: 'haste-l' }],
  ['path', { d: 'M8.58 20.27Q6.06 22.87 4.03 20.66Q5.08 18.93 8.58 20.27ZM6.06 18.54Q2.77 20.06 1.68 17.27Q3.27 16.03 6.06 18.54ZM4.33 16.02Q0.71 16.26 0.69 13.26Q2.62 12.67 4.33 16.02ZM3.61 13.04Q0.15 11.97 1.21 9.16Q3.22 9.31 3.61 13.04ZM4.01 10Q1.16 7.76 3.15 5.52Q4.98 6.38 4.01 10ZM5.47 7.31Q3.62 4.2 6.28 2.82Q7.68 4.27 5.47 7.31ZM7.8 5.33Q7.18 1.76 10.16 1.42Q10.95 3.28 7.8 5.33Z', strokeWidth: '1.15', key: 'folhas-l' }],
  ['path', { d: 'M13.46 20.87A8.4 8.4 0 0 0 15.42 4.93', strokeWidth: '1.15', key: 'haste-r' }],
  ['path', { d: 'M15.42 20.27Q17.94 22.87 19.97 20.66Q18.92 18.93 15.42 20.27ZM17.94 18.54Q21.23 20.06 22.32 17.27Q20.73 16.03 17.94 18.54ZM19.67 16.02Q23.29 16.26 23.31 13.26Q21.38 12.67 19.67 16.02ZM20.39 13.04Q23.85 11.97 22.79 9.16Q20.78 9.31 20.39 13.04ZM19.99 10Q22.84 7.76 20.85 5.52Q19.02 6.38 19.99 10ZM18.53 7.31Q20.38 4.2 17.72 2.82Q16.32 4.27 18.53 7.31ZM16.2 5.33Q16.82 1.76 13.84 1.42Q13.05 3.28 16.2 5.33Z', strokeWidth: '1.15', key: 'folhas-r' }],
  ['polygon', { points: '12,7 16.48,9.8 7.52,9.8', strokeWidth: '1.2', key: 'frontao' }],
  ['line', { x1: '8.64', x2: '8.64', y1: '12.04', y2: '15.96', strokeWidth: '1.2', key: 'coluna-0' }],
  ['line', { x1: '10.88', x2: '10.88', y1: '12.04', y2: '15.96', strokeWidth: '1.2', key: 'coluna-1' }],
  ['line', { x1: '13.12', x2: '13.12', y1: '12.04', y2: '15.96', strokeWidth: '1.2', key: 'coluna-2' }],
  ['line', { x1: '15.36', x2: '15.36', y1: '12.04', y2: '15.96', strokeWidth: '1.2', key: 'coluna-3' }],
  ['line', { x1: '6.96', x2: '17.04', y1: '18.2', y2: '18.2', strokeWidth: '1.2', key: 'base' }],
]);
