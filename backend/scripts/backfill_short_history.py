"""One-off: Nifty 500 companies whose stored prices start late get their older history from Yahoo.
Only days before a company's first stored day are added; nothing already stored is changed.
A company is skipped when Yahoo's prices don't line up with ours on the days both have
(that means a split or bonus is adjusted differently, and joining them would fake a jump).
Run: python scripts/backfill_short_history.py [START=2021-01-01] [--dry]"""
import asyncio
import os
import sys
from datetime import date, timedelta
from statistics import median

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import pandas as pd
from sqlalchemy import text

from app.core.database import async_session
from app.services.data_service import fetch_prices_yfinance

LATE = date(2026, 1, 1)  # a first stored day after this counts as "short history"
INSERT = text("""
    insert into daily_prices (stock_id, date, open, high, low, close, adj_close, volume, dividends, stock_splits)
    values (:stock_id, :date, :open, :high, :low, :close, :adj_close, :volume, :dividends, :stock_splits)
    on conflict (stock_id, date) do nothing""")


def seam_ratio(yahoo: dict, ours: dict) -> float | None:
    """Median of Yahoo close / our close on days both have; 1.0 means they line up."""
    both = [yahoo[d] / ours[d] for d in yahoo.keys() & ours.keys() if ours[d]]
    return median(both) if both else None


assert seam_ratio({1: 100.0, 2: 102.0, 3: 50.0}, {1: 100.0, 2: 102.0, 4: 9.0}) == 1.0
assert seam_ratio({1: 50.0}, {1: 100.0}) == 0.5 and seam_ratio({1: 5.0}, {2: 5.0}) is None


async def main(start: str, dry: bool):
    async with async_session() as db:
        short = (await db.execute(text("""
            select s.id, s.ticker, min(p.date) from stocks s join daily_prices p on p.stock_id = s.id
            where s.is_index_member group by s.id, s.ticker having min(p.date) > :late order by s.ticker"""), {"late": LATE})).all()
        print(f"{len(short)} companies with history starting after {LATE}", flush=True)
        added, skipped = 0, []
        for stock_id, ticker, first in short:
            overlap_end = first + timedelta(days=14)
            ours = dict((await db.execute(text("select date, close from daily_prices where stock_id = :i and date < :e"), {"i": stock_id, "e": overlap_end})).all())
            df = await asyncio.to_thread(fetch_prices_yfinance, ticker, start, overlap_end.isoformat())
            await asyncio.sleep(0.5)
            if df.empty:
                skipped.append(f"{ticker}: Yahoo returned nothing")
                continue
            df["date"] = pd.to_datetime(df["date"].astype(str).str[:10]).dt.date
            df = df[df["close"].notna() & (df["close"] > 0)]
            ratio = seam_ratio(dict(zip(df["date"], df["close"].astype(float))), {d: float(c) for d, c in ours.items()})
            if ratio is None or abs(ratio - 1) > 0.02:
                skipped.append(f"{ticker}: Yahoo/ours on shared days = {ratio}")
                continue
            old = df[df["date"] < first]
            rows = [{
                "stock_id": stock_id, "date": r.date, "open": float(r.open), "high": float(r.high), "low": float(r.low),
                "close": float(r.close), "adj_close": float(r.adj_close or r.close), "volume": int(r.volume or 0),
                "dividends": float(r.dividends or 0), "stock_splits": float(r.stock_splits or 0),
            } for r in old.itertuples()]
            if rows and not dry:
                await db.execute(INSERT, rows)
                await db.commit()
            added += len(rows)
            print(f"{ticker}: {len(rows)} days from {old['date'].min() if rows else '-'} (seam {ratio:.3f})", flush=True)
        print(f"\n{'would add' if dry else 'added'} {added} days for {len(short) - len(skipped)} companies; skipped {len(skipped)}:")
        print("\n".join(skipped))


args = [a for a in sys.argv[1:] if a != "--dry"]
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
asyncio.run(main(args[0] if args else "2021-01-01", "--dry" in sys.argv))
