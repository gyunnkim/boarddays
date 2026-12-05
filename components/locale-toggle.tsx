"use client";

import { useTransition } from "react";
import { setLocale } from "@/lib/i18n/actions";
import type { Locale } from "@/lib/i18n/config";

const GlobeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
    <circle cx="12" cy="12" r="9" />
    <path strokeLinecap="round" d="M3 12h18M12 3c2.5 2.5 3.8 5.7 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.7-3.8-9S9.5 5.5 12 3Z" />
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
    <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" />
  </svg>
);

const OPTIONS: { value: Locale; code: string; label: string }[] = [
  { value: "ko", code: "KR", label: "한국어" },
  { value: "en", code: "EN", label: "English" },
];

/**
 * OPGG류 언어 선택 UI를 참고한 호버 드롭다운(사용자 제공 레퍼런스
 * 이미지). 마우스를 올리면(group-hover) 바로 목록이 펼쳐지도록 순수
 * CSS로 처리하고, 키보드 포커스가 들어와도 같은 방식(group-focus-within)
 * 으로 펼쳐지게 해 탭 이동만으로도 접근 가능하게 한다.
 */
export function LocaleToggle({ locale }: { locale: Locale }) {
  const [isPending, startTransition] = useTransition();
  const current = OPTIONS.find((o) => o.value === locale) ?? OPTIONS[0];

  function handleSelect(next: Locale) {
    if (next === locale || isPending) return;
    startTransition(() => {
      void setLocale(next);
    });
  }

  return (
    <div className="group relative">
      <button
        type="button"
        title="Language"
        className="flex h-8 items-center gap-1 rounded-md px-1.5 text-stone-400 transition-colors hover:bg-stone-800 hover:text-stone-100"
      >
        <GlobeIcon />
        <span className="text-xs font-medium">{current.code}</span>
      </button>

      <div
        role="listbox"
        aria-label="Language"
        className="invisible absolute right-0 top-full z-20 mt-1 w-32 rounded-md border border-stone-700 bg-stone-950 p-1 opacity-0 shadow-lg shadow-black/40 transition-opacity delay-150 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:delay-0 group-hover:visible group-hover:opacity-100 group-hover:delay-0"
      >
        {OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="option"
            aria-selected={option.value === locale}
            disabled={isPending}
            onClick={() => handleSelect(option.value)}
            className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm text-stone-300 transition-colors hover:bg-stone-800 hover:text-stone-100 disabled:cursor-not-allowed"
          >
            {option.label}
            {option.value === locale && (
              <span className="text-amber-500">
                <CheckIcon />
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
