import { parseAnswerValue, readableAnswer } from "@/utils/formAnswers";

const options = [
  { id: "opt-1", label: "Compétition" },
  { id: "opt-2", label: "Loisir" },
];
const text = { type: "text" };
const radio = { type: "radio", options };
const checkbox = { type: "checkbox", options };

describe("parseAnswerValue", () => {
  it("garde intact un texte libre contenant une virgule", () => {
    expect(parseAnswerValue("12 rue de la Gare, Metz", text)).toBe("12 rue de la Gare, Metz");
    expect(parseAnswerValue("12 rue de la Gare, Metz", undefined)).toBe("12 rue de la Gare, Metz");
  });

  it("transforme une réponse à choix multiples en tableau d'identifiants", () => {
    expect(parseAnswerValue("opt-1, opt-2", checkbox)).toEqual(["opt-1", "opt-2"]);
    expect(parseAnswerValue(["opt-2"], checkbox)).toEqual(["opt-2"]);
    expect(parseAnswerValue("", checkbox)).toEqual([]);
  });

  it("reconnaît les anciens brouillons enregistrés avec les libellés", () => {
    expect(parseAnswerValue("Compétition, Loisir", checkbox)).toEqual(["opt-1", "opt-2"]);
    expect(parseAnswerValue("Loisir", radio)).toBe("opt-2");
  });
});

describe("readableAnswer", () => {
  it("affiche le libellé des options choisies", () => {
    expect(readableAnswer("opt-1", radio)).toBe("Compétition");
    expect(readableAnswer(["opt-1", "opt-2"], checkbox)).toBe("Compétition, Loisir");
    expect(readableAnswer("opt-1, opt-2", checkbox)).toBe("Compétition, Loisir");
  });

  it("affiche tel quel un texte libre ou une valeur inconnue", () => {
    expect(readableAnswer("12 rue de la Gare, Metz", text)).toBe("12 rue de la Gare, Metz");
    expect(readableAnswer("Ancien libellé", radio)).toBe("Ancien libellé");
  });
});
