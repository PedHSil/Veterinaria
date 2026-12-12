import type { Request } from "express";

/**
 * Valores em dinheiro so pro ADMIN. A tela da visita ja nao mostra valores
 * (pedido da clinica), mas a API continuava mandando precos/valores pro
 * VETERINARIO - bastava abrir o DevTools do navegador pra ver. Aqui a
 * resposta sai sem esses campos pra quem nao e ADMIN.
 *
 * O servidor ja ignora valores mandados por um VETERINARIO ao salvar (ver
 * PUT /visits/:id/attendance/:animalId), entao esconder na leitura nao muda
 * o que fica gravado.
 */
export function canSeeValues(req: Request): boolean {
  return req.user?.role === "ADMIN";
}

export function hideInventoryPrices<T extends { purchasePrice: string; salePrice: string }>(item: T): T {
  return { ...item, purchasePrice: "", salePrice: "" };
}

export function hideCatalogPrice<T extends { price: string }>(item: T): T {
  return { ...item, price: "" };
}

type AttendanceLike = {
  services: ({ value: string | null; installments: { amount: string }[] } & Record<string, unknown>)[];
  supplies: ({ inventoryItemId: string | null; unitCost: string; clientPrice: string } & Record<string, unknown>)[];
};

export function hideAttendanceValues<T extends AttendanceLike>(attendance: T): T {
  return {
    ...attendance,
    services: attendance.services.map((service) => ({
      ...service,
      value: null,
      installments: service.installments.map((installment) => ({ ...installment, amount: "" })),
    })),
    // Insumo avulso: o custo foi digitado por quem lancou e volta no
    // proximo salvamento (o servidor usa o que vier) - por isso fica. Insumo
    // do estoque: o preco vem do cadastro, entao some da resposta.
    supplies: attendance.supplies.map((supply) =>
      supply.inventoryItemId ? { ...supply, unitCost: "", clientPrice: "" } : supply,
    ),
  };
}
