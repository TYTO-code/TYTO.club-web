export interface SemesterBounds {
  year: number;
  half: 1 | 2;
  label: string;
  start: Date;
  /** Exclusivo — o semestre vai até (mas não inclui) esta data. */
  end: Date;
}

/** Semestre calendário (Jan–Jun / Jul–Dez) que contém `date` — usado pra Prestação de Contas (Art. 7º). */
export function getSemesterBounds(date: Date = new Date()): SemesterBounds {
  const year = date.getFullYear();
  const half: 1 | 2 = date.getMonth() < 6 ? 1 : 2;
  const start = new Date(year, half === 1 ? 0 : 6, 1);
  const end = new Date(year, half === 1 ? 6 : 12, 1);
  return { year, half, label: `${half}º semestre de ${year}`, start, end };
}

export function semesterReportId(polisId: string, year: number, half: 1 | 2): string {
  return `${polisId}_${year}H${half}`;
}

/** O semestre calendário imediatamente anterior ao que contém `date` — usado pra avaliar pontualidade (já venceu). */
export function getPreviousSemesterBounds(date: Date = new Date()): SemesterBounds {
  const current = getSemesterBounds(date);
  return current.half === 1 ? getSemesterBounds(new Date(current.year - 1, 6, 1)) : getSemesterBounds(new Date(current.year, 0, 1));
}
