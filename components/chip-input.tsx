"use client";

import { useState, type KeyboardEvent } from "react";
import { X, Plus } from "lucide-react";

interface ChipInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  id?: string;
}

/**
 * Tag/chip input. Exposes a comma-separated string API (value/onChange) so it
 * drops into existing form state without restructuring. Internally it manages
 * chips; pressing Enter or comma commits the current text as a chip.
 */
export function ChipInput({ value, onChange, placeholder, id }: ChipInputProps) {
  const items = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const [draft, setDraft] = useState("");

  function commit() {
    const trimmed = draft.trim().replace(/,+$/, "").trim();
    if (!trimmed) {
      setDraft("");
      return;
    }
    if (!items.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      onChange([...items, trimmed].join(", "));
    }
    setDraft("");
  }

  function remove(item: string) {
    onChange(items.filter((i) => i !== item).join(", "));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit();
    } else if (e.key === "Backspace" && draft === "" && items.length > 0) {
      remove(items[items.length - 1]);
    }
  }

  return (
    <div
      id={id}
      className="sl-input w-full px-3 py-2.5 flex flex-wrap items-center gap-2 min-h-[3.25rem]"
    >
      {items.map((item) => (
        <span
          key={item}
          className="inline-flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 text-zinc-200 px-2.5 py-1 text-xs font-mono"
        >
          {item}
          <button
            type="button"
            onClick={() => remove(item)}
            className="p-0.5 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
            aria-label={`Remove ${item}`}
          >
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={commit}
        placeholder={items.length === 0 ? placeholder : "Add another…"}
        className="flex-1 min-w-[8rem] bg-transparent outline-none text-foreground text-sm placeholder:text-muted-foreground/60 py-1"
      />
      {draft.trim() && (
        <button
          type="button"
          onClick={commit}
          className="shrink-0 rounded-none p-1 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
          aria-label="Add"
        >
          <Plus size={16} />
        </button>
      )}
    </div>
  );
}
