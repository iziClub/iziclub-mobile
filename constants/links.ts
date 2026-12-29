/**
 * Liens mis dans les partages (F14).
 *
 * - L'application : sa fiche App Store.
 * - Un club ou un événement : sa page publique servie par le backend
 *   (`/share/...`), qui affiche un aperçu sur les réseaux sociaux et renvoie
 *   vers l'application.
 */
export const APP_STORE_LINK = "https://apps.apple.com/fr/app/iziclub/id6838041674";

/**
 * Destination des liens partagés pour un club ou un événement :
 * - "page" : sa page publique (aperçu sur les réseaux, puis bouton vers l'App Store) ;
 * - "store" : directement la fiche App Store, sans page intermédiaire.
 */
export const SHARE_LINK_TARGET: "page" | "store" = "page";

/** Origine du backend, déduite de l'URL de l'API (`https://hôte/api/v1/` → `https://hôte`). */
export function shareBaseUrl(apiUrl: string | undefined = process.env.EXPO_PUBLIC_API_URL): string {
  const match = /^(https?:\/\/[^/]+)/i.exec(apiUrl?.trim() ?? "");
  return match ? match[1] : "https://api.iziclub.fr";
}

const isHttpUrl = (value: unknown): value is string =>
  typeof value === "string" && /^https?:\/\//i.test(value);

/** Lien public d'un événement : celui fourni par l'API s'il existe, sinon reconstruit. */
export function eventShareLink(eventId: string, shareUrl?: string | null): string {
  if (SHARE_LINK_TARGET === "store") return APP_STORE_LINK;
  return isHttpUrl(shareUrl) ? shareUrl : `${shareBaseUrl()}/share/events/${eventId}`;
}

/** Lien public d'un club : celui fourni par l'API s'il existe, sinon reconstruit. */
export function clubShareLink(clubId: string, shareUrl?: string | null): string {
  if (SHARE_LINK_TARGET === "store") return APP_STORE_LINK;
  return isHttpUrl(shareUrl) ? shareUrl : `${shareBaseUrl()}/share/clubs/${clubId}`;
}
