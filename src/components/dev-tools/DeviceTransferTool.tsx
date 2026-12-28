import { useRef, useState } from 'react';
import { Send, Smartphone, Paperclip, Download } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useTheme } from '../../hooks/useTheme';
import { basePaletteVars, hexToTriplet } from '../../config/themePalettes';
import { useDeviceTransfer } from '../../hooks/useDeviceTransfer';
import { DEVICE_TRANSFER_TEXT } from '../../content/deviceTransfer';
import { formatSize } from '../../utils/deviceTransfer';
import {
  CopyButton,
  ErrorBanner,
  FieldGroup,
  InfoBanner,
  SuccessBanner,
  ToolPanel,
  buttonGhostClass,
  buttonPrimaryClass,
  inputClass,
} from './DevToolsUI';
import './DeviceTransferTool.css';

/** Paleta padrão (escura) aplicada só ao painel de pedra, para o texto não virar tinta de pergaminho. */
const STONE_PALETTE: React.CSSProperties = Object.fromEntries(
  Object.entries(basePaletteVars()).map(([name, hex]) => [name, hexToTriplet(hex)]),
);

export default function DeviceTransferTool() {
  const { themeId } = useTheme();
  const stone = themeId === 'medieval';
  const { locale } = useTranslation();
  const tx = DEVICE_TRANSFER_TEXT[locale];
  const transfer = useDeviceTransfer();
  const [key, setKey] = useState('');
  const [text, setText] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const { status } = transfer;
  const connected = status === 'connected';
  const active = status !== 'idle' && status !== 'error' && status !== 'refused';

  return (
    <ToolPanel
      icon={Smartphone}
      title={tx.name}
      description={tx.description}
      surfaceClass={stone ? 'device-stone-panel' : undefined}
      style={stone ? STONE_PALETTE : undefined}
    >
      <div className="space-y-4">
        <FieldGroup label={tx.keyLabel}>
          <div className="flex gap-2">
            <input
              className={inputClass}
              value={key}
              disabled={active}
              placeholder={tx.keyPlaceholder}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setKey(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !active && transfer.connect(key)}
            />
            {active ? (
              <button type="button" className={buttonGhostClass} onClick={transfer.disconnect}>
                {tx.disconnect}
              </button>
            ) : (
              <button type="button" className={buttonPrimaryClass} onClick={() => transfer.connect(key)}>
                {tx.connect}
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">{tx.keyHint}</p>
        </FieldGroup>

        {transfer.invalidKey && <ErrorBanner message={tx.invalidKey} />}
        {status === 'error' && <ErrorBanner message={tx.failed} />}
        {status === 'refused' && <InfoBanner message={tx.refused} />}
        {status === 'waiting' && <InfoBanner message={`${tx.waiting} ${tx.sameNetwork}`} />}
        {status === 'connecting' && <InfoBanner message={tx.connecting} />}
        {connected && <SuccessBanner message={`${tx.connected} · ${transfer.myLabel} ↔ ${transfer.peerLabel}`} />}

        {status === 'approving' && (
          <div className="device-transfer__approve rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300">
            <p>{tx.approve(transfer.peerLabel)}</p>
            <p className="device-transfer__code text-amber-300">{transfer.peerLabel}</p>
            <div className="flex gap-2">
              <button type="button" className={buttonPrimaryClass} onClick={() => void transfer.approve(true)}>
                {tx.accept}
              </button>
              <button type="button" className={buttonGhostClass} onClick={() => void transfer.approve(false)}>
                {tx.refuse}
              </button>
            </div>
          </div>
        )}

        {connected && (
          <>
            <div className="device-transfer__log rounded-xl border border-white/10 bg-black/10" aria-live="polite">
              {transfer.items.length === 0 && <p className="text-xs text-slate-500">{tx.empty}</p>}
              {transfer.items.map((item) => (
                <div key={item.id} className={`device-transfer__item device-transfer__item--${item.from} rounded-xl text-slate-100 ${item.from === 'me' ? 'bg-violet-500/20' : 'bg-black/20'}`}>
                  <span className="device-transfer__who text-slate-400">{item.from === 'me' ? tx.you : tx.other}</span>
                  {item.kind === 'msg' ? (
                    <>
                      <p className="device-transfer__text">{item.text}</p>
                      {item.from === 'peer' && <CopyButton getText={() => item.text ?? ''} label={tx.copy} />}
                    </>
                  ) : (
                    <p className="device-transfer__text">
                      {item.name} · {formatSize(item.size ?? 0)}
                      {item.done !== undefined && item.done < (item.size ?? 0) && (
                        <span> · {tx.receiving} {Math.round(((item.done ?? 0) / Math.max(item.size ?? 1, 1)) * 100)}%</span>
                      )}
                      {item.url && (
                        <a className="device-transfer__download text-cyan-300" href={item.url} download={item.name}>
                          <Download className="h-3.5 w-3.5" /> {tx.download}
                        </a>
                      )}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                className={inputClass}
                value={text}
                placeholder={tx.messagePlaceholder}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && transfer.sendMessage(text)) setText('');
                }}
              />
              <button
                type="button"
                className={buttonPrimaryClass}
                onClick={() => transfer.sendMessage(text) && setText('')}
              >
                <Send className="h-4 w-4" /> {tx.send}
              </button>
              <button type="button" className={buttonGhostClass} onClick={() => fileInput.current?.click()}>
                <Paperclip className="h-4 w-4" /> {tx.sendFile}
              </button>
              <input
                ref={fileInput}
                type="file"
                multiple
                hidden
                onChange={(e) => {
                  Array.from(e.target.files ?? []).forEach((f) => void transfer.sendFile(f));
                  e.target.value = '';
                }}
              />
            </div>
          </>
        )}
      </div>
    </ToolPanel>
  );
}
