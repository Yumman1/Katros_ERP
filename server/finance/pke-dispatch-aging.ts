import { prisma } from "@/server/db";

const dayMs = 86_400_000;
const pakistanDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year:"numeric", month:"2-digit", day:"2-digit" });

export function dispatchClock(first:Date|null, days:number|null, now=new Date()) {
  if (!first) return { elapsed:null, due:null, overdue:null };
  const start = Date.parse(pakistanDate.format(first));
  const elapsed = Math.floor((Date.parse(pakistanDate.format(now))-start)/dayMs);
  return { elapsed, due:days==null?null:new Date(start+days*dayMs), overdue:days==null?null:elapsed-days };
}

export async function pkeDispatchClocks(refs:(string|null)[]){
  const tradeRefs=[...new Set(refs.filter((r):r is string=>!!r))];
  const clocks=new Map<string,ReturnType<typeof dispatchClock>>();
  if(!tradeRefs.length)return clocks;
  const trades=await prisma.trade.findMany({where:{tradeRef:{in:tradeRefs},direction:"SELL",commodity:{code:"PKE"},paymentType:{in:["CREDIT","CREDIT_30"]}},select:{tradeRef:true,paymentType:true,paymentTerms:true,tradeParams:true}});
  if(!trades.length)return clocks;
  const released=await prisma.outboundDispatch.groupBy({by:["tradeRef"],where:{tradeRef:{in:trades.map(t=>t.tradeRef)},status:"RELEASED"},_min:{dispatchDate:true}});
  const first=new Map(released.map(r=>[r.tradeRef,r._min.dispatchDate]));
  for(const t of trades){
    const params=t.tradeParams as Record<string,unknown>|null;
    const days=Number(params?.creditDays)||Number(t.paymentTerms?.match(/(\d+)\s*days?\b/i)?.[1])||(t.paymentType==="CREDIT_30"?30:null);
    clocks.set(t.tradeRef,dispatchClock(first.get(t.tradeRef)??null,days));
  }
  return clocks;
}
