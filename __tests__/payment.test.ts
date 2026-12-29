import { checkoutErrorMessage, isPaymentDue, outcomeFromStatus, parseRegistrationPayment } from "@/utils/payment";
import { formatAmount, formatPrice, isPaid, parsePrice } from "@/utils/price";
import { isValidNewPassword } from "@/utils/password";

describe("prix", () => {
  it("lit un prix en nombre ou en texte", () => {
    expect(parsePrice(15)).toBe(15);
    expect(parsePrice("12.50")).toBe(12.5);
    expect(parsePrice("12,5")).toBe(12.5);
    expect(parsePrice("0")).toBe(0);
    expect(parsePrice(null)).toBeNull();
    expect(parsePrice("")).toBeNull();
    expect(parsePrice("gratuit")).toBeNull();
    expect(parsePrice(-3)).toBeNull();
  });

  it("distingue gratuit et payant", () => {
    expect(isPaid(0)).toBe(false);
    expect(isPaid("0.00")).toBe(false);
    expect(isPaid(undefined)).toBe(false);
    expect(isPaid("15")).toBe(true);
  });

  it("affiche le prix", () => {
    expect(formatAmount(15)).toBe("15 €");
    expect(formatAmount(12.5)).toBe("12,50 €");
    expect(formatPrice(0)).toBe("Gratuit");
    expect(formatPrice("20")).toBe("20 €");
    expect(formatPrice(null)).toBe("Non précisé");
  });
});

describe("paiement (F41 / F26)", () => {
  it("traduit l'état du paiement", () => {
    expect(outcomeFromStatus("paid")).toBe("paid");
    expect(outcomeFromStatus("pending")).toBe("pending");
    expect(outcomeFromStatus(undefined)).toBe("pending");
    expect(outcomeFromStatus("failed")).toBe("failed");
    expect(outcomeFromStatus("expired")).toBe("failed");
  });

  it("ne demande un paiement que pour une inscription acceptée dont la cotisation est due", () => {
    const due = { status: "due" as const, season: "2026-2027", amount: 120, paidAt: null };
    expect(isPaymentDue({ status: "approved", payment: due })).toBe(true);
    expect(isPaymentDue({ status: "submitted", payment: due })).toBe(false);
    expect(isPaymentDue({ status: "approved", payment: { ...due, status: "paid" } })).toBe(false);
    expect(isPaymentDue({ status: "approved", payment: { ...due, status: "not_required" } })).toBe(false);
    expect(isPaymentDue({ status: "approved", payment: null })).toBe(false);
    expect(isPaymentDue(null)).toBe(false);
  });

  it("lit le paiement passé en paramètre de navigation sans lever d'erreur", () => {
    const payment = { status: "due", season: "2026-2027", amount: 120, paidAt: null };
    expect(parseRegistrationPayment(JSON.stringify(payment))).toEqual(payment);
    expect(parseRegistrationPayment(undefined)).toBeNull();
    expect(parseRegistrationPayment("{pas du json")).toBeNull();
    expect(parseRegistrationPayment(JSON.stringify({ status: "autre" }))).toBeNull();
    expect(parseRegistrationPayment("null")).toBeNull();
  });

  it("explique pourquoi le paiement ne s'ouvre pas", () => {
    expect(checkoutErrorMessage(409, "E_CLUB_PAYMENTS_NOT_ENABLED")).toContain("pas encore le paiement en ligne");
    expect(checkoutErrorMessage(403, "E_PAYMENT_FORBIDDEN")).toContain("acceptée");
    expect(checkoutErrorMessage(401)).toContain("Connecte-toi");
    expect(checkoutErrorMessage(undefined)).toContain("connexion");
  });
});

describe("nouveau mot de passe (F4)", () => {
  it("applique les règles de l'API", () => {
    expect(isValidNewPassword("NewPass123!")).toBe(true);
    expect(isValidNewPassword("Ab1!xyz")).toBe(false); // trop court
    expect(isValidNewPassword("newpass123!")).toBe(false); // pas de majuscule
    expect(isValidNewPassword("NEWPASS123!")).toBe(false); // pas de minuscule
    expect(isValidNewPassword("NewPassword!")).toBe(false); // pas de chiffre
    expect(isValidNewPassword("NewPass1234")).toBe(false); // pas de caractère spécial
    expect(isValidNewPassword("NewPass123#")).toBe(false); // caractère refusé par l'API
    expect(isValidNewPassword("NéwPass123!")).toBe(false); // accent refusé par l'API
  });
});

describe("messages et états ajoutés", () => {
  const { checkoutErrorMessage, isRegistrationFinalized } = require("@/utils/payment");

  it("a un message pour chaque refus de paiement connu", () => {
    expect(checkoutErrorMessage(409, "E_CLUB_PAYMENTS_NOT_ENABLED")).toContain("paiement en ligne");
    expect(checkoutErrorMessage(403, "E_PAYMENT_FORBIDDEN")).toContain("acceptée");
    expect(checkoutErrorMessage(422, "E_NOT_PAYABLE")).toContain("tarif");
    expect(checkoutErrorMessage(429)).toContain("Trop de tentatives");
  });

  it("finalise une inscription payée ou sans tarif", () => {
    const payment = { season: "2026-2027", amount: null, paidAt: null };
    expect(isRegistrationFinalized({ status: "approved", payment: { ...payment, status: "paid" } })).toBe(true);
    expect(isRegistrationFinalized({ status: "approved", payment: { ...payment, status: "not_required" } })).toBe(true);
    expect(isRegistrationFinalized({ status: "approved", payment: { ...payment, status: "due" } })).toBe(false);
    expect(isRegistrationFinalized({ status: "pending", payment: null })).toBe(false);
  });
});
