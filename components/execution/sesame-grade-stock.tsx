"use client";
import { formatDisplayNumber, formatDisplayFixed } from "@/lib/formatters/numbers";
import { trpc } from "@/lib/trpc/client";
import { useExecutionCommodityDesk } from "./commodity-desk-provider";
import { usesSesameWorkflow, SESAME_TYPES } from "@/lib/sesame";
export function warehouseLabel(name: string) {
  if (!name.startsWith("Port: ")) return name;
  const [port, vessel] = name.slice(6).replace(/\s*\[[^\]]+\]$/, "").split("·").map(part => part.trim());
  return [port || "Port", vessel].filter(Boolean).join(" · ");
}
const qty = (value: number) => formatDisplayNumber(value, "en-PK", { maximumFractionDigits: 3 });
export function SesameGradeStock() {
  const {active,entity} = useExecutionCommodityDesk();
  const enabled = usesSesameWorkflow(active.code) && entity !== "FZCO";
  return enabled ? <SesameGradeStockView commodityCode={active.code}/> : null;
}
export function SesameGradeStockView({commodityCode}: {commodityCode:string}) {
  if (commodityCode === "PKE") return <PkeWarehouseStock />;
  return <SesameWarehouseGrades commodityCode={commodityCode} />;
}

function PkeWarehouseStock() {
  const {data,error,isLoading} = trpc.sesameExecution.book.useQuery({ commodityCode: "PKE" }, { refetchInterval: 30000 });
  return <section className="kastros-card my-4 p-4 space-y-3">
    <h2 className="font-semibold">PKE stock by warehouse (MT)</h2>
    {isLoading && <p>Loading warehouse stock…</p>}
    {error && <p role="alert">{error.message}</p>}
    <div className="overflow-x-auto"><table className="w-full text-sm">
      <thead><tr>{["Warehouse","Total stock","Open sale / booked","Free to sell"].map(label =>
        <th key={label} className="p-2 text-left">{label}</th>)}</tr></thead>
      <tbody>{data?.warehouses.map(w => <tr key={w.name} className="border-t border-border">
        <td className="p-2">{warehouseLabel(w.name)}</td><td className="p-2 font-semibold">{qty(w.quantityMt)}</td>
        <td className="p-2">{qty(w.bookedMt)}</td><td className="p-2">{qty(w.freeToSellMt)}</td>
      </tr>)}</tbody>
    </table></div>
  </section>;
}

function SesameWarehouseGrades({commodityCode}: {commodityCode:string}) {
  const {data,error,isLoading} = trpc.sesameExecution.grades.useQuery({commodityCode},{refetchInterval:30000});
  const book = trpc.sesameExecution.book.useQuery({ commodityCode }, { refetchInterval: 30_000 });
  const booked = (name: string) => book.data?.warehouses.find((w) => w.name === name);
  return <section className="kastros-card my-4 p-4 space-y-3"><h2 className="font-semibold">{commodityCode} stock by warehouse (MT)</h2>
    {isLoading && <p>Loading grade inventory…</p>}
    {error && <p role="alert">{error.message}</p>}<div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{["Warehouse",...SESAME_TYPES,"Unassigned","Locked in processing","Total stock","Open sale / booked","Free to sell"].map(h=><th className="p-2 text-left" key={h}>{h}</th>)}</tr></thead><tbody>{data?.map(w=>{const row=booked(w.name);return <tr key={w.name} className="border-t border-border"><td className="p-2">{warehouseLabel(w.name)}</td>{SESAME_TYPES.map(g=><td className="p-2" key={g}>{formatDisplayNumber(w.grades[g], "en-PK", {maximumFractionDigits:3})}</td>)}<td className="p-2">{formatDisplayFixed(w.unclassifiedMt, 3)}</td><td className="p-2">{formatDisplayFixed(w.processingReservedMt, 3)}</td><td className="p-2 font-semibold">{formatDisplayFixed(w.sesameStockMt, 3)}</td><td className="p-2">{row ? qty(row.bookedMt) : "—"}</td><td className="p-2">{row ? qty(row.freeToSellMt) : "—"}</td></tr>;})}</tbody></table></div>
  </section>;
}
