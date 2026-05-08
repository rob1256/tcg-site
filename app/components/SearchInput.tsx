"use client";

interface Props {
  value: string;
  onChange: (v: string) => void;
}

export default function SearchInput({ value, onChange }: Props) {
  return (
    <div className="relative flex items-center">
      <svg
        className="absolute left-3 text-slate-400 pointer-events-none"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M21 21l-4.3-4.3" />
      </svg>
      <input
        type="search"
        className="w-full pl-9 pr-8 py-2 rounded-md bg-slate-900 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-slate-500 transition-colors"
        placeholder="Search cards…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
