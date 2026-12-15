import { useState } from 'react';
import { useTranslation } from '../../../hooks/useTranslation';
import { habboAvatarService, type HabboCatalog } from '../api';
import { HABBO_CONTENT } from '../content';
import { HABBO_DIRECTIONS, turn, type HabboDirection } from '../directions';
import { HABBO_FIGURE_TYPES, parseHabboFigure, serializeHabboFigure, withPart, type HabboFigure } from '../figure';
import HabboAvatar from './HabboAvatar';
import './HabboAvatarEditor.css';

interface HabboAvatarEditorProps {
  catalog: HabboCatalog;
  /** Figura salva do membro (`null` = ainda não montou). */
  initialFigure: string | null;
}

/**
 * Editor do avatar estilo Habbo. Peça e cor bloqueadas pela patente aparecem com cadeado (quem
 * decide é a API, que recusa ao salvar); a prévia gira pelas 8 direções.
 */
export default function HabboAvatarEditor({ catalog, initialFigure }: HabboAvatarEditorProps) {
  const { locale } = useTranslation();
  const text = HABBO_CONTENT[locale];
  const defaults = parseHabboFigure(catalog.defaultFigure) ?? {};
  const [figure, setFigure] = useState<HabboFigure>(() => parseHabboFigure(initialFigure) ?? defaults);
  const [direction, setDirection] = useState<HabboDirection>(4);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const change = (next: HabboFigure) => {
    setFigure(next);
    setMessage(null);
  };

  const run = async (action: () => Promise<void>, ok: string, fail: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage({ text: ok, error: false });
    } catch (error) {
      setMessage({ text: error instanceof Error && error.message ? error.message : fail, error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="habbo-editor">
      <div className="habbo-editor__stage">
        <div className="habbo-editor__preview">
          <HabboAvatar figure={figure} direction={direction} animated title={text.title} className="w-36 sm:w-48" />
        </div>
        <div className="habbo-editor__turn">
          <button type="button" className="habbo-editor__turn-button" aria-label={text.turnLeft} onClick={() => setDirection(turn(direction, -1))}>
            ◀
          </button>
          <span className="text-[11px] text-slate-500" aria-hidden="true">
            {direction + 1}/{HABBO_DIRECTIONS.length}
          </span>
          <button type="button" className="habbo-editor__turn-button" aria-label={text.turnRight} onClick={() => setDirection(turn(direction, 1))}>
            ▶
          </button>
        </div>
      </div>

      <div className="habbo-editor__sections">
        {HABBO_FIGURE_TYPES.map((type) => {
          const setType = catalog.setTypes[type];
          const current = figure[type];
          const palette = catalog.palettes[setType.palette] ?? [];
          return (
            <section key={type}>
              <h3 className="habbo-editor__section-title">{text.types[type]}</h3>
              <div className="habbo-editor__options">
                {!setType.required ? (
                  <button
                    type="button"
                    className={`habbo-editor__option ${!current ? 'habbo-editor__option--active' : ''}`}
                    onClick={() => change(withPart(figure, type, null))}
                  >
                    {text.noneOption}
                  </button>
                ) : null}
                {setType.parts.map((part) => (
                  <button
                    key={part.id}
                    type="button"
                    disabled={part.locked}
                    title={part.locked ? text.lockedHint : undefined}
                    className={`habbo-editor__option ${current?.part === part.id ? 'habbo-editor__option--active' : ''} ${part.locked ? 'habbo-editor__option--locked' : ''}`}
                    onClick={() => change(withPart(figure, type, { part: part.id, color: current?.color ?? palette.find((c) => !c.locked)?.id ?? 1 }))}
                  >
                    {part.locked ? '🔒 ' : ''}
                    {text.parts[part.key] ?? part.key}
                  </button>
                ))}
              </div>
              {current ? (
                <div className="habbo-editor__swatches" role="group" aria-label={`${text.colorLabel}: ${text.types[type]}`}>
                  {palette.map((color) => (
                    <button
                      key={color.id}
                      type="button"
                      disabled={color.locked}
                      title={color.locked ? text.lockedHint : undefined}
                      aria-label={`${text.colorLabel} ${color.id}`}
                      aria-pressed={current.color === color.id}
                      className={`habbo-editor__swatch ${current.color === color.id ? 'habbo-editor__swatch--active' : ''} ${color.locked ? 'habbo-editor__swatch--locked' : ''}`}
                      style={{ backgroundColor: color.hex }}
                      onClick={() => change({ ...figure, [type]: { part: current.part, color: color.id } })}
                    />
                  ))}
                </div>
              ) : null}
            </section>
          );
        })}

        <div className="habbo-editor__actions">
          <button
            type="button"
            className="habbo-editor__primary"
            disabled={busy}
            onClick={() =>
              void run(
                async () => {
                  await habboAvatarService.saveMine(serializeHabboFigure(figure));
                },
                text.saved,
                text.saveError,
              )
            }
          >
            {busy ? text.saving : text.save}
          </button>
          <button type="button" className="habbo-editor__secondary" disabled={busy} onClick={() => change(parseHabboFigure(catalog.defaultFigure) ?? {})}>
            {text.reset}
          </button>
          <button
            type="button"
            className="habbo-editor__secondary"
            disabled={busy}
            title={text.removeHint}
            onClick={() =>
              void run(
                async () => {
                  await habboAvatarService.removeMine();
                  setFigure(parseHabboFigure(catalog.defaultFigure) ?? {});
                },
                text.removeHint,
                text.saveError,
              )
            }
          >
            {text.remove}
          </button>
          {message ? <span className={`habbo-editor__message ${message.error ? 'habbo-editor__message--error' : ''}`}>{message.text}</span> : null}
        </div>
      </div>
    </div>
  );
}
