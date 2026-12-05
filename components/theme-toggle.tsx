"use client";

import { useEffect, useId, useRef, useState } from "react";

type ThemePreference = "system" | "light" | "dark";

const STORAGE_KEY = "boarddays:theme";

/**
 * 저장된 선호(system/light/dark)로부터 실제 DOM에 적용할 테마(light/dark)를
 * 계산한다. "system"이면 그 순간의 OS 설정을 읽어 즉시 light/dark로
 * 치환한다 — <html data-theme>에는 "system"이라는 값 자체가 올라가지
 * 않는다(CSS가 light/dark 두 경우만 신경 쓰면 되게 단순화).
 */
function resolveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference === "system") {
    return window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }
  return preference;
}

function applyTheme(preference: ThemePreference) {
  document.documentElement.setAttribute("data-theme", resolveTheme(preference));
}

function readStoredPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    // 저장소 접근 실패(프라이빗 모드 등)는 기본값(system)으로 처리한다.
  }
  return "system";
}

const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
    <circle cx="12" cy="12" r="4" />
    <path
      strokeLinecap="round"
      d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
    />
  </svg>
);

const MoonIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />
  </svg>
);

const MonitorIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
    <rect x="3" y="4" width="18" height="12" rx="1.5" />
    <path strokeLinecap="round" d="M8 20h8M12 16v4" />
  </svg>
);

export function ThemeToggle({
  dict,
}: {
  dict: {
    system: string;
    light: string;
    dark: string;
    label: string;
  };
}) {
  const [open, setOpen] = useState(false);
  // 마운트 전(서버 렌더/첫 페인트)에는 어느 쪽인지 알 수 없으므로 null로
  // 두고, 레이아웃의 인라인 스크립트가 이미 <html data-theme>을 정해 둔
  // 값을 읽어 하이드레이션 직후 맞춰 넣는다 — 서버와 클라이언트 렌더
  // 결과가 달라지는 hydration mismatch를 피한다.
  const [preference, setPreference] = useState<ThemePreference | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreference(readStoredPreference());
  }, []);

  useEffect(() => {
    if (preference === null) return;
    applyTheme(preference);
    try {
      window.localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // 저장 실패는 조용히 무시한다(다음 방문 시 system으로 되돌아갈 뿐).
    }

    if (preference !== "system") return;
    // system을 선택한 동안에는 OS 설정이 바뀌는 즉시 반영한다.
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const handleChange = () => applyTheme("system");
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [preference]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const effective = preference ? resolveTheme(preference) : "dark";
  const options: { value: ThemePreference; label: string; icon: React.ReactNode }[] = [
    { value: "system", label: dict.system, icon: <MonitorIcon /> },
    { value: "light", label: dict.light, icon: <SunIcon /> },
    { value: "dark", label: dict.dark, icon: <MoonIcon /> },
  ];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        title={dict.label}
        className="flex h-8 w-8 items-center justify-center rounded-md text-stone-400 transition-colors hover:bg-stone-800 hover:text-stone-100"
      >
        {effective === "light" ? <SunIcon /> : <MoonIcon />}
        <span className="sr-only">{dict.label}</span>
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={dict.label}
          className="absolute right-0 top-full z-20 mt-2 w-40 rounded-md border border-stone-700 bg-stone-950 p-1 shadow-lg shadow-black/40"
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={preference === option.value}
              onClick={() => {
                setPreference(option.value);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-stone-300 transition-colors hover:bg-stone-800 hover:text-stone-100"
            >
              <span className="text-stone-400">{option.icon}</span>
              <span className="flex-1">{option.label}</span>
              {preference === option.value && (
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-amber-500">
                  <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
