import type {
  AnimId,
  ColorSwatch,
  DollStyle,
  PlaceId,
  PlaceMeta,
  SavedEntries,
  StoryScene,
} from '../types';

export const DEFAULT_DIARY_TEXT =
  'Today I went to college, met my friends, attended classes, had lunch with them and came home feeling happy.';

export const PLACES: Record<PlaceId, PlaceMeta> = {
  bedroom: {
    id: 'bedroom',
    label: 'My bedroom',
    sky: 0xffd9e6,
    floor: 0xc99b7a,
    fogColor: 0xffe4ee,
    fogNear: 12,
    fogFar: 28,
    isOutdoor: false,
    accentHex: '#ff8fb8',
  },
  college: {
    id: 'college',
    label: 'College',
    sky: 0xd8e8fb,
    floor: 0xc8bdb0,
    fogColor: 0xdcebfa,
    fogNear: 12,
    fogFar: 28,
    isOutdoor: false,
    accentHex: '#3f7d68',
  },
  cafe: {
    id: 'cafe',
    label: 'Café',
    sky: 0xfae4c8,
    floor: 0xa4745d,
    fogColor: 0xf7e1c4,
    fogNear: 12,
    fogFar: 28,
    isOutdoor: false,
    accentHex: '#d97a5e',
  },
  park: {
    id: 'park',
    label: 'Park',
    sky: 0xbde4ff,
    floor: 0x86c873,
    fogColor: 0xd4eeff,
    fogNear: 10,
    fogFar: 28,
    isOutdoor: true,
    accentHex: '#5ca95e',
  },
  office: {
    id: 'office',
    label: 'Office',
    sky: 0xe3e8f2,
    floor: 0x9aa2b8,
    fogColor: 0xe3e8f2,
    fogNear: 12,
    fogFar: 28,
    isOutdoor: false,
    accentHex: '#5f87c7',
  },
  beach: {
    id: 'beach',
    label: 'Beach',
    sky: 0x9ce0ff,
    floor: 0xf2d99d,
    fogColor: 0xc4ecff,
    fogNear: 11,
    fogFar: 30,
    isOutdoor: true,
    accentHex: '#39b2d8',
  },
  night: {
    id: 'night',
    label: 'Bedtime',
    sky: 0x222048,
    floor: 0x5c476c,
    fogColor: 0x222048,
    fogNear: 11,
    fogFar: 26,
    isOutdoor: false,
    accentHex: '#9c8be2',
  },
};

export const PLACE_LIST: PlaceMeta[] = [
  PLACES.bedroom,
  PLACES.college,
  PLACES.cafe,
  PLACES.park,
  PLACES.office,
  PLACES.beach,
  PLACES.night,
];

export const DRESS_SWATCHES: ColorSwatch[] = [
  { name: 'Rose Pink', hex: '#ff7fab', num: 0xff7fab },
  { name: 'Lavender', hex: '#8f7bea', num: 0x8f7bea },
  { name: 'Mint', hex: '#4fc3a1', num: 0x4fc3a1 },
  { name: 'Honey', hex: '#ffb347', num: 0xffb347 },
];

export const HAIR_SWATCHES: ColorSwatch[] = [
  { name: 'Plum', hex: '#5a2f45', num: 0x5a2f45 },
  { name: 'Espresso', hex: '#20182a', num: 0x20182a },
  { name: 'Auburn', hex: '#b5652f', num: 0xb5652f },
  { name: 'Blonde', hex: '#e8c36a', num: 0xe8c36a },
];

export const QUICK_MOVES: { id: AnimId; label: string }[] = [
  { id: 'walk', label: 'Walk' },
  { id: 'sit', label: 'Sit' },
  { id: 'wave', label: 'Wave' },
  { id: 'dance', label: 'Dance' },
  { id: 'happy', label: 'Happy' },
  { id: 'cry', label: 'Cry' },
  { id: 'think', label: 'Think' },
  { id: 'sleep', label: 'Sleep' },
];

export const TAP_REACTIONS: { anim: AnimId; line: string }[] = [
  { anim: 'happy', line: 'Hehe, that tickles!' },
  { anim: 'dance', line: 'Watch me dance!' },
  { anim: 'wave', line: 'Hello you!' },
  { anim: 'cry', line: 'Ouch! Be gentle.' },
  { anim: 'think', line: 'Hmm, what shall we do?' },
];

const RULES: [RegExp, PlaceId, AnimId, string][] = [
  [/woke|wake|morning/, 'bedroom', 'wave', 'Good morning! A brand new day.'],
  [
    /college|class|lecture|school|study|exam/,
    'college',
    'think',
    'Time for class. Let me pay attention.',
  ],
  [/office|work|meeting/, 'office', 'think', 'Lots to get done at work.'],
  [
    /lunch|dinner|coffee|caf|restaurant|ate|food/,
    'cafe',
    'sit',
    'Yum! This food is so good.',
  ],
  [
    /friend|met |park|walk|garden/,
    'park',
    'wave',
    'Hi everyone! So good to see you.',
  ],
  [/beach|sea/, 'beach', 'dance', 'I love the sound of the waves!'],
  [/danc|party|birthday/, 'bedroom', 'dance', 'Let’s dance!'],
  [/home/, 'bedroom', 'walk', 'Home at last.'],
  [/sleep|slept|bed time|night/, 'night', 'sleep', 'Good night. Sweet dreams.'],
];

export function parseStory(text: string): StoryScene[] {
  const out: StoryScene[] = [];
  let company = false;

  text
    .toLowerCase()
    .split(/[,.!?;]|\band\b|\bthen\b/)
    .filter((s) => s.trim())
    .forEach((segment) => {
      const rule = RULES.find(([pattern]) => pattern.test(segment));
      const mood: [AnimId, string] | null = /sad|cry|upset|bad/.test(segment)
        ? ['cry', 'I felt really sad.']
        : /happy|great|fun|excited|good/.test(segment)
          ? ['happy', 'I’m feeling so happy!']
          : /tired/.test(segment)
            ? ['sit', 'I’m so tired.']
            : null;

      company =
        /friend|them|mum|mom|dad|sister|brother|teacher|colleague/.test(
          segment,
        ) ||
        Boolean(company && rule && rule[1] === 'cafe');

      if (rule) {
        out.push({
          place: rule[1],
          anim: rule[2],
          line: rule[3],
          friends: company,
        });
      }
      if (mood) {
        const lastPlace = out.length > 0 ? out[out.length - 1].place : 'bedroom';
        out.push({
          place: rule ? rule[1] : lastPlace,
          anim: mood[0],
          line: mood[1],
          friends: false,
        });
      }
    });

  const fill: [PlaceId, AnimId, string][] = [
    ['bedroom', 'wave', 'Let me tell you about my day.'],
    ['park', 'think', 'I keep thinking about it.'],
    ['night', 'sleep', 'Good night.'],
  ];
  for (const [place, anim, line] of fill) {
    if (out.length < 3) {
      out.push({ place, anim, line, friends: false });
    }
  }
  return out;
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;
}

export function formatNiceDate(dateKey: string): string {
  return new Date(`${dateKey}T12:00:00`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
  });
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

export function isEndOfMonthTomorrow(now: Date): boolean {
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  return tomorrow.getDate() === 1;
}

export function loadSavedEntries(): SavedEntries {
  const saved: SavedEntries = {};
  try {
    const raw = JSON.parse(localStorage.getItem('ps2') || '{}');
    if (raw && typeof raw === 'object') {
      Object.assign(saved, raw);
    }
    const oldRaw = JSON.parse(localStorage.getItem('ps') || '[]');
    if (Array.isArray(oldRaw)) {
      for (let n = 0; n < 62; n++) {
        const d = new Date();
        d.setDate(d.getDate() - n);
        const match = oldRaw.find(
          (entry: { date?: string; text?: string }) =>
            entry && entry.date === d.toLocaleDateString() && entry.text,
        );
        const k = toDateKey(d);
        if (match && !saved[k]) {
          saved[k] = String(match.text);
        }
      }
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }
  return saved;
}

export function persistSavedEntries(entries: SavedEntries): void {
  try {
    localStorage.setItem('ps2', JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDollStyle(): DollStyle {
  try {
    const raw = JSON.parse(localStorage.getItem('ps_style') || '{}');
    return {
      dressIndex:
        typeof raw?.dressIndex === 'number'
          ? raw.dressIndex % DRESS_SWATCHES.length
          : 0,
      hairIndex:
        typeof raw?.hairIndex === 'number'
          ? raw.hairIndex % HAIR_SWATCHES.length
          : 0,
    };
  } catch {
    return { dressIndex: 0, hairIndex: 0 };
  }
}

export function persistDollStyle(style: DollStyle): void {
  try {
    localStorage.setItem('ps_style', JSON.stringify(style));
  } catch {
    // Ignore storage errors
  }
}
