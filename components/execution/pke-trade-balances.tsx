"use client";
import {useQuery} from '@tanstack/react-query';
type Balance={tradeRef:string;counterparty:string;currency:string;amount:number;paid:number;pending:number;remaining:number};
export function PkeTradeBalances(){
 const query=useQuery<{balances:Balance[]}>({queryKey:['pke-port'],queryFn:async()=>{const r=await fetch('/api/pke-port');const d=await r.json();if(!r.ok)throw new Error(d.error);return d;}});
 const headers = ['Trade','Counterparty','Currency','Contract value','Paid / received','Pending','Remaining'];
 return <details className="kastros-card shrink-0 overflow-hidden">
   <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">View trade balances</summary>
   <header className="border-t border-border px-4 py-3">
     <p className="text-sm text-muted-foreground">Paid / received includes approved vouchers. Pending vouchers are shown separately.</p>
   </header>
   {query.error && <p role="alert" className="p-4">{query.error.message}</p>}
   {query.isLoading && <p className="p-4 text-sm">Loading trade balances…</p>}
   {query.data && (query.data.balances.length ? <div className="max-h-96 overflow-auto" tabIndex={0} aria-label="PKE trade balances">
     <table className="w-full text-sm">
       <thead className="sticky top-0 bg-card"><tr>{headers.map((h,i)=><th scope="col" key={h} className={`border-b border-border px-4 py-2 whitespace-nowrap ${i>=3?'text-right':'text-left'}`}>{h}</th>)}</tr></thead>
       <tbody className="divide-y divide-border">{query.data.balances.map(b=><tr key={b.tradeRef}>
         <td className="whitespace-nowrap px-4 py-2 font-medium">{b.tradeRef}</td><td className="px-4 py-2">{b.counterparty}</td><td className="px-4 py-2">{b.currency}</td>
         {[b.amount,b.paid,b.pending,b.remaining].map((v,i)=><td key={i} className="whitespace-nowrap px-4 py-2 text-right tabular-nums">{v.toLocaleString('en-PK')}</td>)}
       </tr>)}</tbody>
     </table></div> : <p className="p-4 text-sm text-muted-foreground">No PKE trade balances yet.</p>)}
 </details>;
}
