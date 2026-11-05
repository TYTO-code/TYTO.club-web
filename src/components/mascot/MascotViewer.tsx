import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { mascotKey, type MascotConfig } from '../../utils/mascot';

export interface MascotViewerHandle {
  /** Toca uma animação do mascote (ex.: `Walking_A`); `once` volta à pose ao terminar. */
  play(clipName: string, options?: { once?: boolean }): void;
  rest(): void;
}

interface MascotViewerProps {
  config: MascotConfig;
  className?: string;
  /** Gira sozinho devagar quando ninguém está arrastando. */
  autoRotate?: boolean;
}

/**
 * Mascote 3D interativo: arrastar gira, a roda/pinça aproxima. O motor (three.js) só é baixado
 * quando este componente aparece. Um contexto WebGL por visualizador: use só em telas de um
 * mascote (editor, detalhe do membro); listas usam a miniatura (`MemberAvatar`).
 */
const MascotViewer = forwardRef<MascotViewerHandle, MascotViewerProps>(function MascotViewer(
  { config, className = '', autoRotate = true },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<MascotViewerHandle | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const key = mascotKey(config);

  useImperativeHandle(ref, () => ({
    play: (clip, options) => actionsRef.current?.play(clip, options),
    rest: () => actionsRef.current?.rest(),
  }));

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      try {
        const [three, controlsModule, engine] = await Promise.all([
          import('three'),
          import('three/examples/jsm/controls/OrbitControls.js'),
          import('./engine'),
        ]);
        const mascot = await engine.buildMascot(config);
        if (disposed) {
          mascot.dispose();
          return;
        }

        const renderer = new three.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.outputColorSpace = three.SRGBColorSpace;
        host.appendChild(renderer.domElement);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.touchAction = 'none';

        const scene = new three.Scene();
        engine.addStageLights(scene);
        const floor = new three.Mesh(
          new three.CircleGeometry(0.9, 48),
          new three.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.18 }),
        );
        floor.rotation.x = -Math.PI / 2;
        scene.add(floor, mascot.root);

        const camera = new three.PerspectiveCamera(32, 1, 0.1, 50);
        mascot.root.updateMatrixWorld(true);
        const target = engine.frame(camera, mascot.root, 'full');
        const controls = new controlsModule.OrbitControls(camera, renderer.domElement);
        controls.target.copy(target);
        controls.enablePan = false;
        controls.minDistance = camera.position.distanceTo(target) * 0.4;
        controls.maxDistance = camera.position.distanceTo(target) * 1.6;
        controls.minPolarAngle = Math.PI * 0.2;
        controls.maxPolarAngle = Math.PI * 0.55;
        controls.autoRotate = autoRotate;
        controls.autoRotateSpeed = 1.2;
        controls.enableDamping = true;
        controls.update();

        const resize = () => {
          const { clientWidth, clientHeight } = host;
          if (!clientWidth || !clientHeight) return;
          renderer.setSize(clientWidth, clientHeight, false);
          camera.aspect = clientWidth / clientHeight;
          camera.updateProjectionMatrix();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(host);
        resize();

        const clock = new three.Clock();
        renderer.setAnimationLoop(() => {
          mascot.mixer.update(clock.getDelta());
          controls.update();
          renderer.render(scene, camera);
        });

        actionsRef.current = { play: mascot.play, rest: mascot.rest };
        setStatus('ready');

        cleanup = () => {
          actionsRef.current = null;
          renderer.setAnimationLoop(null);
          observer.disconnect();
          controls.dispose();
          mascot.dispose();
          floor.geometry.dispose();
          (floor.material as { dispose(): void }).dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch {
        if (!disposed) setStatus('error');
      }
    })();

    return () => {
      disposed = true;
      cleanup();
    };
    // `key` resume a configuração inteira.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, autoRotate]);

  return (
    <div ref={hostRef} className={`relative ${className}`} aria-label="Mascote 3D (arraste para girar)" role="img">
      {status !== 'ready' && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400 gap-2 pointer-events-none">
          {status === 'loading' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando mascote…
            </>
          ) : (
            'Não foi possível mostrar o mascote 3D neste navegador.'
          )}
        </div>
      )}
    </div>
  );
});

export default MascotViewer;
