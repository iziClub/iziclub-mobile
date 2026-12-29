import type { PaymentStatus } from "@/services/payments.service";

/** Issue d'un passage par la page de paiement. */
export type CheckoutOutcome = "paid" | "pending" | "failed";

/** Traduit l'état d'un paiement renvoyé par l'API en issue pour l'écran. */
export function outcomeFromStatus(status: PaymentStatus | undefined): CheckoutOutcome {
  if (status === "paid") return "paid";
  if (status === "failed" || status === "expired") return "failed";
  return "pending";
}

/** Paiement d'une inscription acceptée, tel que renvoyé dans « Mes inscriptions ». */
export interface RegistrationPayment {
  /** not_required : rien à payer ; due : à payer ; paid : payée, inscription finalisée. */
  status: "not_required" | "due" | "paid";
  season: string;
  amount: number | null;
  paidAt: string | null;
}

/** Une inscription attend un paiement si le club l'a acceptée et que sa cotisation reste due. */
export function isPaymentDue(
  submission: { status?: string; payment?: RegistrationPayment | null } | null | undefined
): boolean {
  return submission?.status === "approved" && submission.payment?.status === "due";
}

/** Une inscription acceptée est finalisée quand elle est payée ou que le club n'a pas de tarif. */
export function isRegistrationFinalized(
  submission: { status?: string; payment?: RegistrationPayment | null } | null | undefined
): boolean {
  const paymentStatus = submission?.payment?.status;
  return submission?.status === "approved" && (paymentStatus === "paid" || paymentStatus === "not_required");
}

/** Lit le paiement passé en paramètre de navigation (JSON), sans jamais lever d'erreur. */
export function parseRegistrationPayment(raw: unknown): RegistrationPayment | null {
  if (typeof raw !== "string" || !raw) return null;
  try {
    const value = JSON.parse(raw);
    return value && ["not_required", "due", "paid"].includes(value.status) ? (value as RegistrationPayment) : null;
  } catch {
    return null;
  }
}

/** Message affiché quand l'ouverture du paiement est refusée par l'API. */
export function checkoutErrorMessage(status?: number, code?: string): string {
  if (code === "E_CLUB_PAYMENTS_NOT_ENABLED") {
    return "Ce club n'accepte pas encore le paiement en ligne. Contacte-le directement.";
  }
  if (code === "E_NOT_PAYABLE") return "Ce club n'a pas de tarif à régler en ligne. Contacte-le directement.";
  if (code === "E_PAYMENT_FORBIDDEN" || status === 403) {
    return "Ta demande doit d'abord être acceptée par le club.";
  }
  if (status === 429) return "Trop de tentatives. Réessaie dans une minute.";
  if (status === 401) return "Connecte-toi pour payer.";
  if (status === 404) return "Ce paiement n'est plus disponible.";
  if (status === 409 || status === 422) return "Ce paiement n'est pas disponible pour le moment.";
  return "Impossible d'ouvrir le paiement. Vérifie ta connexion et réessaie.";
}
