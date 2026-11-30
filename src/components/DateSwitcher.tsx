import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDateZh, getTodayShanghai, shiftDate } from "@/lib/date";

interface DateSwitcherProps {
  selectedDate: string;
  onChangeDate: (ymd: string) => void;
}

export function DateSwitcher({ selectedDate, onChangeDate }: DateSwitcherProps) {
  const today = getTodayShanghai();
  const { main, weekday, badge } = formatDateZh(selectedDate, today);

  return (
    <div className="flex items-center justify-between gap-2 bg-card border border-border rounded-2xl px-3 py-2">
      <button
        type="button"
        onClick={() => onChangeDate(shiftDate(selectedDate, -1))}
        aria-label="前一天"
        className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div className="flex items-center gap-2 relative">
        <label className="flex items-center gap-2 cursor-pointer px-2 py-1 rounded-xl hover:bg-muted/60 transition-colors">
          <Calendar className="w-4 h-4 text-primary shrink-0" />
          <span className="font-techo text-lg text-foreground">{main}</span>
          <span className="text-xs text-muted-foreground">{weekday}</span>
          {badge && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-accent text-accent-foreground font-medium">
              {badge}
            </span>
          )}
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onChangeDate(e.target.value);
            }}
            aria-label="选择日期"
            className="sr-only"
          />
        </label>
        {selectedDate !== today && (
          <button
            type="button"
            onClick={() => onChangeDate(today)}
            className="text-xs text-primary hover:underline px-1.5 py-0.5"
          >
            回今天
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onChangeDate(shiftDate(selectedDate, 1))}
        aria-label="后一天"
        className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}