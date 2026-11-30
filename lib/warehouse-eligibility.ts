import { usesSesameWorkflow } from "./sesame";
const pkeWarehouses = new Set([
  "ammar warehouse",
  "danyal 2 warehouse",
  "danyal 3 warehouse",
  "gareeb sons warehouse",
  "solver warehouse",
]);

/** Known desk allocations. Shared warehouses remain available to both commodities. */
export function warehouseAllowedForCommodity(name: string, code?: string | null) {
  if (code?.trim().toUpperCase() === "PKE") return pkeWarehouses.has(name.trim().toLowerCase());
  if (code?.toUpperCase() === "CORN" && /^(silver\s+wh|ma\s+oil)$/i.test(name.trim())) return false;
  return !(usesSesameWorkflow(code) && /^faqir(?:\s+warehouse)?$/i.test(name.trim()));
}
