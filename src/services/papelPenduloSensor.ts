/**
 * Sensor de inclinação do celular que balança os papéis presos por pino (`PapelPendulo`).
 * Um só ouvinte e um só laço de animação para a página inteira: o ângulo vai para a variável CSS
 * `--papel-giro` no <html>, e cada papel só aplica `rotate`. O sensor liga enquanto houver ao menos um
 * papel montado e nunca roda com "reduzir movimento" ligado. Sem sensor (desktop), nada acontece.
 * Onde o navegador exige permissão (iOS), ela é pedida em silêncio no primeiro toque do membro na página,
 * sem botão: só um gesto pode pedi-la, e o aparelho mostra o próprio aviso uma vez.
 */
import { anguloAlvo, anguloAlvoPorAceleracao, emRepouso, passoPendulo, type EstadoPendulo } from '../utils/papelPendulo';

type StatusPapel = 'inativo' | 'ativo' | 'indisponivel';

type OrientacaoComPermissao = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

const ATRIBUTO = 'data-papel-pendulo';
const VARIAVEL = '--papel-giro';

let usos = 0;
let status: StatusPapel = 'inativo';
let estado: EstadoPendulo = { angulo: 0, velocidade: 0 };
let alvo = 0;
let quadro = 0;
let ultimo = 0;
let escutando = false;
let movimentoReduzido: MediaQueryList | null = null;
let pedindoNoToque = false;
/** Última vez que `deviceorientation` trouxe leitura; o acelerômetro só entra quando ele cala. */
let ultimaOrientacao = -Infinity;
const SILENCIO_ORIENTACAO_MS = 800;

function mudarStatus(novo: StatusPapel) {
  status = novo;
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

function ativar() {
  if (status === 'ativo') return;
  document.documentElement.setAttribute(ATRIBUTO, '');
  mudarStatus('ativo');
}

function aoOrientar(evento: DeviceOrientationEvent) {
  if (evento.gamma === null) return; // navegador de mesa dispara um evento vazio
  ultimaOrientacao = performance.now();
  ativar();
  alvo = anguloAlvo(evento.gamma, evento.beta, rotacaoDaTela());
  acordar();
}

/** Aparelhos sem giroscópio não entregam `deviceorientation`, mas têm acelerômetro. */
function aoMover(evento: DeviceMotionEvent) {
  const a = evento.accelerationIncludingGravity;
  if (!a || a.x === null || a.y === null || a.z === null) return;
  if (performance.now() - ultimaOrientacao < SILENCIO_ORIENTACAO_MS) return;
  ativar();
  alvo = anguloAlvoPorAceleracao(a.x, a.y, a.z, rotacaoDaTela());
  acordar();
}

function escutar() {
  if (escutando) return;
  escutando = true;
  window.addEventListener('deviceorientation', aoOrientar);
  window.addEventListener('devicemotion', aoMover);
}

function parar() {
  soltarToque();
  if (escutando) {
    window.removeEventListener('deviceorientation', aoOrientar);
    window.removeEventListener('devicemotion', aoMover);
  }
  ultimaOrientacao = -Infinity;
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
  // iOS: o navegador só entrega eventos depois da permissão, que só um gesto pode pedir.
  if (typeof (DeviceOrientationEvent as OrientacaoComPermissao).requestPermission === 'function') {
    pedindoNoToque = true;
    GESTOS.forEach((gesto) => window.addEventListener(gesto, aoTocar, { capture: true, passive: true }));
  }
}

const GESTOS = ['touchend', 'click'] as const;

function soltarToque() {
  if (!pedindoNoToque) return;
  pedindoNoToque = false;
  GESTOS.forEach((gesto) => window.removeEventListener(gesto, aoTocar, { capture: true }));
}

function aoTocar() {
  soltarToque();
  if (status !== 'ativo') void pedirPermissaoPapel();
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

async function pedirPermissaoPapel(): Promise<void> {
  const pedir = (DeviceOrientationEvent as OrientacaoComPermissao).requestPermission;
  if (!pedir) return;
  try {
    // O ouvinte já está ligado (escutar): concedida, os eventos começam a chegar.
    if ((await pedir.call(DeviceOrientationEvent)) !== 'granted') mudarStatus('indisponivel');
  } catch {
    mudarStatus('indisponivel');
  }
}
