import type { PricedComponent } from "@/lib/types";
import { getComponent } from "@/data/components";
import { getBoard } from "@/data/boards";
import type { CircuitComposition } from "@/lib/circuit";

/**
 * Parts sourcing interface.
 *
 * The MVP ships a DEMO CATALOG with honest provenance labels. A live Qatar
 * search adapter (Serper/Tavily/Brave) can be slotted in behind `priceParts`
 * later; until then every price is clearly marked `demo-catalog` and never
 * presented as a live retailer price.
 */

export type PricingProvenance = "demo-catalog" | "cached" | "live";

interface CountedPart {
  componentId: string;
  quantity: number;
}

/** Quantities: signal parts as placed + structural parts + resistors + board. */
export function billOfMaterials(comp: CircuitComposition): CountedPart[] {
  const counts = new Map<string, number>();
  const add = (id: string, q = 1) => counts.set(id, (counts.get(id) ?? 0) + q);

  add(comp.board.id); // board (priced from board registry, see priceParts)
  for (const p of comp.placed) add(p.component.id);
  for (const s of comp.structural) add(s.id);
  // one 220Ω / 10kΩ resistor per resistor node — folded into a generic line
  const resistorCount = comp.graph.resistors.length;
  if (resistorCount > 0) add("__resistors__", resistorCount);

  return [...counts.entries()].map(([componentId, quantity]) => ({
    componentId,
    quantity,
  }));
}

export function priceParts(
  comp: CircuitComposition,
  provenance: PricingProvenance = "demo-catalog",
): PricedComponent[] {
  const bom = billOfMaterials(comp);
  const fetchedAt = provenance === "demo-catalog" ? null : Date.now();

  return bom.map(({ componentId, quantity }) => {
    if (componentId === "__resistors__") {
      return {
        componentId,
        name: "Resistors (220 Ω / 10 kΩ)",
        quantity,
        unitPriceQar: 1,
        source: provenance,
        retailer: null,
        productUrl: null,
        fetchedAt,
        substitutes: [],
      };
    }

    const board = getBoard(componentId);
    if (board) {
      return {
        componentId,
        name: board.name,
        quantity,
        unitPriceQar: board.priceQar,
        source: provenance,
        retailer: null,
        productUrl: null,
        fetchedAt,
        substitutes: [],
      };
    }

    const c = getComponent(componentId);
    return {
      componentId,
      name: c?.name ?? componentId,
      quantity,
      unitPriceQar: c?.priceQar ?? 0,
      source: provenance,
      retailer: null,
      productUrl: null,
      fetchedAt,
      substitutes: c?.substitutes ?? [],
    };
  });
}

export function totalCost(priced: PricedComponent[]): number {
  return priced.reduce((s, p) => s + p.unitPriceQar * p.quantity, 0);
}

/** Honest label for a pricing source. */
export function pricingLabel(p: PricingProvenance): string {
  switch (p) {
    case "live":
      return "Live Qatar price";
    case "cached":
      return "Cached Qatar price";
    default:
      return "Demo catalog estimate";
  }
}
