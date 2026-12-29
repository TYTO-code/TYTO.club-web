import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import { FileJson, KeyRound, Fingerprint, Hash, Binary, Clock, Wand2, Database, Palette, Dot, Castle, Smartphone } from 'lucide-react';
import JsonFormatterTool from '../dev-tools/JsonFormatterTool';
import JwtDecoderTool from '../dev-tools/JwtDecoderTool';
import UuidGeneratorTool from '../dev-tools/UuidGeneratorTool';
import HashGeneratorTool from '../dev-tools/HashGeneratorTool';
import Base64Tool from '../dev-tools/Base64Tool';
import TimestampConverterTool from '../dev-tools/TimestampConverterTool';
import FakeDataGeneratorTool from '../dev-tools/FakeDataGeneratorTool';
import SqlValidatorTool from '../dev-tools/SqlValidatorTool';
import ThemeSwitcherTool from '../dev-tools/ThemeSwitcherTool';
import HalftoneLabLauncherTool from '../dev-tools/HalftoneLabLauncherTool';
import MedievalLabLauncherTool from '../dev-tools/MedievalLabLauncherTool';
import DeviceTransferTool from '../dev-tools/DeviceTransferTool';

/** Componente e ícone de cada ferramenta de desenvolvedor (id sem o prefixo "dev-"). */
export const DEV_TOOL_COMPONENTS: Record<string, { icon: LucideIcon; Component: ComponentType }> = {
  json: { icon: FileJson, Component: JsonFormatterTool },
  jwt: { icon: KeyRound, Component: JwtDecoderTool },
  uuid: { icon: Fingerprint, Component: UuidGeneratorTool },
  hash: { icon: Hash, Component: HashGeneratorTool },
  base64: { icon: Binary, Component: Base64Tool },
  timestamp: { icon: Clock, Component: TimestampConverterTool },
  fakedata: { icon: Wand2, Component: FakeDataGeneratorTool },
  sql: { icon: Database, Component: SqlValidatorTool },
  theme: { icon: Palette, Component: ThemeSwitcherTool },
  'halftone-lab': { icon: Dot, Component: HalftoneLabLauncherTool },
  'medieval-lab': { icon: Castle, Component: MedievalLabLauncherTool },
  'device-transfer': { icon: Smartphone, Component: DeviceTransferTool },
};
