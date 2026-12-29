import { CHECK_IN_ERROR_MESSAGES, checkInErrorKind, extractCheckInToken } from "@/utils/checkIn";

const TOKEN = "q3T0n4cR1x9yYb2mZk7vPw5eLh8sDf6G";

describe("jeton de présence lu dans un QR code (F27)", () => {
  it("lit le jeton à la fin de l'URL du QR code", () => {
    expect(extractCheckInToken(`https://api.iziclub.fr/check-in/${TOKEN}`)).toBe(TOKEN);
    expect(extractCheckInToken(`https://app.iziclub.fr/check-in/${TOKEN}/`)).toBe(TOKEN);
    expect(extractCheckInToken(`  https://api.iziclub.fr/check-in/${TOKEN}?utm=x#y `)).toBe(TOKEN);
    expect(extractCheckInToken(`mobile://check-in/${TOKEN}`)).toBe(TOKEN);
  });

  it("accepte un jeton seul", () => {
    expect(extractCheckInToken(TOKEN)).toBe(TOKEN);
    expect(extractCheckInToken("abc_DEF-0123456789")).toBe("abc_DEF-0123456789");
  });

  it("refuse ce qui n'est pas un QR code de présence", () => {
    expect(extractCheckInToken("")).toBeNull();
    expect(extractCheckInToken(null)).toBeNull();
    expect(extractCheckInToken("https://iziclub.fr")).toBeNull();
    expect(extractCheckInToken("https://api.iziclub.fr/share/events/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b")).toBeNull();
    expect(extractCheckInToken("https://api.iziclub.fr/check-in/trop-court")).toBeNull();
    expect(extractCheckInToken(`https://api.iziclub.fr/check-in/${"a".repeat(65)}`)).toBeNull();
    expect(extractCheckInToken("https://api.iziclub.fr/check-in/avec espace et accent é")).toBeNull();
  });
});

describe("erreurs de présence", () => {
  it("classe les refus de l'API", () => {
    expect(checkInErrorKind(401)).toBe("unauthenticated");
    expect(checkInErrorKind(403, "E_NOT_PARTICIPATING")).toBe("notParticipating");
    expect(checkInErrorKind(409, "E_CHECK_IN_CLOSED")).toBe("closed");
    expect(checkInErrorKind(404, "E_INVALID_CHECK_IN_CODE")).toBe("invalid");
    expect(checkInErrorKind(422)).toBe("unreadable");
    expect(checkInErrorKind(429)).toBe("tooManyAttempts");
    expect(checkInErrorKind(500)).toBe("unknown");
    expect(checkInErrorKind(undefined)).toBe("unknown");
  });

  it("a un message pour chaque cas", () => {
    for (const kind of ["invalid", "unreadable", "closed", "notParticipating", "tooManyAttempts", "unauthenticated", "unknown"] as const) {
      expect(CHECK_IN_ERROR_MESSAGES[kind].title).toBeTruthy();
      expect(CHECK_IN_ERROR_MESSAGES[kind].message).toBeTruthy();
    }
  });
});
