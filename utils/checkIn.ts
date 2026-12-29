/** Format d'un jeton de présence, identique à celui que valide l'API. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

/**
 * Jeton lu dans un QR code de présence (F27).
 * Le QR code contient une URL qui se termine par le jeton
 * (`https://…/check-in/<jeton>`) ; un jeton seul est aussi accepté.
 * Renvoie null si le contenu scanné n'est pas un QR code de présence.
 */
export function extractCheckInToken(scanned: string | null | undefined): string | null {
  const value = scanned?.trim();
  if (!value) return null;
  if (TOKEN_PATTERN.test(value)) return value;

  const withoutQuery = value.split(/[?#]/)[0].replace(/\/+$/, "");
  const match = /\/check-in\/([^/]+)$/.exec(withoutQuery);
  return match && TOKEN_PATTERN.test(match[1]) ? match[1] : null;
}

export type CheckInErrorKind =
  | "invalid"
  | "unreadable"
  | "closed"
  | "notParticipating"
  | "tooManyAttempts"
  | "unauthenticated"
  | "unknown";

/** Classe une erreur de l'API de présence à partir de son statut HTTP et de son code. */
export function checkInErrorKind(status?: number, code?: string): CheckInErrorKind {
  if (status === 401) return "unauthenticated";
  if (code === "E_NOT_PARTICIPATING" || status === 403) return "notParticipating";
  if (code === "E_CHECK_IN_CLOSED" || status === 409) return "closed";
  if (code === "E_INVALID_CHECK_IN_CODE" || status === 404) return "invalid";
  if (status === 422) return "unreadable";
  if (status === 429) return "tooManyAttempts";
  return "unknown";
}

export const CHECK_IN_ERROR_MESSAGES: Record<CheckInErrorKind, { title: string; message: string }> = {
  invalid: {
    title: "QR code non reconnu",
    message: "QR code invalide ou remplacé par le club. Demande au club d'afficher le QR code à jour.",
  },
  unreadable: {
    title: "QR code illisible",
    message: "Ce n'est pas un QR code de présence iziClub. Scanne celui affiché par le club.",
  },
  closed: {
    title: "Pointage fermé",
    message: "Le pointage est ouvert de 2 h avant le début à 2 h après la fin de l'événement.",
  },
  notParticipating: {
    title: "Tu n'es pas inscrit·e",
    message: "Tu n'es pas inscrit·e à cet événement. Inscris-toi depuis sa page, puis scanne à nouveau le QR code.",
  },
  tooManyAttempts: {
    title: "Trop de tentatives",
    message: "Réessaie dans une minute.",
  },
  unauthenticated: {
    title: "Connexion requise",
    message: "Connecte-toi pour enregistrer ta présence.",
  },
  unknown: {
    title: "Présence non enregistrée",
    message: "Une erreur est survenue. Vérifie ta connexion et réessaie.",
  },
};
