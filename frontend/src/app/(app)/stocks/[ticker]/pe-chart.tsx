// P/E each month against its own low, middle and high. Server-rendered SVG: no chart library needed for one line.
export function PeChart({ series, low, mid, high, width: W }: { series: { date: string; pe: number }[]; low: number; mid: number; high: number; width: number }) {
  // drawn at the width it is shown at (one per screen size), so labels stay readable
  const H = Math.round(W * 0.36), padL = 34, padB = 22;
  const top = high * 1.08, bottom = Math.max(0, low * 0.9);
  const x = (i: number) => padL + (i / (series.length - 1)) * (W - padL - 8);
  const y = (v: number) => 6 + (1 - (v - bottom) / (top - bottom)) * (H - padB - 6);
  const d = series.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.pe).toFixed(1)}`).join("");
  const last = series[series.length - 1];
  const yearTicks = series.map((p, i) => ({ i, year: p.date.slice(0, 4) })).filter((t, k, all) => k === 0 || t.year !== all[k - 1].year).slice(1)
    .filter((t, k, all) => W >= 500 || all.length <= 5 || k % 2 === 0); // fewer year labels when narrow
  const guide = (v: number, label: string, dash: string) => (
    <g>
      <line x1={padL} x2={W - 8} y1={y(v)} y2={y(v)} className="stroke-slate-300" strokeDasharray={dash} vectorEffect="non-scaling-stroke" />
      <text x={padL - 4} y={y(v) + 3} textAnchor="end" className="fill-slate-400 text-[11px]">{v.toFixed(0)}</text>
      <text x={W - 10} y={y(v) - 3} textAnchor="end" className="fill-slate-400 text-[11px]">{label}</text>
    </g>
  );
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img"
        aria-label={`P/E each month: now ${last.pe.toFixed(0)}, low ${low.toFixed(0)}, middle ${mid.toFixed(0)}, high ${high.toFixed(0)}`}>
        {guide(high, "high", "2 4")}
        {guide(mid, "middle", "6 4")}
        {guide(low, "low", "2 4")}
        <path d={d} fill="none" strokeWidth="2" strokeLinejoin="round" className="stroke-indigo-600" vectorEffect="non-scaling-stroke" />
        <circle cx={x(series.length - 1)} cy={y(last.pe)} r="4" className="fill-indigo-600" />
        {yearTicks.map((t) => <text key={t.year} x={x(t.i)} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[11px]">{t.year}</text>)}
      </svg>
    </figure>
  );
}
