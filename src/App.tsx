import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import { DiaryStage, type DiaryStageHandle } from './components/DiaryStage';
import {
  cancelSpeech,
  pauseSpeech,
  resumeSpeech,
  speakText,
} from './story/speech';
import {
  DEFAULT_DIARY_TEXT,
  DRESS_SWATCHES,
  HAIR_SWATCHES,
  PLACES,
  TAP_REACTIONS,
  formatNiceDate,
  isEndOfMonthTomorrow,
  loadDollStyle,
  loadSavedEntries,
  parseStory,
  persistDollStyle,
  persistSavedEntries,
  toDateKey,
} from './story/storyData';
import type {
  AnimId,
  CameraPreset,
  DockTab,
  DollStyle,
  PlaceId,
  SavedEntries,
  StoryScene,
} from './types';

const SCENE_DURATION_SEC = 5;

function getInitialDark(): boolean {
  try {
    const stored = localStorage.getItem('ps_theme');
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

export default function App() {
  const now0 = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(now0), [now0]);

  const [isDark, setIsDark] = useState<boolean>(getInitialDark);
  const [savedEntries, setSavedEntries] = useState<SavedEntries>(() =>
    loadSavedEntries(),
  );
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [viewMonth, setViewMonth] = useState<Date>(
    () => new Date(now0.getFullYear(), now0.getMonth(), 1),
  );
  const [diaryText, setDiaryText] = useState<string>(() => {
    const loaded = loadSavedEntries();
    return loaded[todayKey] ?? DEFAULT_DIARY_TEXT;
  });

  const [dollStyle, setDollStyle] = useState<DollStyle>(() => loadDollStyle());
  const [dockExpanded, setDockExpanded] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<DockTab>('write');

  const [story, setStory] = useState<StoryScene[]>([]);
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(-1);
  const [activePlace, setActivePlace] = useState<PlaceId>('bedroom');
  const [activeMove, setActiveMove] = useState<AnimId>('wave');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('stage');
  const [curtainsClosed, setCurtainsClosed] = useState<boolean>(false);
  const [paused, setPaused] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [speechLine, setSpeechLine] = useState<string>(() =>
    isEndOfMonthTomorrow(now0)
      ? 'It’s the end of the month! Open Calendar to play this month’s recap.'
      : 'Hi! Tell me about your day.',
  );

  const stageRef = useRef<DiaryStageHandle>(null);

  // Refs synced for the 60fps animation loop tick callback
  const storyRef = useRef<StoryScene[]>([]);
  const sceneIdxRef = useRef<number>(-1);
  const timeLeftRef = useRef<number>(0);
  const mutedRef = useRef<boolean>(false);
  const pausedRef = useRef<boolean>(false);
  storyRef.current = story;
  sceneIdxRef.current = activeSceneIndex;
  mutedRef.current = muted;
  pausedRef.current = paused;

  // Apply .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('ps_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  // Keyboard shortcut 'H' to toggle dock (skip when typing inside textarea/input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockExpanded((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const announce = useCallback((line: string) => {
    setSpeechLine(line);
    speakText(line, mutedRef.current);
  }, []);

  const playSceneAt = useCallback(
    (scenes: StoryScene[], index: number) => {
      const sc = scenes[index];
      if (!sc) return;
      sceneIdxRef.current = index;
      timeLeftRef.current = SCENE_DURATION_SEC;
      setActiveSceneIndex(index);
      setActivePlace(sc.place);
      setActiveMove(sc.anim);
      stageRef.current?.showScene(sc.place, sc.anim, sc.friends);
      const prefix = sc.date ? `${sc.date}, ` : '';
      announce(`${prefix}${PLACES[sc.place].label}: ${sc.line}`);
    },
    [announce],
  );

  const startStory = useCallback(
    (scenes: StoryScene[]) => {
      if (scenes.length === 0) return;
      setStory(scenes);
      storyRef.current = scenes;
      setPaused(false);
      setCurtainsClosed(false);
      pausedRef.current = false;
      stageRef.current?.setPaused(false);
      playSceneAt(scenes, 0);
    },
    [playSceneAt],
  );

  const handleSceneTick = useCallback(
    (dt: number) => {
      if (sceneIdxRef.current < 0 || pausedRef.current) return;
      timeLeftRef.current -= dt;
      if (timeLeftRef.current <= 0) {
        const nextIdx = sceneIdxRef.current + 1;
        if (nextIdx < storyRef.current.length) {
          playSceneAt(storyRef.current, nextIdx);
        } else {
          sceneIdxRef.current = -1;
          setActiveSceneIndex(-1);
          setActiveMove('wave');
          stageRef.current?.setMove('wave');
          stageRef.current?.setTalking(false);
          announce('That was your day! Press Replay to watch again.');
        }
      }
    },
    [announce, playSceneAt],
  );

  const handleActOut = useCallback(() => {
    const trimmed = diaryText.trim();
    if (!trimmed) {
      setSpeechLine('Write a few words about your day first.');
      return;
    }
    const nextEntries = { ...savedEntries, [selectedDateKey]: trimmed };
    setSavedEntries(nextEntries);
    persistSavedEntries(nextEntries);

    const niceDate = formatNiceDate(selectedDateKey);
    const parsed = parseStory(trimmed).map((s) => ({ ...s, date: niceDate }));
    startStory(parsed);
  }, [diaryText, savedEntries, selectedDateKey, startStory]);

  const handleDeleteEntry = useCallback(() => {
    const next = { ...savedEntries };
    delete next[selectedDateKey];
    setSavedEntries(next);
    persistSavedEntries(next);
    setDiaryText('');
    setStory([]);
    storyRef.current = [];
    setActiveSceneIndex(-1);
    sceneIdxRef.current = -1;
    setActiveMove('think');
    stageRef.current?.setMove('think');
    announce(`Cleared the story for ${formatNiceDate(selectedDateKey)}.`);
  }, [announce, savedEntries, selectedDateKey]);

  const handleSelectDate = useCallback(
    (dateKey: string) => {
      setSelectedDateKey(dateKey);
      const entry = savedEntries[dateKey];
      setDiaryText(entry || '');
      if (entry) {
        const niceDate = formatNiceDate(dateKey);
        const parsed = parseStory(entry).map((s) => ({ ...s, date: niceDate }));
        startStory(parsed);
      } else {
        setStory([]);
        storyRef.current = [];
        setActiveSceneIndex(-1);
        sceneIdxRef.current = -1;
        setActiveMove('think');
        stageRef.current?.setMove('think');
        announce(
          `Nothing saved for ${formatNiceDate(dateKey)} yet. Type what happened.`,
        );
      }
    },
    [announce, savedEntries, startStory],
  );

  const handleJumpToday = useCallback(() => {
    setViewMonth(new Date(now0.getFullYear(), now0.getMonth(), 1));
    handleSelectDate(todayKey);
  }, [handleSelectDate, now0, todayKey]);

  const handleReplay = useCallback(() => {
    if (story.length > 0) {
      startStory(story);
    }
  }, [startStory, story]);

  const handleTogglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      stageRef.current?.setPaused(next);
      if (next) pauseSpeech();
      else resumeSpeech();
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      if (next) cancelSpeech();
      return next;
    });
  }, []);

  const handlePickMove = useCallback((move: AnimId) => {
    sceneIdxRef.current = -1;
    setActiveSceneIndex(-1);
    setPaused(false);
    pausedRef.current = false;
    stageRef.current?.setPaused(false);
    setActiveMove(move);
    stageRef.current?.setMove(move);
    const lines: Partial<Record<AnimId, string>> = {
      walk: 'Taking a little stroll!',
      sit: 'Taking a cozy seat.',
      wave: 'Hello there!',
      dance: 'Time to dance!',
      happy: 'Feeling super happy!',
      cry: 'Aww, feeling a little sad.',
      think: 'Hmm, let me think…',
      sleep: 'Shh, sweet dreams.',
    };
    if (lines[move]) {
      setSpeechLine(lines[move]!);
    }
  }, []);

  const handlePickPlace = useCallback((place: PlaceId) => {
    sceneIdxRef.current = -1;
    setActiveSceneIndex(-1);
    setActivePlace(place);
    setCurtainsClosed(false);
    stageRef.current?.setPlace(place);
    setSpeechLine(`Visiting ${PLACES[place].label}.`);
  }, []);

  const handlePickCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    stageRef.current?.setCameraPreset(preset);
  }, []);

  const handleToggleCurtains = useCallback(() => {
    setCurtainsClosed((prev) => {
      const next = !prev;
      stageRef.current?.setCurtainsClosed(next);
      return next;
    });
  }, []);

  const handleSelectDress = useCallback(
    (index: number) => {
      const next = { ...dollStyle, dressIndex: index };
      setDollStyle(next);
      persistDollStyle(next);
      stageRef.current?.setColors(
        DRESS_SWATCHES[next.dressIndex].num,
        HAIR_SWATCHES[next.hairIndex].num,
      );
    },
    [dollStyle],
  );

  const handleSelectHair = useCallback(
    (index: number) => {
      const next = { ...dollStyle, hairIndex: index };
      setDollStyle(next);
      persistDollStyle(next);
      stageRef.current?.setColors(
        DRESS_SWATCHES[next.dressIndex].num,
        HAIR_SWATCHES[next.hairIndex].num,
      );
    },
    [dollStyle],
  );

  const handleTapDoll = useCallback(() => {
    const pick =
      TAP_REACTIONS[Math.floor(Math.random() * TAP_REACTIONS.length)];
    sceneIdxRef.current = -1;
    setActiveSceneIndex(-1);
    setPaused(false);
    pausedRef.current = false;
    stageRef.current?.setPaused(false);
    setActiveMove(pick.anim);
    stageRef.current?.setMove(pick.anim);
    announce(pick.line);
  }, [announce]);

  const handlePlayRecap = useCallback(() => {
    const prefix = toDateKey(viewMonth).slice(0, 8);
    const days = Object.keys(savedEntries)
      .filter((k) => k.startsWith(prefix))
      .sort();
    if (days.length === 0) {
      announce('No stories saved in this month yet.');
      return;
    }
    const recapScenes = days.flatMap((k) =>
      parseStory(savedEntries[k])
        .slice(0, 3)
        .map((s) => ({ ...s, date: formatNiceDate(k) })),
    );
    startStory(recapScenes);
  }, [announce, savedEntries, startStory, viewMonth]);

  const handlePrevMonth = useCallback(() => {
    setViewMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
    );
  }, []);

  const handleNextMonth = useCallback(() => {
    setViewMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
    );
  }, []);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#f6f2fb] text-[#2f2144] dark:bg-[#171126] dark:text-[#f3ecff]">
      {/* Minimal clean top header */}
      <header className="relative z-20 flex h-13 shrink-0 items-center justify-between gap-4 border-b border-[#e5daf2] bg-[#ffffff]/96 px-4 safe-top dark:border-[#32264d] dark:bg-[#1f1733]/96">
        <h1 className="font-display text-lg font-bold tracking-tight text-[#2f2144] whitespace-nowrap shrink-0 dark:text-[#f6f0ff]">
          Personal Space
        </h1>

        <div className="hidden sm:flex items-center gap-2 text-xs text-[#6d5b86] dark:text-[#b2a2cc]">
          <span>{PLACES[activePlace].label}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatNiceDate(selectedDateKey)}</span>
          {activeSceneIndex >= 0 && story.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-[#2f2144] dark:text-[#f3ecff]">
                Scene {activeSceneIndex + 1} of {story.length}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsDark((prev) => !prev)}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#e3d9f0] bg-[#faf7fe] text-[#3b2a55] transition-colors hover:bg-[#eee5fa] focus-visible:outline-2 focus-visible:outline-[#e85a8f] shrink-0 dark:border-[#3c2f59] dark:bg-[#2a2042] dark:text-[#f3ecff] dark:hover:bg-[#382b57]"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Full-bleed 3D stage area */}
      <main className="relative flex-1 min-h-0 overflow-hidden">
        <DiaryStage
          ref={stageRef}
          initialPlace={activePlace}
          initialDressHex={DRESS_SWATCHES[dollStyle.dressIndex].num}
          initialHairHex={HAIR_SWATCHES[dollStyle.hairIndex].num}
          dockExpanded={dockExpanded}
          onTapDoll={handleTapDoll}
          onSceneTick={handleSceneTick}
        />

        {/* Crisp floating speech bubble above the doll (zero backdrop-blur over WebGL) */}
        <div className="pointer-events-none fixed inset-x-0 top-16 z-10 flex justify-center px-4">
          <div
            role="status"
            aria-live="polite"
            className="max-w-xl rounded-2xl border border-[#e4daf2] bg-[#ffffff]/96 px-4 py-2 text-center text-sm font-medium leading-snug text-[#2f2144] shadow-[0_6px_20px_rgba(47,33,68,0.12)] dark:border-[#3c2f59] dark:bg-[#231b38]/96 dark:text-[#f5effe] dark:shadow-[0_6px_20px_rgba(0,0,0,0.4)]"
          >
            {speechLine}
          </div>
        </div>
      </main>

      {/* Collapsible unified bottom dock */}
      <ControlDock
        expanded={dockExpanded}
        onToggleExpanded={() => setDockExpanded((prev) => !prev)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        selectedDateKey={selectedDateKey}
        todayKey={todayKey}
        diaryText={diaryText}
        onDiaryChange={setDiaryText}
        onActOut={handleActOut}
        onDeleteEntry={handleDeleteEntry}
        onJumpToday={handleJumpToday}
        story={story}
        activeSceneIndex={activeSceneIndex}
        onSelectScene={(idx) => playSceneAt(story, idx)}
        paused={paused}
        muted={muted}
        onTogglePause={handleTogglePause}
        onReplay={handleReplay}
        onToggleMute={handleToggleMute}
        activeMove={activeMove}
        onPickMove={handlePickMove}
        activePlace={activePlace}
        onPickPlace={handlePickPlace}
        cameraPreset={cameraPreset}
        onPickCamera={handlePickCamera}
        curtainsClosed={curtainsClosed}
        onToggleCurtains={handleToggleCurtains}
        dollStyle={dollStyle}
        onSelectDress={handleSelectDress}
        onSelectHair={handleSelectHair}
        viewMonth={viewMonth}
        savedEntries={savedEntries}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onSelectDate={handleSelectDate}
        onPlayRecap={handlePlayRecap}
      />
    </div>
  );
}
