/**
 * Módulo `pets`: o membro cria a sequência de quadros na IA dele (a TYTO só dá o prompt) e o site toca em
 * loop. Backend: módulo `pets` da TYTO.club-API (`/api/pets`).
 */
export { default as PetLoop } from './components/PetLoop';
export { default as PetPage } from './pages/PetPage';
export { petService } from './api';
