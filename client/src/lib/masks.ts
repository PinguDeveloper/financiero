/** Digite só números: 123456 vira 1.234,56. */
export function maskMoney(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 13);
  if (!digits) return "";
  return (Number(digits) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
}

export const maskQuantity = (value: string) => value.replace(/[^\d.,]/g, "");

export const maskTicker = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
