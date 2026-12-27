import { ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { formatMonthYear, toDateKey } from '../story/storyData';
import type { SavedEntries } from '../types';

interface CalendarPanelProps {
  viewMonth: Date;
  selectedDateKey: string;
  todayKey: string;
  savedEntries: SavedEntries;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (dateKey: string) => void;
  onPlayRecap: () => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function CalendarPanel({
  viewMonth,
  selectedDateKey,
  todayKey,
  savedEntries,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
  onPlayRecap,
}: CalendarPanelProps) {
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthPrefix = toDateKey(viewMonth).slice(0, 8);
  const savedCount = Object.keys(savedEntries).filter((k) =>
    k.startsWith(monthPrefix),
  ).length;

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
      <div className="flex-1 min-w-0">
        <div className="mb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous month"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e3d9f0] bg-[#faf7fe] text-[#3b2a55] transition-colors hover:bg-[#eee5fa] focus-visible:outline-2 focus-visible:outline-[#e85a8f] dark:border-[#3c2f59] dark:bg-[#2d2347] dark:text-[#f3ecff] dark:hover:bg-[#3a2d5a]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-display text-sm font-semibold text-[#2f2144] dark:text-[#f3ecff]">
            {formatMonthYear(viewMonth)}
          </span>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Next month"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e3d9f0] bg-[#faf7fe] text-[#3b2a55] transition-colors hover:bg-[#eee5fa] focus-visible:outline-2 focus-visible:outline-[#e85a8f] dark:border-[#3c2f59] dark:bg-[#2d2347] dark:text-[#f3ecff] dark:hover:bg-[#3a2d5a]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((day, idx) => (
            <span
              key={`${day}-${idx}`}
              className="py-0.5 text-[11px] font-medium text-[#75628e] dark:text-[#a898c4]"
            >
              {day}
            </span>
          ))}
          {cells.map((day, idx) => {
            if (day === null) {
              return <span key={`empty-${idx}`} />;
            }
            const dateKey = toDateKey(new Date(year, month, day));
            const isFuture = dateKey > todayKey;
            const hasEntry = Boolean(savedEntries[dateKey]);
            const isSelected = dateKey === selectedDateKey;

            return (
              <button
                key={dateKey}
                type="button"
                disabled={isFuture}
                onClick={() => onSelectDate(dateKey)}
                aria-label={`${day} ${formatMonthYear(viewMonth)}${
                  hasEntry ? ', story saved' : ''
                }`}
                className={[
                  'h-8 rounded-lg text-xs tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[#e85a8f]',
                  isFuture
                    ? 'cursor-not-allowed opacity-35 text-[#6d5b86] dark:text-[#a898c4]'
                    : 'cursor-pointer',
                  isSelected
                    ? 'ring-2 ring-[#e85a8f] font-bold dark:ring-[#ff7fab]'
                    : '',
                  hasEntry
                    ? 'bg-[#dcf3eb] text-[#174c40] font-semibold underline decoration-[#2c8c76] underline-offset-2 hover:bg-[#c8ebdf] dark:bg-[#274f48] dark:text-[#e3faf4] dark:decoration-[#7bd8c2] dark:hover:bg-[#306058]'
                    : !isFuture
                      ? 'bg-[#f7f3fc] text-[#3b2a55] hover:bg-[#ebe2f6] dark:bg-[#2b2144] dark:text-[#ece3fb] dark:hover:bg-[#362a54]'
                      : 'bg-transparent',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-row items-center justify-between gap-3 border-t border-[#e9e1f3] pt-3 sm:w-48 sm:flex-col sm:items-stretch sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4 dark:border-[#372a52]">
        <div className="text-xs text-[#6d5b86] dark:text-[#b2a2cc]">
          <p className="font-semibold text-[#2f2144] tabular-nums dark:text-[#f3ecff]">
            {savedCount} {savedCount === 1 ? 'saved story' : 'saved stories'}
          </p>
          <p className="mt-1 hidden sm:block leading-relaxed">
            Highlighted dates are underlined. Tap any day to replay or edit it.
          </p>
        </div>

        <button
          type="button"
          onClick={onPlayRecap}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#e85a8f] px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#d8487e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e85a8f] whitespace-nowrap shrink-0 dark:bg-[#ff7fab] dark:text-[#330d22] dark:hover:bg-[#ff94ba]"
        >
          <Film className="h-3.5 w-3.5" />
          Play this month’s recap
        </button>
      </div>
    </div>
  );
}
