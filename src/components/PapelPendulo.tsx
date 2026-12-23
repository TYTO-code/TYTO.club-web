import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { usarPapelPendulo } from '../services/papelPenduloSensor';
import { emRepouso, impulsoDoPonteiro, passoPendulo, somarImpulso, type EstadoPendulo } from '../utils/papelPendulo';
import './PapelPendulo.css';

/**
 * Um só observador para todos os papéis: só o que está na tela (com folga) recebe `data-visivel`, e só esse
 * gira e ganha camada própria. Dezenas de papéis girando fora da tela travavam a página de missões.
 */
let observador: IntersectionObserver | null = null;
function observar(elemento: HTMLElement): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    elemento.setAttribute('data-visivel', '');
    return () => undefined;
  }
  observador ??= new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (entrada.isIntersecting) entrada.target.setAttribute('data-visivel', '');
        else entrada.target.removeAttribute('data-visivel');
      }
    },
    { rootMargin: '120px 0px' },
  );
  const o = observador;
  o.observe(elemento);
  return () => o.unobserve(elemento);
}

interface PapelPenduloProps {
  children: ReactNode;
  /** Classes do invólucro (ex.: a inclinação fixa de cada papel do mural). */
  className?: string;
  /** Mostra o pino vermelho (o balanço é em torno dele). Padrão: sim. */
  pino?: boolean;
  /** Falso deixa o papel parado (sem sensor, mouse nem camada própria), ex.: missão já concluída. Padrão: sim. */
  animado?: boolean;
}

/**
 * Papel preso por um pino que se inclina quando o celular rola para o lado, como se a gravidade o puxasse.
 * Só aparece no Tema Medieval e só com sensor de movimento; sem ele (ou com "reduzir movimento") o papel
 * fica parado. O sensor e a física são únicos para a página (`papelPenduloSensor`). No desktop, o mouse
 * passando sobre o papel também o balança (`--papel-balanco`, um pêndulo por papel, que para ao assentar).
 */
export default function PapelPendulo({ children, className = '', pino = true, animado = true }: PapelPenduloProps) {
  const raiz = useRef<HTMLDivElement>(null);
  const balanco = useRef<{ estado: EstadoPendulo; quadro: number; ultimo: number; x: number | null }>({
    estado: { angulo: 0, velocidade: 0 },
    quadro: 0,
    ultimo: 0,
    x: null,
  });

  useEffect(() => (animado ? usarPapelPendulo() : undefined), [animado]);
  useEffect(() => (animado && raiz.current ? observar(raiz.current) : undefined), [animado]);
  useEffect(() => {
    const dados = balanco.current;
    return () => cancelAnimationFrame(dados.quadro);
  }, []);

  function laco(agora: number) {
    const dados = balanco.current;
    const elemento = raiz.current;
    if (!elemento) return;
    dados.estado = passoPendulo(dados.estado, 0, (agora - dados.ultimo) / 1000);
    dados.ultimo = agora;
    if (emRepouso(dados.estado, 0)) {
      dados.estado = { angulo: 0, velocidade: 0 };
      dados.quadro = 0;
      elemento.style.removeProperty('--papel-balanco');
      elemento.removeAttribute('data-balancando');
      return;
    }
    elemento.style.setProperty('--papel-balanco', `${dados.estado.angulo.toFixed(2)}deg`);
    dados.quadro = requestAnimationFrame(laco);
  }

  function aoPassarMouse(evento: PointerEvent<HTMLDivElement>) {
    if (!animado || evento.pointerType !== 'mouse') return;
    const dados = balanco.current;
    const anterior = dados.x;
    dados.x = evento.clientX;
    const elemento = raiz.current;
    if (anterior === null || !elemento || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const caixa = elemento.getBoundingClientRect();
    const alturaRelativa = caixa.height > 0 ? (evento.clientY - caixa.top) / caixa.height : 0.5;
    dados.estado = somarImpulso(dados.estado, impulsoDoPonteiro(evento.clientX - anterior, alturaRelativa));
    if (!dados.quadro) {
      elemento.setAttribute('data-balancando', '');
      dados.ultimo = performance.now();
      dados.quadro = requestAnimationFrame(laco);
    }
  }

  return (
    <div
      ref={raiz}
      onPointerMove={aoPassarMouse}
      onPointerLeave={() => {
        balanco.current.x = null;
      }}
      className={`papel-pendulo ${pino ? 'papel-pendulo--pino' : ''} ${className}`.trim()}
    >
      {pino && <span className="papel-pendulo__pino" aria-hidden="true" />}
      {children}
    </div>
  );
}
