import { APP_STORE_LINK, clubShareLink, eventShareLink, shareBaseUrl } from "@/constants/links";
import { buildShareMessage } from "@/utils/share";

const ID = "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b";

describe("liens de partage (F14)", () => {
  it("pointe vers la fiche App Store de l'application", () => {
    expect(APP_STORE_LINK).toBe("https://apps.apple.com/fr/app/iziclub/id6838041674");
  });

  it("déduit l'origine du backend de l'URL de l'API", () => {
    expect(shareBaseUrl("https://api.iziclub.fr/api/v1/")).toBe("https://api.iziclub.fr");
    expect(shareBaseUrl("http://localhost:3333/api/v1")).toBe("http://localhost:3333");
    expect(shareBaseUrl(undefined)).toMatch(/^https?:\/\//);
    expect(shareBaseUrl("n'importe quoi")).toBe("https://api.iziclub.fr");
  });

  it("utilise le lien fourni par l'API quand il existe", () => {
    expect(eventShareLink(ID, "https://api.iziclub.fr/share/events/abc")).toBe("https://api.iziclub.fr/share/events/abc");
    expect(clubShareLink(ID, "https://api.iziclub.fr/share/clubs/abc")).toBe("https://api.iziclub.fr/share/clubs/abc");
  });

  it("reconstruit le lien public quand l'API n'en fournit pas ou qu'il n'est pas une URL", () => {
    expect(eventShareLink(ID)).toBe(`${shareBaseUrl()}/share/events/${ID}`);
    expect(clubShareLink(ID, null)).toBe(`${shareBaseUrl()}/share/clubs/${ID}`);
    expect(eventShareLink(ID, "javascript:alert(1)")).toBe(`${shareBaseUrl()}/share/events/${ID}`);
  });
});

describe("message partagé", () => {
  const link = "https://api.iziclub.fr/share/events/abc";

  it("sur iOS, laisse le lien public hors du texte (il est passé à part) et ajoute l'App Store", () => {
    const message = buildShareMessage({ text: " Regarde ! ", link }, "ios");
    expect(message).not.toContain(link);
    expect(message.startsWith("Regarde !")).toBe(true);
    expect(message).toContain(APP_STORE_LINK);
  });

  it("sur Android, écrit le lien public dans le texte", () => {
    const message = buildShareMessage({ text: "Regarde !", link }, "android");
    expect(message).toContain(link);
    expect(message).toContain(APP_STORE_LINK);
  });

  it("ne répète pas la fiche App Store quand c'est le lien partagé", () => {
    const message = buildShareMessage({ text: "Regarde !", link: APP_STORE_LINK }, "android");
    expect(message.split(APP_STORE_LINK)).toHaveLength(2);
  });
});
