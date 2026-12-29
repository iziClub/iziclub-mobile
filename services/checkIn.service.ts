import api from "./api";

export interface CheckInResult {
  eventId: string;
  eventName: string;
  checkedInAt: string;
  /** true si la présence avait déjà été enregistrée lors d'un scan précédent. */
  alreadyCheckedIn: boolean;
}

/** Enregistre la présence du membre connecté avec le jeton lu dans le QR code de l'événement (F27). */
export const checkInToEvent = async (token: string): Promise<CheckInResult> => {
  const response = await api.post("/events/check-in", { token });
  return response.data.data;
};
