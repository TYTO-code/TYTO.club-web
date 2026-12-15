import { useEffect, useState } from 'react';
import { useTranslation } from '../../../hooks/useTranslation';
import { habboAvatarService } from '../api';
import HabboAvatarEditor from '../components/HabboAvatarEditor';
import { HABBO_CONTENT } from '../content';
import { useHabboCatalog } from '../useHabboCatalog';
import './HabboAvatarPage.css';

/** `/avatar-habbo`: o membro monta o avatar estilo Habbo (módulo `src/modules/habbo`). */
export default function HabboAvatarPage() {
  const { locale } = useTranslation();
  const text = HABBO_CONTENT[locale];
  const { catalog, error: catalogError } = useHabboCatalog();
  const [mine, setMine] = useState<{ figure: string | null } | null>(null);
  const [mineError, setMineError] = useState(false);

  useEffect(() => {
    let active = true;
    habboAvatarService
      .getMine()
      .then((figure) => active && setMine({ figure }))
      .catch(() => active && setMineError(true));
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-8">
      <h1 className="habbo-page__title">{text.title}</h1>
      <p className="habbo-page__lead">{text.lead}</p>
      {catalogError || mineError ? <p className="habbo-page__error">{text.loadError}</p> : null}
      {!catalogError && !mineError && (!catalog || !mine) ? <p className="habbo-page__status">{text.loading}</p> : null}
      {catalog && mine ? <HabboAvatarEditor catalog={catalog} initialFigure={mine.figure} /> : null}
    </main>
  );
}
