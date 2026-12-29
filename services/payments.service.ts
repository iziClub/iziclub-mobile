import api from "./api";

export type PaymentStatus = "pending" | "paid" | "failed" | "expired";

export interface Checkout {
  paymentId: string;
  /** Page de paiement Stripe à ouvrir. */
  checkoutUrl: string;
  expiresAt: string | null;
}

export interface Payment {
  id: string;
  type: "event" | "license";
  status: PaymentStatus;
  clubId: string | null;
  eventId: string | null;
  season: string | null;
  amount: number;
  currency: string;
  paidAt: string | null;
}

/** Ouvre le paiement d'un événement payant (F41). La participation est créée une fois le paiement confirmé. */
export const createEventCheckout = async (eventId: string): Promise<Checkout> => {
  const response = await api.post(`/events/${eventId}/checkout`);
  return response.data;
};

/** Ouvre le paiement d'une inscription acceptée : la licence de la saison du club (F41). */
export const createRegistrationCheckout = async (clubId: string): Promise<Checkout> => {
  const response = await api.post(`/clubs/${clubId}/license/checkout`);
  return response.data;
};

/** État d'un paiement. S'il est encore en attente, l'API le resynchronise avec Stripe (F26). */
export const getPayment = async (paymentId: string): Promise<Payment> => {
  const response = await api.get(`/payments/${paymentId}`);
  return response.data;
};
