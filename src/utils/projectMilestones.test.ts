import { describe, expect, it } from 'vitest';
import { MILESTONES_CONTENT } from '../content/projectMilestones';
import { currentMilestone, parseMilestones, parseProjects, sortByAttention, summarize } from './projectMilestones';

const m = (id: string, state: string, dueDate: string, extra = {}) => ({ id, state, dueDate, title: id, reward: 100, ...extra });

describe('marcos dos projetos', () => {
  it('lê resposta quebrada sem inventar marco e ordena por prazo', () => {
    expect(parseMilestones(null)).toEqual([]);
    const list = parseMilestones([m('b', 'on_track', '2027-03-01'), m('a', 'achieved', '2027-01-01'), m('x', 'novo', '2027-01-01'), { state: 'late' }]);
    expect(list.map((i) => i.id)).toEqual(['a', 'b']);
    expect(parseMilestones([m('a', 'late', '', { reward: -5, action: 'apagar' })])[0]).toMatchObject({ reward: 0, action: null });
  });

  it('o marco atual é o que mais pede atenção; só atingidos = nenhum', () => {
    expect(currentMilestone(parseMilestones([m('a', 'on_track', '2027-01-01'), m('b', 'late', '2027-02-01')]))?.id).toBe('b');
    const withProposal = (action?: string) => parseMilestones([m('a', 'on_track', '2027-01-01'), m('p', 'proposed', '2027-05-01', { action })]);
    expect(currentMilestone(withProposal())?.id).toBe('a');
    expect(currentMilestone(withProposal('accept'))?.id).toBe('p');
    expect(currentMilestone(parseMilestones([m('a', 'achieved', '2027-01-01')]))).toBeNull();
  });

  it('ordena por atenção e resume sem contar proposta como prêmio combinado', () => {
    const projects = parseProjects([
      { projectId: 'p1', title: 'Sem marco', milestones: [] },
      { projectId: 'p2', title: 'No prazo', milestones: [m('a', 'on_track', '2027-02-01'), m('d', 'achieved', '2026-12-01')] },
      { projectId: 'p3', title: 'Atrasado', milestones: [m('b', 'late', '2027-01-01'), m('c', 'proposed', '2027-03-01', { leaderAccepted: true })] },
    ]);
    expect(sortByAttention(projects).map((p) => p.projectId)).toEqual(['p3', 'p2', 'p1']);
    expect(summarize(projects)).toEqual({ late: 1, stalled: 0, awaitingCouncil: 1, onTrack: 1, withoutMilestone: 1, rewardOpen: 200, rewardPaid: 100 });
  });

  it('pt, en e es têm as mesmas chaves', () => {
    const keys = (v: object) => Object.entries(v).flatMap(([k, x]) => (typeof x === 'object' ? Object.keys(x).map((i) => `${k}.${i}`) : [k])).sort();
    expect(keys(MILESTONES_CONTENT.en)).toEqual(keys(MILESTONES_CONTENT.pt));
    expect(keys(MILESTONES_CONTENT.es)).toEqual(keys(MILESTONES_CONTENT.pt));
  });
});
