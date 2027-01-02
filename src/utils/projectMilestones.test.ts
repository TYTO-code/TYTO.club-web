import { describe, expect, it } from 'vitest';
import { MILESTONES_CONTENT } from '../content/projectMilestones';
import { currentMilestone, milestonesToShow, needsReason, parseBoard, parseMilestones, pendingActions, parseProjects, sortByAttention, summarize } from './projectMilestones';

const m = (id: string, state: string, dueDate: string, extra = {}) => ({ id, state, dueDate, title: id, reward: 100, ...extra });

describe('marcos dos projetos', () => {
  it('lê resposta quebrada sem inventar marco e ordena por prazo', () => {
    expect(parseMilestones(null)).toEqual([]);
    const list = parseMilestones([m('b', 'on_track', '2027-03-01'), m('a', 'achieved', '2027-01-01'), m('x', 'novo', '2027-01-01'), { state: 'late' }]);
    expect(list.map((i) => i.id)).toEqual(['a', 'b']);
    expect(parseMilestones([m('a', 'late', '', { reward: -5, actions: ['cancel', 'apagar', 'submit'] })])[0]).toMatchObject({ reward: 0, actions: ['submit', 'cancel'] });
  });

  it('o marco atual é o que mais pede atenção; só atingidos = nenhum', () => {
    expect(currentMilestone(parseMilestones([m('a', 'on_track', '2027-01-01'), m('b', 'late', '2027-02-01')]))?.id).toBe('b');
    const withProposal = (...actions: string[]) => parseMilestones([m('a', 'on_track', '2027-01-01'), m('p', 'proposed', '2027-05-01', { actions })]);
    expect(currentMilestone(withProposal('cancel'))?.id).toBe('a');
    expect(currentMilestone(withProposal('accept'))?.id).toBe('p');
    expect(currentMilestone(parseMilestones([m('a', 'achieved', '2027-01-01')]))).toBeNull();
  });

  it('um marco que espera decisão aparece mesmo com outro atrasado na frente', () => {
    const list = parseMilestones([m('a', 'late', '2027-01-01'), m('b', 'in_review', '2027-02-01', { actions: ['confirm'] }), m('c', 'on_track', '2027-03-01', { actions: ['cancel'] })]);
    expect(milestonesToShow(list).map((i) => i.id)).toEqual(['a', 'b']);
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

  it('lê o quadro do projeto e separa o que é decisão do que é desistência', () => {
    expect(parseBoard(null)).toEqual({ canPropose: false, team: [], milestones: [] });
    const board = parseBoard({ canPropose: true, team: [{ uid: 'a', name: 'Ana', leader: true }, { name: 'x' }], milestones: [m('a', 'awaiting_rex', '2027-01-01', { actions: ['veto', 'approve', 'cancel'] })] });
    expect(board.team).toEqual([{ uid: 'a', name: 'Ana', leader: true }]);
    expect(pendingActions(board.milestones[0]!)).toEqual(['approve', 'veto']);
    expect([needsReason('veto'), needsReason('accept')]).toEqual([true, false]);
  });

  it('pt, en e es têm as mesmas chaves', () => {
    const keys = (v: object) => Object.entries(v).flatMap(([k, x]) => (typeof x === 'object' ? Object.keys(x).map((i) => `${k}.${i}`) : [k])).sort();
    expect(keys(MILESTONES_CONTENT.en)).toEqual(keys(MILESTONES_CONTENT.pt));
    expect(keys(MILESTONES_CONTENT.es)).toEqual(keys(MILESTONES_CONTENT.pt));
  });
});
