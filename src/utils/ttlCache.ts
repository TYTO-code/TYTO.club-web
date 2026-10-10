/**
 * Memoriza o resultado de um carregamento assíncrono por `ttlMs`. Chamadas simultâneas
 * compartilham a mesma promessa, e uma falha não fica guardada (a próxima chamada tenta de novo).
 *
 * Existe para economizar leituras do Firestore: vários painéis montados juntos (Admin, CMT,
 * Conselho) leem a mesma coleção e passam a dividir uma única leitura.
 */
export function createTtlCache<T>(load: () => Promise<T>, ttlMs: number, now: () => number = Date.now) {
  let value: { data: T; at: number } | null = null;
  let inFlight: Promise<T> | null = null;

  function get(): Promise<T> {
    if (value && now() - value.at < ttlMs) return Promise.resolve(value.data);
    if (inFlight) return inFlight;
    inFlight = load()
      .then((data) => {
        value = { data, at: now() };
        return data;
      })
      .finally(() => {
        inFlight = null;
      });
    return inFlight;
  }

  function invalidate() {
    value = null;
  }

  return { get, invalidate };
}
