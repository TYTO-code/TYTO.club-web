import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { CompanyTierConfig } from '../types/companyTierConfig';

const UNRATIFIED: CompanyTierConfig = { ratified: false };

/** Status público de ratificação da escala de Tier (`docs/EMPRESAS.md` Art. 9º §3º) — qualquer
 * membro autenticado lê, diferente do caso do Dominatium que decidiu isso (`dominatium_cases`,
 * restrito a Rex/proponente/roster votante). */
export function useCompanyTierRatification() {
  const [config, setConfig] = useState<CompanyTierConfig>(UNRATIFIED);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'platform_config', 'company_tier'),
      (snap) => {
        setConfig(snap.exists() ? (snap.data() as CompanyTierConfig) : UNRATIFIED);
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar status de ratificação do Tier:', error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  return { config, loading };
}
