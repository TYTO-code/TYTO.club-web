/**
 * Sensor de inclinação do celular que balança os papéis presos por pino (`PapelPendulo`).
 * Um só ouvinte e um só laço de animação para a página inteira: o ângulo vai para a variável CSS
 * `--papel-giro` no <html>, e cada papel só aplica `rotate`. O sensor liga enquanto houver ao menos um
 * papel montado e nunca roda com "reduzir movimento" ligado. Sem sensor (desktop), nada acontece.
 * No iOS o navegador pede permissão, e só um toque do membro pode pedi-la (`pedirPermissaoPapel`).
 */
import { anguloAlvo, emRepouso, passoPendulo, type EstadoPendulo } from '../utils/papelPendulo';

export type StatusPapel = 'inativo' | 'precisa-permissao' | 'ativo' | 'indisponivel';

type OrientacaoComPermissao = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

const ATRIBUTO = 'data-papel-pendulo';
const VARIAVEL = '--papel-giro';

let usos = 0;
let status: StatusPapel = 'inativo';
const ouvintes = new Set<() => void>();
let estado: EstadoPendulo = { angulo: 0, velocidade: 0 };
let alvo = 0;
let quadro = 0;
let ultimo = 0;
let escutando = false;
let movimentoReduzido: MediaQueryList | null = null;
let esperaPermissao = 0;
const ESPERA_SENSOR_MS = 1500;

function mudarStatus(novo: StatusPapel) {
  if (novo === status) return;
  status = novo;
  ouvintes.forEach((avisar) => avisar());
}

export const statusPapel = () => status;
export function assinarStatusPapel(avisar: () => void) {
  ouvintes.add(avisar);
  return () => {
    ouvintes.delete(avisar);
  };
}

function escrever(angulo: number) {
  document.documentElement.style.setProperty(VARIAVEL, `${angulo.toFixed(2)}deg`);
}

function laco(agora: number) {
  quadro = 0;
  estado = passoPendulo(estado, alvo, (agora - ultimo) / 1000);
  ultimo = agora;
  if (emRepouso(estado, alvo)) {
    estado = { angulo: alvo, velocidade: 0 };
    escrever(alvo);
    return;
  }
  escrever(estado.angulo);
  quadro = requestAnimationFrame(laco);
}

function acordar() {
  if (quadro) return;
  ultimo = performance.now();
  quadro = requestAnimationFrame(laco);
}

function rotacaoDaTela(): number {
  return window.screen?.orientation?.angle ?? 0;
}

function aoOrientar(evento: DeviceOrientationEvent) {
  if (evento.gamma === null) return; // navegador de mesa dispara um evento vazio
  if (status !== 'ativo') {
    document.documentElement.setAttribute(ATRIBUTO, '');
    mudarStatus('ativo');
  }
  alvo = anguloAlvo(evento.gamma, evento.beta, rotacaoDaTela());
  acordar();
}

function escutar() {
  if (escutando) return;
  escutando = true;
  window.addEventListener('deviceorientation', aoOrientar);
}

function parar() {
  window.clearTimeout(esperaPermissao);
  if (escutando) window.removeEventListener('deviceorientation', aoOrientar);
  escutando = false;
  if (quadro) cancelAnimationFrame(quadro);
  quadro = 0;
  estado = { angulo: 0, velocidade: 0 };
  alvo = 0;
  document.documentElement.removeAttribute(ATRIBUTO);
  document.documentElement.style.removeProperty(VARIAVEL);
  mudarStatus('inativo');
}

function iniciar() {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
    mudarStatus('indisponivel');
    return;
  }
  if (movimentoReduzido?.matches) {
    mudarStatus('indisponivel');
    return;
  }
  escutar();
  // iOS: o navegador só entrega eventos depois da permissão. Se nada chegar logo, oferece o botão.
  if (typeof (DeviceOrientationEvent as OrientacaoComPermissao).requestPermission === 'function') {
    esperaPermissao = window.setTimeout(() => {
      if (status === 'inativo') mudarStatus('precisa-permissao');
    }, ESPERA_SENSOR_MS);
  }
}

function aoMudarMovimento() {
  if (usos === 0) return;
  parar();
  iniciar();
}

/** Liga o sensor enquanto o papel estiver montado; devolve a função que solta. */
export function usarPapelPendulo(): () => void {
  usos += 1;
  if (usos === 1) {
    movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
    movimentoReduzido.addEventListener('change', aoMudarMovimento);
    iniciar();
  }
  return () => {
    usos -= 1;
    if (usos > 0) return;
    movimentoReduzido?.removeEventListener('change', aoMudarMovimento);
    parar();
  };
}

/** iOS: chamar só dentro de um toque do membro. */
export async function pedirPermissaoPapel(): Promise<void> {
  const pedir = (DeviceOrientationEvent as OrientacaoComPermissao).requestPermission;
  if (!pedir) return;
  try {
    const resposta = await pedir.call(DeviceOrientationEvent);
    if (resposta === 'granted') {
      mudarStatus('inativo');
      escutar();
    } else {
      mudarStatus('indisponivel');
    }
  } catch {
    mudarStatus('indisponivel');
  }
}
