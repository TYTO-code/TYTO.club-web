import { useEffect, useMemo, useState } from 'react';
import { petService } from '../api';
import type { PetContent } from '../content';
import { normalizePetSheet, type NormalizedPet } from '../normalize';
import { PET_DEFAULT_FPS, clampGrid } from '../sheet';
import PetLoop from './PetLoop';
import './PetUploader.css';

interface Props {
  text: PetContent;
  onSaved: () => void;
}

/** Escolhe a imagem da IA, ajusta grade/fundo/velocidade, mostra a prévia do loop e salva. */
export default function PetUploader({ text, onSaved }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [cols, setCols] = useState(4);
  const [rows, setRows] = useState(2);
  const [frames, setFrames] = useState(8);
  const [fps, setFps] = useState(PET_DEFAULT_FPS);
  const [tolerance, setTolerance] = useState(60);
  const [result, setResult] = useState<NormalizedPet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const grid = useMemo(() => clampGrid({ cols, rows, frames }), [cols, rows, frames]);

  useEffect(() => {
    if (!file) return undefined;
    let active = true;
    normalizePetSheet(file, grid, tolerance)
      .then((next) => {
        if (!active) return URL.revokeObjectURL(next.url);
        setResult((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return next;
        });
        setError(null);
        return undefined;
      })
      .catch((e: unknown) => {
        if (!active) return;
        setResult(null);
        setError(e instanceof Error && e.message === 'too-big' ? text.tooBig : e instanceof Error ? e.message : text.saveError);
      });
    return () => {
      active = false;
    };
  }, [file, grid, tolerance, text.tooBig, text.saveError]);

  async function save() {
    if (!result) return;
    setBusy(true);
    setError(null);
    try {
      await petService.save(result.blob, result.grid, fps);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : text.saveError);
    } finally {
      setBusy(false);
    }
  }

  const number = (label: string, value: number, set: (n: number) => void, min: number, max: number) => (
    <label className="pet-uploader__field">
      <span>{label}</span>
      <input type="number" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} />
    </label>
  );

  return (
    <div className="pet-uploader">
      <label className="pet-uploader__pick">
        <span>{text.pickFile}</span>
        <input type="file" accept="image/png,image/webp,image/jpeg" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <div className="pet-uploader__grid">
        {number(text.cols, cols, setCols, 1, 8)}
        {number(text.rows, rows, setRows, 1, 9)}
        {number(text.frames, frames, setFrames, 1, cols * rows)}
        {number(text.fps, fps, setFps, 1, 24)}
        <label className="pet-uploader__field">
          <span>{text.tolerance}</span>
          <input type="range" min={0} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} />
        </label>
      </div>
      {error ? <p className="pet-uploader__error">{error}</p> : null}
      {result ? (
        <div className="pet-uploader__preview">
          <p className="pet-uploader__label">{text.preview}</p>
          <PetLoop src={result.url} cols={grid.cols} rows={grid.rows} frames={grid.frames} fps={fps} cellWidth={result.cellWidth} cellHeight={result.cellHeight} />
          <button type="button" className="pet-uploader__save" disabled={busy} onClick={() => void save()}>
            {busy ? text.saving : text.save}
          </button>
        </div>
      ) : null}
    </div>
  );
}
