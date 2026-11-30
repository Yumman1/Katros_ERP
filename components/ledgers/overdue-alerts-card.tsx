"use client";

import {useState} from "react";
import { AlertTriangle } from "lucide-react";
import { trpc } from "@/lib/trpc/client";


const pkrFormat = new Intl.NumberFormat("en-PK");

const MAX_ROWS = 6;

/**
 * Overdue ledger-debit alerts — shared by the finance, CEO, trader and
 * execution dashboards. Self-fetching; renders nothing when there are no
 * overdue entries.
 */
export function OverdueAlertsCard({ title }: { title?: string }): JSX.Element | null {
  const [expanded,setExpanded]=useState(false);
  const { data: alerts } = trpc.policy.overdueLedgerAlerts.useQuery(undefined, {
    refetchInterval: 60_000,
    retry: false,
  });

  if (!alerts?.length) return null;

  const groups = new Map<string, typeof alerts>();
  alerts.forEach((alert, index) => {
    const key = JSON.stringify([alert.ledgerAccountId, alert.side, alert.tradeRef ?? index]);
    const group = groups.get(key);
    if (group) group.push(alert);
    else groups.set(key, [alert]);
  });
  const ranked = [...groups.entries()].map(([key, entries]) => {
    const first = entries.reduce((a, b) => b.overdueDays > a.overdueDays ? b : a);
    const total = entries.reduce((sum, entry) => sum + entry.amountPkr, 0);
    return { key, first, total, entries };
  }).sort((a,b) => b.first.overdueDays - a.first.overdueDays || b.total - a.total);

  return <section className="exec-panel space-y-3">
    <header className="flex items-center gap-3">
      <AlertTriangle aria-hidden="true" className="h-5 w-5 text-warning" />
      <h2 className="flex-1 text-base font-semibold">{title ?? "Overdue ledger entries"}</h2>
      <span className="text-xs text-muted-foreground">{alerts.length} entries</span>
    </header>
    <div className="divide-y divide-border rounded-lg border border-border">
      {(expanded ? ranked : ranked.slice(0, MAX_ROWS)).map(({key, first, total, entries}) => {
        const status = first.elapsedDays != null && !first.dueDate ? "Credit period unspecified"
          : first.overdueDays > 0 ? `${first.overdueDays} days overdue`
          : first.overdueDays === 0 ? "Due today" : `Due in ${-first.overdueDays} days`;
        return <details key={key}>
          <summary className="cursor-pointer px-4 py-3 focus-visible:outline focus-visible:outline-2">
            <span className="inline-flex w-[95%] flex-wrap items-center justify-between gap-x-5 gap-y-2 align-middle">
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{first.counterpartyName}</span>
                <span className="text-xs text-muted-foreground">{first.tradeRef ?? first.ledgerAccountId} · {entries.length} {entries.length === 1 ? "entry" : "entries"}</span>
              </span>
              <span className="flex flex-wrap items-center gap-3">
                <span className="text-right"><span className="block text-sm font-semibold tabular-nums">PKR {pkrFormat.format(total)}</span><span className="text-xs text-muted-foreground">{first.side === "SELL" ? "Receivable" : "Payable"}</span></span>
                <span className="rounded-md border border-border px-2 py-1 text-xs font-medium">{status}</span>
              </span>
            </span>
          </summary>
          <div className="mx-4 mb-3 rounded-md bg-muted/40 p-3 text-xs">
            {first.elapsedDays != null && <p className="mb-2 text-muted-foreground">{first.elapsedDays} days since first dispatch</p>}
            <ul className="max-h-56 divide-y divide-border overflow-y-auto">{entries.map((entry,i) =>
              <li key={i} className="flex justify-between gap-3 py-2"><span>{entry.sourceRef ?? entry.ledgerAccountId}</span><span className="tabular-nums">PKR {pkrFormat.format(entry.amountPkr)}</span></li>
            )}</ul>
          </div>
        </details>;
      })}
    </div>
    {ranked.length > MAX_ROWS && <button type="button" className="rounded-md border border-border px-3 py-1.5 text-xs font-medium" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Show fewer" : `Show ${ranked.length - MAX_ROWS} more groups`}</button>}
  </section>;
}
