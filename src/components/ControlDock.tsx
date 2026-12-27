import { useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Palette,
  Pause,
  PencilLine,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DRESS_SWATCHES,
  HAIR_SWATCHES,
  PLACES,
  PLACE_LIST,
  QUICK_MOVES,
  formatNiceDate,
} from '../story/storyData';
import type {
  AnimId,
  CameraPreset,
  DockTab,
  DollStyle,
  PlaceId,
  SavedEntries,
  StoryScene,
} from '../types';
import { CalendarPanel } from './CalendarPanel';

const CAMERA_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: 'stage', label: 'Stage view' },
  { id: 'closeup', label: 'Close-up' },
  { id: 'left', label: 'Left angle' },
  { id: 'right', label: 'Right angle' },
];

interface ControlDockProps {
  expanded: boolean;
  onToggleExpanded: () => void;
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  selectedDateKey: string;
  todayKey: string;
  diaryText: string;
  onDiaryChange: (value: string) => void;
  onActOut: () => void;
  onDeleteEntry: () => void;
  onJumpToday: () => void;
  story: StoryScene[];
  activeSceneIndex: number;
  onSelectScene: (index: number) => void;
  paused: boolean;
  muted: boolean;
  onTogglePause: () => void;
  onReplay: () => void;
  onToggleMute: () => void;
  activeMove: AnimId;
  onPickMove: (move: AnimId) => void;
  activePlace: PlaceId;
  onPickPlace: (place: PlaceId) => void;
  cameraPreset: CameraPreset;
  onPickCamera: (preset: CameraPreset) => void;
  curtainsClosed: boolean;
  onToggleCurtains: () => void;
  dollStyle: DollStyle;
  onSelectDress: (index: number) => void;
  onSelectHair: (index: number) => void;
  viewMonth: Date;
  savedEntries: SavedEntries;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (dateKey: string) => void;
  onPlayRecap: () => void;
}

const TABS: { id: DockTab; label: string; icon: typeof PencilLine }[] = [
  { id: 'write', label: 'Write', icon: PencilLine },
  { id: 'moves', label: 'Moves', icon: Sparkles },
  { id: 'style', label: 'Style', icon: Palette },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
];

export function ControlDock({
  expanded,
  onToggleExpanded,
  activeTab,
  onTabChange,
  selectedDateKey,
  todayKey,
  diaryText,
  onDiaryChange,
  onActOut,
  onDeleteEntry,
  onJumpToday,
  story,
  activeSceneIndex,
  onSelectScene,
  paused,
  muted,
  onTogglePause,
  onReplay,
  onToggleMute,
  activeMove,
  onPickMove,
  activePlace,
  onPickPlace,
  cameraPreset,
  onPickCamera,
  curtainsClosed,
  onToggleCurtains,
  dollStyle,
  onSelectDress,
  onSelectHair,
  viewMonth,
  savedEntries,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
  onPlayRecap,
}: ControlDockProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const hasSavedForSelected = Boolean(savedEntries[selectedDateKey]);

  const handleDeleteClick = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setConfirmDelete(false);
    onDeleteEntry();
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 safe-bottom pb-3">
      {/* Collapse / Expand toggle tab attached above dock */}
      <button
        type="button"
        onClick={onToggleExpanded}
        aria-expanded={expanded}
        className="pointer-events-auto mb-1 inline-flex items-center gap-1.5 rounded-full border border-[#e3d9f0] bg-white px-3.5 py-1 text-xs font-medium text-[#3b2a55] shadow-sm transition-colors hover:bg-[#f6f1fc] focus-visible:outline-2 focus-visible:outline-[#e85a8f] dark:border-[#3c2f59] dark:bg-[#231b38] dark:text-[#f3ecff] dark:hover:bg-[#2e2449]"
      >
        {expanded ? (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span>Hide controls</span>
          </>
        ) : (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Show controls</span>
          </>
        )}
      </button>

      {/* Main unified dock container (opaque surface, zero backdrop-blur over WebGL) */}
      <div
        className={[
          'pointer-events-auto w-full max-w-[900px] overflow-hidden rounded-2xl border border-[#e2d7f0] bg-[#ffffff]/96 shadow-[0_12px_36px_rgba(47,33,68,0.14)] transition-transform duration-200 ease-out dark:border-[#3b2e57] dark:bg-[#221937]/96 dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)]',
          expanded ? 'translate-y-0 opacity-100' : 'translate-y-[calc(100%+16px)] opacity-0 pointer-events-none h-0 border-0',
        ].join(' ')}
      >
        {/* Dock top bar: tabs + global playback controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ece5f5] px-3 py-2 dark:border-[#362952]">
          <div
            role="tablist"
            aria-label="Diary controls"
            className="flex items-center gap-1 rounded-xl bg-[#f3eef9] p-1 dark:bg-[#2d2347]"
          >
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setConfirmDelete(false);
                    onTabChange(id);
                  }}
                  className={[
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e85a8f]',
                    active
                      ? 'bg-white text-[#2f2144] shadow-xs dark:bg-[#413266] dark:text-[#f8f4ff]'
                      : 'text-[#665480] hover:text-[#2f2144] dark:text-[#b4a4cf] dark:hover:text-[#f3ecff]',
                  ].join(' ')}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline sm:inline">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex items-center gap-1 rounded-lg bg-[#e2f4ee] px-2.5 py-1.5 text-xs font-semibold text-[#1b4f43] transition-colors hover:bg-[#cdece2] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e85a8f] dark:bg-[#29534c] dark:text-[#e3faf4] dark:hover:bg-[#33645c]"
            >
              {paused ? (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>Pause</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onReplay}
              disabled={story.length === 0}
              aria-label="Replay story"
              className="inline-flex items-center gap-1 rounded-lg bg-[#f3eef9] px-2.5 py-1.5 text-xs font-semibold text-[#3b2a55] transition-colors hover:bg-[#e6dcf3] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e85a8f] dark:bg-[#2d2347] dark:text-[#ece3fb] dark:hover:bg-[#3a2d5a]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Replay</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute voice' : 'Mute voice'}
              className="inline-flex items-center gap-1 rounded-lg bg-[#f3eef9] px-2.5 py-1.5 text-xs font-semibold text-[#3b2a55] transition-colors hover:bg-[#e6dcf3] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e85a8f] dark:bg-[#2d2347] dark:text-[#ece3fb] dark:hover:bg-[#3a2d5a]"
            >
              {muted ? (
                <>
                  <VolumeX className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Unmute</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Mute</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Dock content area */}
        <div className="dock-scroll max-h-[34vh] overflow-y-auto px-4 py-3">
          {activeTab === 'write' && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#665480] dark:text-[#b4a4cf]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#2f2144] dark:text-[#f3ecff]">
                    Story for {formatNiceDate(selectedDateKey)}
                  </span>
                  {selectedDateKey !== todayKey && (
                    <button
                      type="button"
                      onClick={onJumpToday}
                      className="text-xs font-medium text-[#c93f75] underline underline-offset-2 hover:text-[#a82e5f] dark:text-[#ff99bd]"
                    >
                      Back to today
                    </button>
                  )}
                </div>

                {hasSavedForSelected && (
                  <button
                    type="button"
                    onClick={handleDeleteClick}
                    onBlur={() => setConfirmDelete(false)}
                    className={[
                      'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium transition-colors',
                      confirmDelete
                        ? 'bg-[#ffe4e8] text-[#a0203a] dark:bg-[#5c2233] dark:text-[#ffd1db]'
                        : 'text-[#75628e] hover:text-[#a0203a] dark:text-[#a898c4] dark:hover:text-[#ff9bb5]',
                    ].join(' ')}
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>{confirmDelete ? 'Confirm delete' : 'Delete'}</span>
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <textarea
                  value={diaryText}
                  onChange={(e) => onDiaryChange(e.target.value)}
                  rows={2}
                  aria-label="Today’s story"
                  placeholder="Write what happened today — mention college, office, friends, café, park, beach, dancing, or bedtime…"
                  className="flex-1 resize-none rounded-xl border border-[#dfd3ef] bg-[#fbf9fe] px-3 py-2 text-sm leading-relaxed text-[#2f2144] placeholder:text-[#9281ab] focus:border-[#e85a8f] focus:outline-none dark:border-[#423462] dark:bg-[#1b142d] dark:text-[#f3ecff] dark:placeholder:text-[#7e6f99] dark:focus:border-[#ff7fab]"
                />
                <button
                  type="button"
                  onClick={onActOut}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#e85a8f] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#d8487e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e85a8f] whitespace-nowrap shrink-0 dark:bg-[#ff7fab] dark:text-[#330d22] dark:hover:bg-[#ff94ba]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Act out my day
                </button>
              </div>

              {story.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
                  <span className="shrink-0 text-[#75628e] dark:text-[#a898c4]">
                    Scenes:
                  </span>
                  {story.map((sc, idx) => {
                    const isCurrent = idx === activeSceneIndex;
                    return (
                      <button
                        key={`${idx}-${sc.place}-${sc.anim}`}
                        type="button"
                        onClick={() => onSelectScene(idx)}
                        className={[
                          'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums',
                          isCurrent
                            ? 'bg-[#e2f4ee] text-[#184c40] font-semibold dark:bg-[#2a574f] dark:text-[#e6fbf5]'
                            : 'bg-[#f4effa] text-[#5c4b75] hover:bg-[#e8dff5] dark:bg-[#2d2347] dark:text-[#c7b9de] dark:hover:bg-[#3a2d5a]',
                        ].join(' ')}
                      >
                        {idx + 1}. {PLACES[sc.place].label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'moves' && (
            <div className="flex flex-col gap-3">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#2f2144] dark:text-[#f3ecff]">
                  Quick actions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_MOVES.map((m) => {
                    const active = activeMove === m.id && activeSceneIndex === -1;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onPickMove(m.id)}
                        className={[
                          'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e85a8f]',
                          active
                            ? 'bg-[#e85a8f] text-white dark:bg-[#ff7fab] dark:text-[#330d22]'
                            : 'bg-[#e2f4ee] text-[#1b4f43] hover:bg-[#cdece2] dark:bg-[#285049] dark:text-[#e2f9f3] dark:hover:bg-[#33645c]',
                        ].join(' ')}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#ece5f5] pt-2.5 dark:border-[#362952]">
                <p className="mb-1.5 text-xs font-semibold text-[#2f2144] dark:text-[#f3ecff]">
                  Visit a place
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PLACE_LIST.map((p) => {
                    const active = activePlace === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onPickPlace(p.id)}
                        className={[
                          'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e85a8f]',
                          active
                            ? 'border-[#e85a8f] bg-[#fff0f6] text-[#9c2352] font-semibold dark:border-[#ff7fab] dark:bg-[#41213d] dark:text-[#ffd3e4]'
                            : 'border-[#e2d7f0] bg-[#faf7fe] text-[#453360] hover:bg-[#eee5fa] dark:border-[#3d2f5a] dark:bg-[#2b2144] dark:text-[#e5dbf7] dark:hover:bg-[#372b55]',
                        ].join(' ')}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#ece5f5] pt-2.5 dark:border-[#362952]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-semibold text-[#2f2144] dark:text-[#f3ecff]">
                      Camera
                    </span>
                    {CAMERA_OPTIONS.map((cam) => {
                      const active = cameraPreset === cam.id;
                      return (
                        <button
                          key={cam.id}
                          type="button"
                          onClick={() => onPickCamera(cam.id)}
                          className={[
                            'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e85a8f]',
                            active
                              ? 'bg-[#2f2144] text-white dark:bg-[#f3ecff] dark:text-[#211738]'
                              : 'bg-[#f3eef9] text-[#4f3d6b] hover:bg-[#e5dcf2] dark:bg-[#2d2347] dark:text-[#d5c8eb] dark:hover:bg-[#3a2d5a]',
                          ].join(' ')}
                        >
                          {cam.label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={onToggleCurtains}
                    className="rounded-lg border border-[#b5476e]/40 bg-[#fff0f5] px-3 py-1 text-xs font-semibold text-[#8c234a] transition-colors hover:bg-[#ffe1ec] whitespace-nowrap shrink-0 dark:border-[#ff7fab]/40 dark:bg-[#3f1e36] dark:text-[#ffd1e2] dark:hover:bg-[#522746]"
                  >
                    {curtainsClosed ? 'Open curtains' : 'Close curtains'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'style' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold text-[#2f2144] dark:text-[#f3ecff]">
                  Dress colour
                </p>
                <div className="flex flex-wrap gap-2">
                  {DRESS_SWATCHES.map((swatch, idx) => {
                    const selected = dollStyle.dressIndex === idx;
                    return (
                      <button
                        key={swatch.name}
                        type="button"
                        onClick={() => onSelectDress(idx)}
                        className={[
                          'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#e85a8f]',
                          selected
                            ? 'border-[#e85a8f] bg-[#fff2f7] text-[#2f2144] font-semibold dark:border-[#ff7fab] dark:bg-[#392241] dark:text-[#f8f4ff]'
                            : 'border-[#e3d9f0] bg-[#faf7fe] text-[#4e3b69] hover:bg-[#f0e9fa] dark:border-[#3c2f59] dark:bg-[#2a2042] dark:text-[#d8cbed] dark:hover:bg-[#352953]',
                        ].join(' ')}
                      >
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-black/10"
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {selected && (
                            <Check className="h-3 w-3 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]" />
                          )}
                        </span>
                        <span>{swatch.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[#2f2144] dark:text-[#f3ecff]">
                  Hair colour
                </p>
                <div className="flex flex-wrap gap-2">
                  {HAIR_SWATCHES.map((swatch, idx) => {
                    const selected = dollStyle.hairIndex === idx;
                    return (
                      <button
                        key={swatch.name}
                        type="button"
                        onClick={() => onSelectHair(idx)}
                        className={[
                          'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#e85a8f]',
                          selected
                            ? 'border-[#e85a8f] bg-[#fff2f7] text-[#2f2144] font-semibold dark:border-[#ff7fab] dark:bg-[#392241] dark:text-[#f8f4ff]'
                            : 'border-[#e3d9f0] bg-[#faf7fe] text-[#4e3b69] hover:bg-[#f0e9fa] dark:border-[#3c2f59] dark:bg-[#2a2042] dark:text-[#d8cbed] dark:hover:bg-[#352953]',
                        ].join(' ')}
                      >
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-black/15"
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {selected && (
                            <Check className="h-3 w-3 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]" />
                          )}
                        </span>
                        <span>{swatch.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'calendar' && (
            <CalendarPanel
              viewMonth={viewMonth}
              selectedDateKey={selectedDateKey}
              todayKey={todayKey}
              savedEntries={savedEntries}
              onPrevMonth={onPrevMonth}
              onNextMonth={onNextMonth}
              onSelectDate={onSelectDate}
              onPlayRecap={onPlayRecap}
            />
          )}
        </div>
      </div>
    </div>
  );
}
