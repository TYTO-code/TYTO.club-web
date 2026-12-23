import { useEffect, useMemo, useState } from 'react';
import { deleteField, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { Loader2, Save, Trash2, UserPlus } from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import MissionProposalsPanel from './MissionProposalsPanel';
import ClickUpConnectPanel from '../clickup/ClickUpConnectPanel';
import ProjectLogoEditor from '../project-dashboard/ProjectLogoEditor';
import ProjectMapClients from '../project-dashboard/ProjectMapClients';
import ProjectProductsPanel from '../project-dashboard/ProjectProductsPanel';
import ProjectSellersPanel from '../project-dashboard/ProjectSellersPanel';
import { MISSION_PROPOSALS_CONTENT } from '../../content/missionProposals';
import type { ProjectRoomContent } from '../../content/projectRoom';
import { useTranslation } from '../../hooks/useTranslation';
import { db } from '../../services/firebase';
import type { PublicUser } from '../../services/userService';
import { calculateProjectIpt } from '../../utils/companyTier';
import { nameOf } from '../../utils/projectRetrato';
import {
  METRIC_KEYS,
  PROJECT_STATUS_OPTIONS,
  canEditProjectStatus,
  isProjectStatusOption,
  metricsFormFrom,
  metricsPatch,
  type MetricsForm,
} from '../../utils/projectManage';
import './ProjectManagePanel.css';

interface ManagedProject {
  id: string;
  title: string;
  members?: Record<string, string>;
  [key: string]: unknown;
}

interface Props {
  project: Pick<ManagedProject, 'id' | 'title' | 'members'>;
  uid: string;
  isAdmin: boolean;
  users: PublicUser[];
  names: ReadonlyMap<string, string>;
  c: ProjectRoomContent;
  onChanged: () => Promise<void>;
}

/**
 * Aba Gestão (líder, sócio ou admin): status, membros, métricas de negócio (IPT), ClickUp, logo,
 * produtos, vendedores e clientes no mapa. Grava em `project_stats` como o painel antigo, com as
 * mesmas regras do Firestore (líder ou admin), ou chama a API onde a função já é da API (produtos).
 */
export default function ProjectManagePanel({ project, uid, isAdmin, users, names, c, onChanged }: Props) {
  const { showAlert, showConfirm } = useAlertModal();
  const { locale } = useTranslation();
  const proposalsTitle = (MISSION_PROPOSALS_CONTENT[locale] ?? MISSION_PROPOSALS_CONTENT.pt).title;
  const [live, setLive] = useState<Record<string, unknown> | null>(null);
  const [newMember, setNewMember] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [newRole, setNewRole] = useState<'partner' | 'contributor'>('contributor');
  const [busy, setBusy] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<MetricsForm | null>(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'project_stats', project.id),
      (snap) => setLive(snap.exists() ? snap.data() : null),
      (error) => console.error('Erro ao acompanhar o projeto:', error)
    );
    return () => unsubscribe();
  }, [project.id]);

  const data = useMemo(() => ({ ...project, ...(live ?? {}) }) as ManagedProject, [project, live]);
  const members = (data.members ?? {}) as Record<string, string>;
  const isLeader = members[uid] === 'leader';
  const canManageProducts = isAdmin || isLeader || members[uid] === 'partner';
  const canEditStatus = canEditProjectStatus(isLeader, isAdmin);

  useEffect(() => {
    setMetrics(metricsFormFrom(data));
    // Só ao trocar de projeto: o formulário não deve ser sobrescrito enquanto o líder digita.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, live === null]);

  const ipt = useMemo(
    () =>
      calculateProjectIpt({
        financials: data.financials as never,
        productMetrics: data.productMetrics as never,
        roi: data.roi as number | undefined,
        cac: data.cac as number | undefined,
        ltv: data.ltv as number | undefined,
        clients: data.clients as Array<{ status?: string }> | undefined,
      }),
    [data]
  );

  const needle = memberSearch.trim().toLowerCase();
  const assignable = users.filter((u) => !members[u.uid] && (needle === '' || String(u.name ?? '').toLowerCase().includes(needle)));
  const ref = doc(db, 'project_stats', project.id);

  const changeStatus = async (status: string) => {
    if (!canEditStatus || !isProjectStatusOption(status) || status === data.status) return;
    setBusy('status');
    try {
      // `updateDoc` (sem `members`): o admin que não é líder não vira líder por aqui.
      await updateDoc(ref, { status });
      showAlert(c.statusSaved, { type: 'success' });
      await onChanged();
    } catch (error) {
      console.error('Falha ao mudar o status do projeto:', error);
      showAlert(c.statusFailed, { type: 'error' });
    } finally {
      setBusy(null);
    }
  };

  const addMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLeader) {
      showAlert(c.onlyLeaderMembers, { type: 'warning' });
      return;
    }
    if (!newMember) return;
    setBusy('member');
    try {
      // `setDoc` com merge e reafirmando o próprio líder: projeto criado só pelo backend pode não ter o
      // documento ainda (a regra de criação exige o líder no próprio write).
      await setDoc(ref, { title: data.title, members: { [uid]: 'leader', [newMember]: newRole } }, { merge: true });
      setNewMember('');
      setMemberSearch('');
      showAlert(c.memberAdded, { type: 'success' });
      await onChanged();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setBusy(null);
    }
  };

  const removeMember = async (memberUid: string) => {
    if (!isLeader) return;
    if (memberUid === uid) {
      showAlert(c.leaderCannotLeave, { type: 'warning' });
      return;
    }
    if (!(await showConfirm(c.confirmRemoveMember, { confirmLabel: c.removeMember, tone: 'danger' }))) return;
    setBusy(`remove-${memberUid}`);
    try {
      await setDoc(ref, { title: data.title, members: { [uid]: 'leader', [memberUid]: deleteField() } }, { merge: true });
      showAlert(c.memberRemoved, { type: 'success' });
      await onChanged();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setBusy(null);
    }
  };

  const saveMetrics = async () => {
    if (!isLeader || !metrics) return;
    setBusy('metrics');
    try {
      await setDoc(ref, { title: data.title, members: { [uid]: 'leader' }, ...metricsPatch(metrics, data) }, { merge: true });
      showAlert(c.metricsSaved, { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setBusy(null);
    }
  };

  const currentStatus = typeof data.status === 'string' ? data.status : '';

  return (
    <div className="project-manage">
      <p className="project-manage__hint">{c.manageIntro}</p>

      <section className="project-manage__card">
        <h3 className="project-manage__title">{c.statusTitle}</h3>
        <select
          className="project-manage__input"
          value={isProjectStatusOption(currentStatus) ? currentStatus : ''}
          disabled={!canEditStatus || busy === 'status'}
          onChange={(e) => void changeStatus(e.target.value)}
        >
          {!isProjectStatusOption(currentStatus) && <option value="">{currentStatus || '—'}</option>}
          {PROJECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{c.statusOptions[s]}</option>
          ))}
        </select>
      </section>

      <section className="project-manage__card" data-tutorial="project-team-manage">
        <h3 className="project-manage__title">{c.membersTitle}</h3>
        <ul className="project-manage__members">
          {Object.entries(members).map(([memberUid, role]) => (
            <li key={memberUid}>
              <span className="project-manage__name">{nameOf(names, memberUid)}</span>
              <span className="project-manage__role">{c.roles[role as keyof ProjectRoomContent['roles']] ?? role}</span>
              {isLeader && memberUid !== uid && (
                <button type="button" title={c.removeMember} disabled={busy === `remove-${memberUid}`} onClick={() => void removeMember(memberUid)}>
                  {busy === `remove-${memberUid}` ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                </button>
              )}
            </li>
          ))}
        </ul>
        {isLeader ? (
          <form className="project-manage__row" onSubmit={addMember}>
            <input
              type="search"
              className="project-manage__input"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder={c.searchMember}
              aria-label={c.searchMember}
            />
            <select className="project-manage__input" value={newMember} onChange={(e) => setNewMember(e.target.value)}>
              <option value="">{c.selectMember}</option>
              {assignable.map((u) => (
                <option key={u.uid} value={u.uid}>{u.name}</option>
              ))}
            </select>
            <select className="project-manage__input project-manage__input--sm" value={newRole} onChange={(e) => setNewRole(e.target.value as 'partner' | 'contributor')} aria-label={c.roleLabel}>
              <option value="contributor">{c.roles.contributor}</option>
              <option value="partner">{c.roles.partner}</option>
            </select>
            <button type="submit" className="project-manage__btn" disabled={!newMember || busy === 'member'}>
              {busy === 'member' ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />} {c.addMember}
            </button>
          </form>
        ) : (
          <p className="project-manage__hint">{c.onlyLeaderMembers}</p>
        )}
      </section>

      <section className="project-manage__card" data-tutorial="project-metrics">
        <h3 className="project-manage__title">{c.metricsTitle}</h3>
        <p className="project-manage__hint">{c.metricsHint}</p>
        <p className="project-manage__ipt" data-tutorial="project-ipt">
          {c.iptTitle}: {ipt.ipt === null ? c.iptNoData : <strong>{Math.round(ipt.ipt)}</strong>}
        </p>
        {metrics && (
          <div className="project-manage__grid">
            {METRIC_KEYS.map((key) => (
              <label key={key} className="project-manage__field">
                <span>{c.metrics[key]}</span>
                <input
                  className="project-manage__input"
                  inputMode="decimal"
                  value={metrics[key]}
                  disabled={!isLeader}
                  onChange={(e) => setMetrics({ ...metrics, [key]: e.target.value })}
                />
              </label>
            ))}
          </div>
        )}
        {isLeader && (
          <button type="button" className="project-manage__btn" disabled={busy === 'metrics'} onClick={() => void saveMetrics()}>
            {busy === 'metrics' ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} {c.saveMetrics}
          </button>
        )}
      </section>

      {isLeader && (
        <section className="project-manage__card" data-tutorial="project-clickup">
          <h3 className="project-manage__title">{c.clickupTitle}</h3>
          <ClickUpConnectPanel
            projectId={project.id}
            connected={Boolean(data.clickupConnected)}
            listId={data.clickupListId as string | undefined}
            scopeKind={data.clickupScopeKind as string | undefined}
            workspaceId={data.clickupWorkspaceId as string | undefined}
          />
        </section>
      )}

      {isLeader && Boolean(data.clickupConnected) && (
        <section className="project-manage__card">
          <h3 className="project-manage__title">{proposalsTitle}</h3>
          <MissionProposalsPanel key={project.id} projectId={project.id} />
        </section>
      )}

      {isLeader && (
        <section className="project-manage__card">
          <h3 className="project-manage__title">{c.logoTitle}</h3>
          <ProjectLogoEditor projectId={project.id} projectTitle={data.title} leaderUid={uid} currentLogo={data.logoUrl} />
        </section>
      )}

      <section className="project-manage__card" data-tutorial="project-products">
        <h3 className="project-manage__title">{c.productsTitle}</h3>
        <ProjectProductsPanel projectId={project.id} projectTitle={data.title} canManage={canManageProducts} />
      </section>

      {(isLeader || isAdmin) && (
        <section className="project-manage__card" data-tutorial="project-sellers">
          <h3 className="project-manage__title">{c.sellersTitle}</h3>
          <ProjectSellersPanel projectId={project.id} approverUid={uid} isAdmin={isAdmin} />
        </section>
      )}

      {isLeader && (
        <section className="project-manage__card">
          <h3 className="project-manage__title">{c.mapClientsTitle}</h3>
          <ProjectMapClients projectId={project.id} projectTitle={data.title} uid={uid} />
        </section>
      )}
    </div>
  );
}
