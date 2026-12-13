"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Building2, Check, ChevronDown, Laptop, Search, UserRound, X } from "lucide-react";
import styles from "./price-check.module.css";

export const profiles = [
  { value: "personal", label: "Personal", icon: UserRound },
  { value: "freelancer", label: "Freelancer", icon: Laptop },
  { value: "business", label: "Business", icon: Building2 },
] as const;

export function QuotePicker<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly { value: T; label: string; icon: typeof Laptop }[];
  value: T; onChange: (value: T) => void;
}) {
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const selected = Math.max(0, options.findIndex(item => item.value === value));
  const current = options[selected]!;
  const open = cursor !== null;
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!container.current?.contains(e.target as Node)) setCursor(null);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function pick(index: number) {
    setCursor(null);
    onChange(options[index]!.value);
  }
  return <div className={styles.quotePicker} ref={container}>
    <button type="button" role="combobox" aria-label={label} aria-expanded={open} aria-controls={open ? id : undefined}
      aria-activedescendant={open ? id + cursor : undefined} onBlur={() => setCursor(null)}
      onClick={() => setCursor(open ? null : selected)}
      onKeyDown={e => {
        if (e.key === "Escape") { setCursor(null); return; }
        if (e.key === "Tab") return;
        if (e.key === "ArrowDown") setCursor(open ? (cursor + 1) % options.length : selected);
        else if (e.key === "ArrowUp") setCursor(open ? (cursor + options.length - 1) % options.length : selected);
        else if (e.key === "Home") setCursor(0);
        else if (e.key === "End") setCursor(options.length - 1);
        else if (open && (e.key === "Enter" || e.key === " ")) pick(cursor);
        else return;
        e.preventDefault();
      }}>
      <current.icon aria-hidden />{current.label}<ChevronDown aria-hidden />
    </button>
    {open && <ul id={id} role="listbox" aria-label={label}>
      {options.map(({ value: key, label: name, icon: Icon }, index) =>
        <li key={key} id={id + index} role="option" aria-selected={value === key} data-active={index === cursor}
          onMouseDown={e => e.preventDefault()} onMouseEnter={() => setCursor(index)} onClick={() => pick(index)}>
          <Icon aria-hidden />{name}{value === key && <Check aria-hidden />}
        </li>)}
    </ul>}
  </div>;
}

export function ProviderSearch({ query, onChange }: { query: string; onChange: (text: string) => void }) {
  return <label className={styles.providerSearch}>
    <Search size={14} aria-hidden />
    {!query && <span className={styles.narrowSearch} aria-hidden>Search</span>}
    <input aria-label="Search providers" placeholder="Search providers" value={query} onChange={event => onChange(event.target.value)} />
    {query && <button type="button" aria-label="Clear provider search" onClick={() => onChange("")}><X size={13} /></button>}
  </label>;
}
