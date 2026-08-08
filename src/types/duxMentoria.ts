export type DuxMentoriaStatus =
  | 'pendente_confirmacao'
  | 'confirmada'
  | 'concluida_pendente_pagamento'
  | 'concluida'
  | 'cancelada';

export interface DuxMentoria {
  id: string;
  duxUid: string;
  duxName: string;
  mentoradoUid: string;
  mentoradoName: string;
  missionId: string;
  missionTitle: string;
  rewardXp: number;
  rewardDracmas: number;
  status: DuxMentoriaStatus;
  createdAt?: unknown;
  confirmedAt?: unknown;
  completedAt?: unknown;
}
