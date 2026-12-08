"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  ETHIOPIAN_MONTHS_AM,
  daysInEthiopianMonth,
  ethiopianToIso,
  isoToEthiopian,
  todayEthiopian,
} from "@/utils/ethiopianDate";

interface DualDateInputProps {
  /** Gregorian ISO "yyyy-MM-dd" (what the API uses) */
  value?: string | null;
  onChange: (iso: string) => void;
  disabled?: boolean;
  /** latest selectable Gregorian date, e.g. today for a date of birth */
  max?: string;
  min?: string;
  className?: string;
  id?: string;
  /** red border on both calendars */
  invalid?: boolean;
}

// Sunday-first, like the Ethiopian week: እሑድ ሰኞ ማክሰኞ ረቡዕ ሐሙስ ዓርብ ቅዳሜ
const WEEKDAYS_AM = ["እ", "ሰ", "ማ", "ረ", "ሐ", "ዓ", "ቅ"];

/** "ጥር 17, 2005" */
export const formatEthiopian = (iso?: string | null): string => {
  const e = isoToEthiopian(iso);
  return e ? `${ETHIOPIAN_MONTHS_AM[e.month - 1]} ${e.day}, ${e.year}` : "";
};

/**
 * Date picker showing the Gregorian (G.C.) and Ethiopian (E.C.) calendars side by side.
 * Picking a day in either one fills the other. Value in/out is always Gregorian ISO.
 * The Ethiopian calendar includes Pagume (13th month, 5 or 6 days).
 */
/** "28/9/2017" (day/month/year, month 1-13) for the typed Ethiopian field */
const toEtText = (iso?: string | null): string => {
  const e = isoToEthiopian(iso);
  return e ? `${e.day}/${e.month}/${e.year}` : "";
};

/** Parses a typed Ethiopian date "d/m/yyyy" (also "d.m.yyyy", "d-m-yyyy", "d m yyyy"). */
const parseEtText = (text: string): string | null => {
  const m = text.trim().match(/^(\d{1,2})[\/.\-\s]+(\d{1,2})[\/.\-\s]+(\d{4})$/);
  if (!m) return null;
  const day = parseInt(m[1], 10);
  const month = parseInt(m[2], 10);
  const year = parseInt(m[3], 10);
  if (month < 1 || month > 13 || day < 1 || day > daysInEthiopianMonth(year, month)) return null;
  return ethiopianToIso(year, month, day);
};

export default function DualDateInput({ value, onChange, disabled, max, min, className, id, invalid }: DualDateInputProps) {
  const selected = useMemo(() => isoToEthiopian(value), [value]);
  const [open, setOpen] = useState(false);
  // what is typed in the Ethiopian field; kept in sync with the value unless the user is typing
  const [etText, setEtText] = useState(() => toEtText(value));
  const [etFocused, setEtFocused] = useState(false);
  const [etError, setEtError] = useState("");

  useEffect(() => {
    if (!etFocused) {
      setEtText(toEtText(value));
      setEtError("");
    }
  }, [value, etFocused]);

  const typeEt = (text: string) => {
    setEtText(text);
    if (!text.trim()) {
      setEtError("");
      if (value) onChange("");
      return;
    }
    const iso = parseEtText(text);
    if (!iso) {
      setEtError("ቀን/ወር/ዓ.ም — e.g. 28/9/2017");
      return;
    }
    if (outOfRange(iso)) {
      setEtError("Date out of range");
      return;
    }
    setEtError("");
    onChange(iso);
  };
  const [view, setView] = useState<{ year: number; month: number }>(() => {
    const base = selected || todayEthiopian();
    return { year: base.year, month: base.month };
  });

  const openCalendar = (next: boolean) => {
    if (next) {
      const base = selected || todayEthiopian();
      setView({ year: base.year, month: base.month });
    }
    setOpen(next);
  };

  const shift = (delta: number) => {
    setView((v) => {
      let m = v.month + delta;
      let y = v.year;
      if (m < 1) {
        m = 13;
        y -= 1;
      } else if (m > 13) {
        m = 1;
        y += 1;
      }
      return { year: y, month: m };
    });
  };

  const days = daysInEthiopianMonth(view.year, view.month);
  const firstIso = ethiopianToIso(view.year, view.month, 1);
  const leading = new Date(`${firstIso}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  const todayEt = todayEthiopian();

  const outOfRange = (iso: string) => (max && iso > max) || (min && iso < min);

  const pick = (day: number) => {
    const iso = ethiopianToIso(view.year, view.month, day);
    if (outOfRange(iso)) return;
    onChange(iso);
    setOpen(false);
  };

  return (
    <div className={cn("grid grid-cols-2 items-start gap-2", className)} id={id}>
      {/* Gregorian */}
      <div className="relative">
        <Input
          type="date"
          disabled={disabled}
          max={max}
          min={min}
          value={value ? String(value).slice(0, 10) : ""}
          onChange={(e) => onChange(e.target.value)}
          className={cn("pr-16", invalid && "border-destructive focus-visible:ring-destructive/30")}
          aria-invalid={invalid || undefined}
          aria-label="Date (Gregorian calendar)"
        />
        {/* sits left of the browser's own calendar icon */}
        <span className="pointer-events-none absolute right-10 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
          G.C.
        </span>
      </div>

      {/* Ethiopian: type day/month/year, or pick from the calendar */}
      <Popover open={open} onOpenChange={openCalendar}>
        <div>
        <div className="relative">
          <Input
            type="text"
            inputMode="numeric"
            disabled={disabled}
            value={etText}
            placeholder="ቀን/ወር/ዓ.ም"
            onChange={(e) => typeEt(e.target.value)}
            onFocus={() => setEtFocused(true)}
            onBlur={() => {
              setEtFocused(false);
              if (!etError) setEtText(toEtText(value));
            }}
            className={cn("pr-28", (invalid || etError) && "border-destructive focus-visible:ring-destructive/30")}
            aria-invalid={invalid || !!etError || undefined}
            aria-label="Date (Ethiopian calendar)"
            title={etError || (selected ? formatEthiopian(value) : "day/month/year")}
          />
          <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-1">
            <span className="pointer-events-none max-w-16 truncate text-xs text-muted-foreground">
              {selected ? ETHIOPIAN_MONTHS_AM[selected.month - 1] : "E.C."}
            </span>
            <PopoverTrigger asChild>
              <button
                type="button"
                disabled={disabled}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Open Ethiopian calendar"
              >
                <CalendarDays className="h-4 w-4" />
              </button>
            </PopoverTrigger>
          </div>
        </div>
        {etError && <p className="mt-1 text-xs text-destructive">{etError}</p>}
        </div>
        <PopoverContent className="w-64 p-3" align="end">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => shift(-1)} className="rounded p-1 hover:bg-muted" aria-label="Previous month">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1 text-sm font-semibold">
              <span>{ETHIOPIAN_MONTHS_AM[view.month - 1]}</span>
              <select
                aria-label="Year"
                className="rounded border bg-transparent px-1 text-sm"
                value={view.year}
                onChange={(e) => setView((v) => ({ ...v, year: parseInt(e.target.value, 10) }))}
              >
                {Array.from({ length: 131 }, (_, i) => todayEt.year + 10 - i).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <span>ዓ.ም.</span>
            </div>
            <button type="button" onClick={() => shift(1)} className="rounded p-1 hover:bg-muted" aria-label="Next month">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {WEEKDAYS_AM.map((w) => (
              <div key={w} className="py-1 text-muted-foreground">
                {w}
              </div>
            ))}
            {Array.from({ length: leading }, (_, i) => (
              <div key={`b${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => i + 1).map((d) => {
              const iso = ethiopianToIso(view.year, view.month, d);
              const isSelected =
                selected && selected.year === view.year && selected.month === view.month && selected.day === d;
              const isToday = todayEt.year === view.year && todayEt.month === view.month && todayEt.day === d;
              const blocked = !!outOfRange(iso);
              return (
                <button
                  key={d}
                  type="button"
                  disabled={blocked}
                  onClick={() => pick(d)}
                  className={cn(
                    "rounded py-1 text-sm",
                    isSelected ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                    isToday && !isSelected && "font-bold underline",
                    blocked && "cursor-not-allowed opacity-30 hover:bg-transparent"
                  )}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
