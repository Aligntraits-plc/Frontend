import { useRef } from "react";

/*
  The value is up to 6 characters, a space for each blank box; it is complete when it
  matches /^\d{6}$/.
  Six boxes for an emailed code (sign up, 8 Dec 2026). Typing moves to the next box,
  Backspace goes back, and pasting the whole code fills every box. The first box carries
  autoComplete="one-time-code" so phones can offer the code from the email.
*/
export default function CodeBoxes({ value, onChange, invalid, disabled }: { value: string; onChange: (code: string) => void; invalid?: boolean; disabled?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  // A blank box is kept as a space, so clearing one box never shifts the others.
  const digits = Array.from({ length: 6 }, (_, i) => (value[i] && value[i] !== " " ? value[i] : ""));
  const join = (list: string[]) => list.map((d) => d || " ").join("").trimEnd();

  const setAt = (i: number, d: string) => {
    const next = digits.slice();
    next[i] = d;
    onChange(join(next));
  };
  const fill = (raw: string, from: number) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) return;
    const next = digits.slice();
    for (let k = 0; k < clean.length && from + k < 6; k++) next[from + k] = clean[k];
    onChange(join(next));
    refs.current[Math.min(from + clean.length, 5)]?.focus();
  };

  return (
    <div role="group" aria-label="6 digit code" className="flex justify-between gap-2">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1}`}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          value={d}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            if (v.length > 1) return fill(v, i);
            setAt(i, v);
            if (v && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d && i > 0) refs.current[i - 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            fill(e.clipboardData.getData("text"), i);
          }}
          className={`w-12 min-w-0 flex-1 max-w-[48px] h-14 box-border rounded-xl bg-white text-center text-2xl font-semibold text-[#101828] shadow-sm outline-none ${
            invalid ? "border-2 border-[#D92D20]" : "border border-[#D0D5DD] focus:border-2 focus:border-[#004085]"
          }`}
        />
      ))}
    </div>
  );
}
