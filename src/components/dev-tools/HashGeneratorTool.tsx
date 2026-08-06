import { useEffect, useState } from 'react';
import { Hash } from 'lucide-react';
import { ToolPanel, CopyButton, inputClass, labelClass } from './DevToolsUI';
import {
  computeHashes,
  HASH_ALGORITHMS,
  HASH_ALGORITHM_LABELS,
  type HashAlgorithm,
} from '../../utils/devtools/hash';

export default function HashGeneratorTool() {
  const [text, setText] = useState('');
  const [hashes, setHashes] = useState<Record<HashAlgorithm, string>>({
    MD5: '',
    'SHA-1': '',
    'SHA-256': '',
    'SHA-512': '',
  });

  useEffect(() => {
    let cancelled = false;

    computeHashes(text).then((result) => {
      if (!cancelled) setHashes(result);
    });

    return () => {
      cancelled = true;
    };
  }, [text]);

  return (
    <ToolPanel icon={Hash} title="Hash Generator" description="Gere hashes MD5, SHA1, SHA256 e SHA512 em tempo real.">
      <div className="space-y-4">
        <div className="space-y-2">
          <label className={labelClass}>Texto</label>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={4}
            spellCheck={false}
            placeholder="Digite ou cole um texto para gerar os hashes..."
            className={`${inputClass} resize-y`}
          />
        </div>

        <div className="space-y-3">
          {HASH_ALGORITHMS.map((algorithm) => (
            <div key={algorithm} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className={labelClass}>{HASH_ALGORITHM_LABELS[algorithm]}</label>
                <CopyButton getText={() => hashes[algorithm]} className={!hashes[algorithm] ? 'opacity-40 pointer-events-none' : ''} />
              </div>
              <code className="block w-full rounded-lg border border-white/10 bg-black/30 p-3 text-xs font-mono text-violet-300 break-all min-h-[2.75rem]">
                {hashes[algorithm] || '—'}
              </code>
            </div>
          ))}
        </div>
      </div>
    </ToolPanel>
  );
}
