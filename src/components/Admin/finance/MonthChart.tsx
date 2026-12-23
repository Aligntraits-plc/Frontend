import { useEffect, useRef, useState } from "react";
import type { Overview } from "../../../services/adminFinance";
import { naira } from "./shared";

/* Money in by month, stacked by who paid. The three colours were checked for colour blindness on
   white; every figure is also in the tooltip and in the table that screen readers get. */

export const PARTS = [
  { key: "students", label: "Student plans", color: "#0062CC" },
  { key: "schools", label: "School seats", color: "#E0A100" },
  { key: "universities", label: "University plans", color: "#0E9F9A" },
] as const;

const short = (n: number) => (n === 0 ? "0" : n >= 1e6 ? `₦${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `₦${Math.round(n / 1e3)}K` : `₦${Math.round(n)}`);
/** A round top for the axis, in four equal steps. */
function topOf(max: number) {
  if (max <= 0) return 4000;
  const step = max / 4;
  const size = 10 ** Math.floor(Math.log10(step));
  return 4 * size * ([1, 2, 2.5, 5, 10].find((m) => m * size >= step) || 10);
}

export default function MonthChart({ months }: { months: Overview["months"] }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [on, setOn] = useState<number | null>(null);
  useEffect(() => {
    if (!box.current) return;
    const see = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    see.observe(box.current);
    return () => see.disconnect();
  }, []);

  const h = w < 480 ? 210 : 250;
  const left = 50;
  const top = 24;
  const base = h - 28;
  const totals = months.map((m) => m.students + m.schools + m.universities);
  const max = topOf(Math.max(...totals));
  const y = (v: number) => base - ((base - top) * v) / max;
  const slot = (w - left) / months.length;
  const bar = Math.min(24, slot * 0.6);
  const tip = on === null ? null : { x: Math.min(Math.max(left + slot * (on + 0.5), 95), Math.max(95, w - 95)), m: months[on], total: totals[on] };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-x-[18px] gap-y-2 text-[13px] text-[#475467]">
        {PARTS.map((p) => (
          <span key={p.key} className="inline-flex items-center gap-[7px]">
            <span className="h-[10px] w-[10px] rounded-[3px]" style={{ background: p.color }} aria-hidden="true" />
            {p.label}
          </span>
        ))}
      </div>
      <div ref={box} className="relative" onMouseLeave={() => setOn(null)}>
        {w > 0 && (
          <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => {
              const v = (max / 4) * i;
              return (
                <g key={i}>
                  <line x1={left} x2={w} y1={y(v)} y2={y(v)} stroke={i ? "#F2F4F7" : "#D0D5DD"} />
                  <text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#667085">
                    {short(v)}
                  </text>
                </g>
              );
            })}
            {months.map((m, i) => {
              const cx = left + slot * (i + 0.5);
              const parts = PARTS.filter((p) => m[p.key] > 0);
              let from = base;
              return (
                <g key={m.month} opacity={on === null || on === i ? 1 : 0.45}>
                  {parts.map((p, j) => {
                    const size = base - y(m[p.key]);
                    const last = j === parts.length - 1;
                    const y1 = from - size + (last ? 0 : Math.min(2, size / 2));
                    const r = last ? Math.min(4, size) : 0;
                    const [xl, xr] = [cx - bar / 2, cx + bar / 2];
                    const d = `M${xl} ${from}V${y1 + r}Q${xl} ${y1} ${xl + r} ${y1}H${xr - r}Q${xr} ${y1} ${xr} ${y1 + r}V${from}Z`;
                    from -= size;
                    return <path key={p.key} d={d} fill={p.color} />;
                  })}
                  <text x={cx} y={base + 19} textAnchor="middle" fontSize="12" fill="#475467">
                    {m.label}
                  </text>
                  {i === months.length - 1 && totals[i] > 0 && (
                    <text x={cx} y={y(totals[i]) - 8} textAnchor="middle" fontSize="13" fontWeight="600" fill="#101828">
                      {short(totals[i])}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
        {w > 0 &&
          months.map((m, i) => (
            <button
              key={m.month}
              type="button"
              className="absolute top-0 h-full cursor-default rounded-md bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-[#004085]/40"
              style={{ left: left + slot * i, width: slot }}
              onMouseEnter={() => setOn(i)}
              onFocus={() => setOn(i)}
              onBlur={() => setOn(null)}
              onClick={() => setOn(i)}
              aria-label={`${m.label}: ${naira(totals[i])}. Student plans ${naira(m.students)}, school seats ${naira(m.schools)}, university plans ${naira(m.universities)}.`}
            />
          ))}
        {tip && (
          <div className="pointer-events-none absolute top-0 z-10 w-[190px] -translate-x-1/2 rounded-lg border border-[#EAECF0] bg-white px-3 py-2.5 text-[13px] shadow-lg" style={{ left: tip.x }} aria-hidden="true">
            <p className="m-0 mb-1.5 flex justify-between font-semibold text-[#101828]">
              <span>{tip.m.label}</span>
              <span>{naira(tip.total)}</span>
            </p>
            {PARTS.map((p) => (
              <p key={p.key} className="m-0 flex items-center justify-between gap-2 leading-[20px] text-[#475467]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px]" style={{ background: p.color }} />
                  {p.label}
                </span>
                <span>{naira(tip.m[p.key])}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
