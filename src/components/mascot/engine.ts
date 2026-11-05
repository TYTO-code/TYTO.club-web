/*
 * Motor 3D do mascote. Só é importado sob demanda (`import('./engine')`), então o three.js fica
 * num pedaço separado do bundle e só baixa quando um mascote aparece na tela.
 *
 * Montagem: os arquivos do kit compartilham o mesmo esqueleto ("Rig"). Clona-se a cena do arquivo
 * do tronco (que dá o esqueleto), tiram-se todas as malhas dela, e cada peça escolhida é copiada do
 * seu arquivo: peça com pele é religada aos ossos do clone pelo nome; item (arma, escudo, chapéu,
 * capa) é preso ao osso de mesmo nome. As animações vêm de um arquivo só e servem para todos.
 */
import {
  AmbientLight,
  AnimationClip,
  AnimationMixer,
  Bone,
  Box3,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  LoopOnce,
  LoopRepeat,
  Mesh,
  Object3D,
  PerspectiveCamera,
  Scene,
  Skeleton,
  SkinnedMesh,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type AnimationAction,
} from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mascotFileUrl, mascotKey, mascotParts, mascotPoseClip, type MascotConfig, type MascotFile } from '../../utils/mascot';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const files = new Map<string, Promise<GLTF>>();

function loadFile(file: MascotFile | 'animations'): Promise<GLTF> {
  let pending = files.get(file);
  if (!pending) {
    pending = loader.loadAsync(mascotFileUrl(file));
    pending.catch(() => files.delete(file));
    files.set(file, pending);
  }
  return pending;
}

function findNode(root: Object3D, name: string): Object3D | undefined {
  let found: Object3D | undefined;
  root.traverse((node) => {
    if (!found && node.name === name) found = node;
  });
  return found;
}

export interface MascotInstance {
  root: Group;
  mixer: AnimationMixer;
  /** Toca uma animação; `once` volta para a pose quando termina. */
  play(clipName: string, options?: { once?: boolean }): void;
  /** Volta para a animação da pose. */
  rest(): void;
  dispose(): void;
}

/** Monta o mascote de uma configuração (baixa só os arquivos que faltam). */
export async function buildMascot(config: MascotConfig): Promise<MascotInstance> {
  const parts = mascotParts(config);
  const [animations, ...sources] = await Promise.all([loadFile('animations'), ...parts.map((part) => loadFile(part.file))]);
  const base = sources[0];

  const model = cloneSkinned(base.scene);
  const remove: Object3D[] = [];
  model.traverse((node) => {
    if ((node as Mesh).isMesh) remove.push(node);
  });
  remove.forEach((node) => node.removeFromParent());

  const bones = new Map<string, Bone>();
  model.traverse((node) => {
    if ((node as Bone).isBone) bones.set(node.name, node as Bone);
  });

  parts.forEach((part, index) => {
    const source = sources[index].scene;
    for (const nodeName of part.nodes) {
      const original = findNode(source, nodeName);
      if (!original) continue;
      if ((original as SkinnedMesh).isSkinnedMesh) {
        const skinned = original as SkinnedMesh;
        const copy = skinned.clone() as SkinnedMesh;
        const skeleton = new Skeleton(
          skinned.skeleton.bones.map((bone) => bones.get(bone.name) ?? bone),
          skinned.skeleton.boneInverses,
        );
        const parent = original.parent ? findNode(model, original.parent.name) : undefined;
        (parent ?? model).add(copy);
        copy.bind(skeleton, skinned.bindMatrix);
        copy.frustumCulled = false;
      } else {
        const bone = original.parent ? bones.get(original.parent.name) : undefined;
        const copy = original.clone();
        (bone ?? model).add(copy);
      }
    }
  });

  const root = new Group();
  root.add(model);
  const mixer = new AnimationMixer(model);
  const clips = new Map<string, AnimationClip>(animations.animations.map((clip) => [clip.name, clip]));
  let current: AnimationAction | null = null;
  const poseClip = mascotPoseClip(config);

  const play = (clipName: string, options: { once?: boolean } = {}) => {
    const clip = clips.get(clipName);
    if (!clip) return;
    const next = mixer.clipAction(clip);
    next.reset();
    next.setLoop(options.once ? LoopOnce : LoopRepeat, options.once ? 1 : Infinity);
    next.clampWhenFinished = Boolean(options.once);
    if (current && current !== next) next.crossFadeFrom(current, 0.25, false);
    next.play();
    current = next;
  };
  const rest = () => play(poseClip);
  mixer.addEventListener('finished', rest);
  rest();

  return {
    root,
    mixer,
    play,
    rest,
    dispose() {
      mixer.removeEventListener('finished', rest);
      mixer.stopAllAction();
      root.removeFromParent();
    },
  };
}

/** Luzes do palco, iguais no visualizador e nas miniaturas. */
export function addStageLights(scene: Scene): void {
  scene.add(new HemisphereLight(0xc4b5fd, 0x0f172a, 1.6));
  scene.add(new AmbientLight(0xffffff, 0.6));
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(2, 4, 3);
  scene.add(key);
  const rim = new DirectionalLight(0x22d3ee, 1.4);
  rim.position.set(-3, 2, -2);
  scene.add(rim);
}

/** Enquadra o mascote: corpo inteiro ou só o busto (miniaturas de lista). */
export function frame(camera: PerspectiveCamera, object: Object3D, mode: 'full' | 'bust'): Vector3 {
  const box = new Box3().setFromObject(object);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const height = mode === 'full' ? size.y * 1.3 : size.y * 0.5;
  const target = mode === 'full' ? center : new Vector3(center.x, box.max.y - size.y * 0.3, center.z);
  const distance = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(target.x, target.y + (mode === 'bust' ? size.y * 0.02 : 0), target.z + distance);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  return target;
}

// ---- miniaturas: um renderer só para todas, nada de um contexto WebGL por item de lista ----

const THUMB_SIZE = 192;
let thumbRenderer: WebGLRenderer | null = null;
const thumbs = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

function getThumbRenderer(): WebGLRenderer {
  if (!thumbRenderer) {
    thumbRenderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    thumbRenderer.setPixelRatio(1);
    thumbRenderer.setSize(THUMB_SIZE, THUMB_SIZE, false);
    thumbRenderer.outputColorSpace = SRGBColorSpace;
  }
  return thumbRenderer;
}

async function drawThumbnail(config: MascotConfig): Promise<string> {
  const mascot = await buildMascot(config);
  const scene = new Scene();
  scene.background = new Color(0x1e1035);
  addStageLights(scene);
  scene.add(mascot.root);
  mascot.mixer.update(0.4);
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  mascot.root.updateMatrixWorld(true);
  frame(camera, mascot.root, 'bust');
  const renderer = getThumbRenderer();
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/webp', 0.9);
  mascot.dispose();
  return url;
}

/** Retrato do mascote (busto) como imagem, com cache por configuração. Uma por vez, em fila. */
export function renderMascotThumbnail(config: MascotConfig): Promise<string> {
  const key = mascotKey(config);
  let pending = thumbs.get(key);
  if (!pending) {
    pending = queue.then(() => drawThumbnail(config));
    queue = pending.catch(() => undefined);
    pending.catch(() => thumbs.delete(key));
    thumbs.set(key, pending);
  }
  return pending;
}
