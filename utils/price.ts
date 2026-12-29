/** Montant en nombre, ou null s'il n'est pas exploitable. L'API renvoie parfois le prix en texte. */
export function parsePrice(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const amount = typeof value === "number" ? value : Number(String(value).replace(",", "."));
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

/** Un événement est payant dès que son prix est strictement positif. */
export function isPaid(value: unknown): boolean {
  const amount = parsePrice(value);
  return amount !== null && amount > 0;
}

/** « 15 € », « 12,50 € ». */
export function formatAmount(amount: number): string {
  const text = Number.isInteger(amount) ? String(amount) : amount.toFixed(2).replace(".", ",");
  return `${text} €`;
}

/** Prix affiché d'un événement : « Gratuit », « 15 € » ou « Non précisé ». */
export function formatPrice(value: unknown): string {
  const amount = parsePrice(value);
  if (amount === null) return "Non précisé";
  return amount === 0 ? "Gratuit" : formatAmount(amount);
}
