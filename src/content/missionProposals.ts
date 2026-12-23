/** Textos das propostas de missão (aba Gestão de Meus projetos), em pt, en e es. */
import type { Locale } from '../hooks/useTranslation';

export interface MissionProposalsContent {
  title: string;
  hint: string;
  load: string;
  notConnected: string;
  empty: string;
  truncated: string;
  tasks: string;
  weight: string;
  loose: string;
  review: string;
  quickCreate: string;
  cancel: string;
  missionTitle: string;
  description: string;
  category: string;
  minTier: string;
  pool: string;
  poolHint: string;
  approve: string;
  confirm: string;
  created: string;
}

export const MISSION_PROPOSALS_CONTENT: Record<Locale, MissionProposalsContent> = {
  pt: {
    title: 'Missões propostas pela Atena',
    hint: 'A Atena agrupa as tasks abertas do ClickUp que ainda não estão em missão. Nada é criado sem a sua aprovação.',
    load: 'Ver propostas',
    notConnected: 'Conecte o ClickUp deste projeto para receber propostas.',
    empty: 'Nenhuma proposta agora: não há tasks abertas parecidas o bastante.',
    truncated: 'Há muitas tasks abertas: só as mexidas há menos tempo foram comparadas.',
    tasks: 'tasks',
    weight: 'peso',
    loose: 'Tasks sem par (ficam de fora)',
    review: 'Ajustar antes',
    quickCreate: 'Atena, criar missão',
    cancel: 'Cancelar',
    missionTitle: 'Título',
    description: 'Descrição',
    category: 'Categoria',
    minTier: 'Patente mínima',
    pool: 'Pote em Dracmas',
    poolHint: 'Sai da sua carteira e é dividido pelas tasks concluídas, conforme o peso.',
    approve: 'Criar missão',
    confirm: 'Criar a missão e tirar {n} Dracmas da sua carteira?',
    created: 'Missão criada com as tasks vinculadas.',
  },
  en: {
    title: 'Missions suggested by Atena',
    hint: 'Atena groups the open ClickUp tasks that are not in a mission yet. Nothing is created without your approval.',
    load: 'See suggestions',
    notConnected: 'Connect this project to ClickUp to get suggestions.',
    empty: 'No suggestions right now: no open tasks are similar enough.',
    truncated: 'There are many open tasks: only the most recently updated ones were compared.',
    tasks: 'tasks',
    weight: 'weight',
    loose: 'Tasks without a match (left out)',
    review: 'Adjust first',
    quickCreate: 'Atena, create it',
    cancel: 'Cancel',
    missionTitle: 'Title',
    description: 'Description',
    category: 'Category',
    minTier: 'Minimum rank',
    pool: 'Dracma pool',
    poolHint: 'Taken from your wallet and split across completed tasks by weight.',
    approve: 'Create mission',
    confirm: 'Create the mission and take {n} Dracmas from your wallet?',
    created: 'Mission created with its tasks linked.',
  },
  es: {
    title: 'Misiones propuestas por Atena',
    hint: 'Atena agrupa las tareas abiertas de ClickUp que aún no están en una misión. Nada se crea sin tu aprobación.',
    load: 'Ver propuestas',
    notConnected: 'Conecta el ClickUp de este proyecto para recibir propuestas.',
    empty: 'Sin propuestas por ahora: no hay tareas abiertas lo bastante parecidas.',
    truncated: 'Hay muchas tareas abiertas: solo se compararon las modificadas más recientemente.',
    tasks: 'tareas',
    weight: 'peso',
    loose: 'Tareas sin pareja (quedan fuera)',
    review: 'Ajustar antes',
    quickCreate: 'Atena, crear misión',
    cancel: 'Cancelar',
    missionTitle: 'Título',
    description: 'Descripción',
    category: 'Categoría',
    minTier: 'Rango mínimo',
    pool: 'Bote en Dracmas',
    poolHint: 'Sale de tu cartera y se reparte entre las tareas completadas según el peso.',
    approve: 'Crear misión',
    confirm: '¿Crear la misión y sacar {n} Dracmas de tu cartera?',
    created: 'Misión creada con las tareas vinculadas.',
  },
};
