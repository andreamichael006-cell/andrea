export type PlaceId =
  | 'bedroom'
  | 'college'
  | 'cafe'
  | 'park'
  | 'office'
  | 'beach'
  | 'night';

export type AnimId =
  | 'idle'
  | 'walk'
  | 'sit'
  | 'wave'
  | 'dance'
  | 'happy'
  | 'cry'
  | 'think'
  | 'sleep';

export type DockTab = 'write' | 'moves' | 'style' | 'calendar';

export type CameraPreset = 'stage' | 'closeup' | 'left' | 'right';

export interface StoryScene {
  place: PlaceId;
  anim: AnimId;
  line: string;
  friends: boolean;
  date?: string;
}

export interface PlaceMeta {
  id: PlaceId;
  label: string;
  sky: number;
  floor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  isOutdoor: boolean;
  accentHex: string;
}

export interface ColorSwatch {
  name: string;
  hex: string;
  num: number;
}

export type SavedEntries = Record<string, string>;

export interface DollStyle {
  dressIndex: number;
  hairIndex: number;
}
