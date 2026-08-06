import { useMemo, useState } from 'react';
import { KeyRound, ShieldAlert } from 'lucide-react';
import { ToolPanel, CopyButton, inputClass, labelClass, InfoBanner, ErrorBanner } from './DevToolsUI';
import { highlightJson } from '../../utils/devtools/jsonHighlight';
import { decodeJwt, extractDateClaims, type DateClaim } from '../../utils/devtools/jwt';

const DATE_CLAIM_LABELS: Record<DateClaim, string> = {
  iat: 'Emitido em (iat)',
  exp: 'Expira em (exp)',
  nbf: 'Não válido antes de (nbf)',
};

export default function JwtDecoderTool() {
  const [token, setToken] = useState('');

  const result = useMemo(() => {
    if (!token.trim()) return null;

    try {
      return { decoded: decodeJwt(token), error: null as string | null };
    } catch (error) {
      return { decoded: null, error: error instanceof Error ? error.message : 'Token inválido.' };
    }
  }, [token]);

  const dateClaims = result?.decoded ? extractDateClaims(result.decoded.payload) : {};
  const headerJson = result?.decoded ? JSON.stringify(result.decoded.header, null, 2) : '';
  const payloadJson = result?.decoded ? JSON.stringify(result.decoded.payload, null, 2) : '';

  return (
    <ToolPanel icon={KeyRound} title="JWT Decoder" description="Decodifique o header e o payload de um JSON Web Token.">
      <div className="space-y-4">
        <div className="space-y-2">
          <label className={labelClass}>Token JWT</label>
          <textarea
            value={token}
            onChange={(event) => setToken(event.target.value)}
            rows={4}
            spellCheck={false}
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
            className={`${inputClass} resize-y break-all`}
          />
        </div>

        {result?.error && <ErrorBanner message={result.error} />}

        {result?.decoded && (
          <>
            <InfoBanner message="A assinatura do token não é validada aqui — apenas o header e o payload são decodificados." />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                <p className="text-[10px] uppercase text-slate-500 font-bold">Algoritmo</p>
                <p className="text-sm font-mono text-violet-300">
                  {String(result.decoded.header.alg ?? '—')}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                <p className="text-[10px] uppercase text-slate-500 font-bold">Tipo</p>
                <p className="text-sm font-mono text-violet-300">
                  {String(result.decoded.header.typ ?? '—')}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                <p className="text-[10px] uppercase text-slate-500 font-bold">Assinatura</p>
                <p className="text-sm font-mono text-slate-400 truncate">{result.decoded.signature || '—'}</p>
              </div>
            </div>

            {Object.keys(dateClaims).length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(Object.entries(dateClaims) as [DateClaim, Date][]).map(([claim, date]) => (
                  <div key={claim} className="rounded-lg border border-white/10 bg-black/20 p-3">
                    <p className="text-[10px] uppercase text-slate-500 font-bold">{DATE_CLAIM_LABELS[claim]}</p>
                    <p className="text-xs font-mono text-slate-200">{date.toLocaleString('pt-BR')}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={labelClass}>Header</label>
                  <CopyButton getText={() => headerJson} />
                </div>
                <pre
                  className="w-full max-h-72 overflow-auto rounded-lg border border-white/10 bg-black/40 p-3 text-xs font-mono leading-relaxed whitespace-pre-wrap break-all"
                  dangerouslySetInnerHTML={{ __html: highlightJson(headerJson) }}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={labelClass}>Payload</label>
                  <CopyButton getText={() => payloadJson} />
                </div>
                <pre
                  className="w-full max-h-72 overflow-auto rounded-lg border border-white/10 bg-black/40 p-3 text-xs font-mono leading-relaxed whitespace-pre-wrap break-all"
                  dangerouslySetInnerHTML={{ __html: highlightJson(payloadJson) }}
                />
              </div>
            </div>
          </>
        )}

        {!token.trim() && (
          <p className="flex items-center gap-2 text-xs text-slate-500 italic">
            <ShieldAlert className="h-3.5 w-3.5" /> Cole um token JWT acima para decodificar.
          </p>
        )}
      </div>
    </ToolPanel>
  );
}
