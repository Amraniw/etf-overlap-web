"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { searchFunds, type FundEntry } from "@/lib/fund-search";
import { tickerProblem } from "@/lib/ticker";

interface FundFieldProps {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  inputRef: Ref<HTMLInputElement>;
  readOnly: boolean;
  invalid: boolean;
  errorId: string;
  className: string;
  listClassName?: string;
}

const SHOWN = 7;

// One list for both fields, fetched when someone first reaches for a field. If
// it fails, typing a ticker still works, and the next focus tries again.
let fundList: Promise<FundEntry[]> | null = null;
function loadFunds(): Promise<FundEntry[]> {
  fundList ??= fetch("/api/funds").then((response) => {
    if (!response.ok) throw new Error(`Fund list: ${response.status}`);
    return response.json() as Promise<FundEntry[]>;
  });
  fundList.catch(() => {
    fundList = null;
  });
  return fundList;
}

// Something no ticker looks like, so it must be a name.
const isName = (text: string) => /\s/.test(text.trim()) || /^[a-z]{6,}$/i.test(text.trim());

export default function FundField({
  name,
  label,
  value,
  onChange,
  inputRef,
  readOnly,
  invalid,
  errorId,
  className,
  listClassName = "",
}: FundFieldProps) {
  const id = useId();
  const listId = `${id}-list`;
  const [funds, setFunds] = useState<FundEntry[]>([]);
  const [open, setOpen] = useState(false);
  // Null until the arrow keys are used.
  const [picked, setPicked] = useState<number | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const activeRef = useRef<HTMLLIElement>(null);

  const matches = useMemo(() => searchFunds(funds, value, SHOWN), [funds, value]);
  const isOpen = open && !readOnly && matches.length > 0;
  // Enter takes the first match for a name, but never replaces a typed ticker.
  const active = picked ?? (isName(value) ? 0 : -1);

  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would
    // take for a cleanup function.
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  // When the list would open past the edge of the screen or behind a phone's
  // keyboard, bring the form to the top to make room.
  useEffect(() => {
    const list = listRef.current;
    if (!isOpen || !list?.parentElement) return;
    const screen = window.visualViewport?.height ?? window.innerHeight;
    if (list.getBoundingClientRect().bottom <= screen) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.closest("form")?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth" });
  }, [isOpen]);

  function prepare() {
    if (funds.length === 0) loadFunds().then(setFunds, () => {});
  }

  function choose([ticker]: FundEntry) {
    onChange(ticker);
    setOpen(false);
    setPicked(null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Typing in Japanese or Chinese uses these keys for its own list.
    if (event.nativeEvent.isComposing) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (readOnly || matches.length === 0) return;
      event.preventDefault();
      if (!isOpen) {
        setOpen(true);
        setPicked(event.key === "ArrowDown" ? 0 : matches.length - 1);
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setPicked(active < 0 && step < 0 ? matches.length - 1 : (active + step + matches.length) % matches.length);
    } else if (event.key === "Enter" && isOpen && active >= 0) {
      event.preventDefault();
      choose(matches[active]);
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      setOpen(false);
      setPicked(null);
    }
  }

  return (
    <div className="contents">
      <label
        htmlFor={id}
        className={`block cursor-text px-5 py-4 transition-colors duration-200 focus-within:bg-[#e9eefb] md:px-10 md:py-5 ${className}`}
      >
        <span className="block text-sm text-muted md:text-[0.9375rem]">{label}</span>
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={isOpen && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Ticker or name"
          value={value}
          onFocus={prepare}
          onBlur={() => {
            setOpen(false);
            setPicked(null);
            if (value.trim() && !tickerProblem(value)) onChange(value.trim().toUpperCase());
          }}
          onChange={(event) => {
            prepare();
            onChange(event.target.value);
            setOpen(true);
            setPicked(null);
          }}
          onKeyDown={handleKeyDown}
          readOnly={readOnly}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          className="mt-0.5 h-9 w-full bg-transparent text-2xl font-medium tracking-tight text-ink outline-none placeholder:text-base placeholder:font-normal placeholder:tracking-normal placeholder:text-[#6b7590] read-only:cursor-progress md:h-12 md:text-[2rem] md:placeholder:text-2xl"
        />
      </label>

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={`${label} suggestions`}
        hidden={!isOpen}
        // Keeps focus in the field while the list is clicked or scrolled.
        onMouseDown={(event) => event.preventDefault()}
        className={`absolute inset-x-0 top-full z-30 mt-2 max-h-[min(25rem,50svh)] overflow-y-auto overscroll-contain rounded-3xl bg-surface p-2 text-ink shadow-list md:mt-3 md:max-w-[36rem] ${listClassName}`}
      >
        {matches.map((fund, index) => (
          <li
            key={fund[0]}
            id={`${listId}-${index}`}
            ref={index === active ? activeRef : undefined}
            role="option"
            aria-selected={index === active}
            onClick={() => choose(fund)}
            className="grid cursor-pointer grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-3 rounded-2xl px-4 py-3 text-base transition-colors duration-100 hover:bg-ground aria-selected:bg-[#e9eefb]"
          >
            <span className="font-semibold">{fund[0]}</span>
            <span className="leading-snug text-muted">{fund[1]}</span>
          </li>
        ))}
      </ul>
      <span role="status" className="sr-only">
        {open && !readOnly && funds.length > 0 && value.trim()
          ? matches.length === 0
            ? "No matching funds"
            : `${matches.length} ${matches.length === 1 ? "suggestion" : "suggestions"}`
          : ""}
      </span>
    </div>
  );
}
