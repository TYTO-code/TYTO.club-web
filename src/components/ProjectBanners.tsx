import { useMyProjectBanners } from '../hooks/useMyProjectBanners';
import { useTranslation } from '../hooks/useTranslation';
import { projectDashboardHref, visibleBanners } from '../utils/projectBanners';
import './ProjectBanners.css';

/**
 * Projetos do membro no topo do Domus: estandartes no Tema Medieval, logos em círculo com borda
 * metálica nos outros temas (a troca é só de CSS, por `data-theme`). Sem projeto, volta o
 * "Bem-vindo(a)".
 */
export default function ProjectBanners({ userId, userName }: { userId?: string; userName: string }) {
  const { t } = useTranslation();
  const { banners, loading } = useMyProjectBanners(userId);

  if (loading) return <div className="project-banners project-banners--loading" aria-hidden="true" />;

  if (banners.length === 0) {
    return (
      <div className="text-sm text-slate-400 font-mono">
        {t.dashboard.welcome}, <span className="font-bold text-slate-100">{userName}</span>!
      </div>
    );
  }

  const { shown, hidden } = visibleBanners(banners);

  return (
    <ul className="project-banners" aria-label={t.dashboard.myProjects}>
      {shown.map((banner) => {
        const role = t.dashboard.projectRoles[banner.role];
        return (
          <li key={banner.id} className="project-banner">
            <a
              href={projectDashboardHref(banner.id)}
              className={`project-banner-link project-banner--${banner.role}`}
              title={`${banner.title} · ${role}`}
              aria-label={`${banner.title} (${role})`}
            >
              <span className="project-banner-emblem">
                {banner.logoUrl ? (
                  <img src={banner.logoUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
                ) : (
                  <span className="project-banner-monogram">{banner.monogram}</span>
                )}
              </span>
            </a>
          </li>
        );
      })}
      {hidden > 0 && (
        <li className="project-banner project-banner-more">
          <a href="/project-dashboard" className="project-banner-link">
            {t.dashboard.moreProjects.replace('{count}', String(hidden))}
          </a>
        </li>
      )}
    </ul>
  );
}
