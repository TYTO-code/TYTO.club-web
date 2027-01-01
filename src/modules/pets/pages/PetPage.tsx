import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from '../../../hooks/useTranslation';
import { auth } from '../../../services/firebase';
import { petService, type PetDto } from '../api';
import PetLoop from '../components/PetLoop';
import PetUploader from '../components/PetUploader';
import { PET_CONTENT } from '../content';
import './PetPage.css';

/** `/pet`: o membro copia o prompt da TYTO, cria a sequência na IA dele e envia a imagem (módulo `src/modules/pets`). */
export default function PetPage() {
  const { locale } = useTranslation();
  const text = PET_CONTENT[locale];
  const [mine, setMine] = useState<PetDto | null>(null);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const dto = await petService.getMine();
      setMine(dto);
      setFailed(false);
      const uid = auth.currentUser?.uid;
      setSheetUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return null;
      });
      if (dto.pet && uid) setSheetUrl(await petService.sheetUrl(uid));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => () => {
    if (sheetUrl) URL.revokeObjectURL(sheetUrl);
  }, [sheetUrl]);

  async function copy() {
    await navigator.clipboard.writeText(text.prompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function remove() {
    await petService.remove();
    setMessage(text.removed);
    await load();
  }

  const pet = mine?.pet ?? null;
  return (
    <main className="pet-page">
      <h1 className="pet-page__title">{text.title}</h1>
      <p className="pet-page__lead">{text.lead}</p>
      {failed ? <p className="pet-page__error">{text.loadError}</p> : null}
      {message ? <p className="pet-page__status">{message}</p> : null}

      <section className="pet-page__card">
        <h2 className="pet-page__h2">{text.current}</h2>
        {pet && sheetUrl ? (
          <div className="pet-page__current">
            <PetLoop src={sheetUrl} cols={pet.cols} rows={pet.rows} frames={pet.frames} fps={pet.fps} cellWidth={pet.width / pet.cols} cellHeight={pet.height / pet.rows} />
            {pet.status === 'pending' ? <p className="pet-page__status">{text.pendingReview}</p> : null}
            <button type="button" className="pet-page__ghost" onClick={() => void remove()}>{text.remove}</button>
          </div>
        ) : (
          <p className="pet-page__status">{mine ? text.none : '…'}</p>
        )}
      </section>

      <section className="pet-page__card">
        <h2 className="pet-page__h2">{text.promptTitle}</h2>
        <p className="pet-page__hint">{text.promptHint}</p>
        <pre className="pet-page__prompt">{text.prompt}</pre>
        <button type="button" className="pet-page__copy" onClick={() => void copy()}>{copied ? text.copied : text.copy}</button>
      </section>

      <section className="pet-page__card">
        <h2 className="pet-page__h2">{text.uploadTitle}</h2>
        <PetUploader text={text} onSaved={() => { setMessage(text.saved); void load(); }} />
      </section>
    </main>
  );
}
