/**
 * Módulo `habbo`: avatar estilo Habbo (pixel art isométrico-chibi, figura em string). Tudo do estilo
 * fica aqui dentro; o resto do site só enxerga este ponto de entrada. O backend equivalente é o
 * módulo `habbo` da TYTO.club-API (`/api/habbo/avatar`).
 */
export { default as HabboAvatar } from './components/HabboAvatar';
export { default as HabboAvatarPage } from './pages/HabboAvatarPage';
export { habboAvatarService, requestHabboFigures, getCachedHabboFigure, subscribeHabboFigures } from './api';
export { DEFAULT_HABBO_FIGURE, parseHabboFigure, serializeHabboFigure } from './figure';
