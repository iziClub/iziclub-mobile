/** Réponses d'un formulaire d'adhésion : lecture des valeurs renvoyées par l'API et affichage. */

type Option = { id: string; label: string };
export type AnswerQuestion = { type?: string; options?: Option[] | null };

const SINGLE_CHOICE = ["radio", "single_choice"];
const MULTIPLE_CHOICE = ["checkbox", "multiple_choice"];

export const isSingleChoice = (question?: AnswerQuestion | null) => SINGLE_CHOICE.includes(question?.type ?? "");
export const isMultipleChoice = (question?: AnswerQuestion | null) => MULTIPLE_CHOICE.includes(question?.type ?? "");

/** Identifiant de l'option correspondant à une valeur enregistrée (identifiant, ou libellé pour les anciens brouillons). */
function toOptionId(value: string, question?: AnswerQuestion | null): string {
  const options = question?.options ?? [];
  if (options.some((option) => option.id === value)) return value;
  return options.find((option) => option.label === value)?.id ?? value;
}

/** Libellé affiché pour une valeur enregistrée (identifiant d'option ou texte libre). */
function toLabel(value: string, question?: AnswerQuestion | null): string {
  return (question?.options ?? []).find((option) => option.id === value)?.label ?? value;
}

/**
 * Valeur d'une réponse telle que le formulaire l'attend. Seules les questions à choix
 * multiples deviennent un tableau : un texte libre contenant « , » reste un texte.
 */
export function parseAnswerValue(value: unknown, question?: AnswerQuestion | null): unknown {
  if (isMultipleChoice(question)) {
    const values = Array.isArray(value) ? value : typeof value === "string" && value ? value.split(", ") : [];
    return values.map((entry) => toOptionId(String(entry), question));
  }
  if (Array.isArray(value)) return value;
  if (isSingleChoice(question) && typeof value === "string") return toOptionId(value, question);
  return value;
}

/** Texte lisible d'une réponse : les identifiants d'options sont remplacés par leur libellé. */
export function readableAnswer(value: unknown, question?: AnswerQuestion | null): string {
  const hasOptions = isSingleChoice(question) || isMultipleChoice(question);
  const values = Array.isArray(value)
    ? value
    : isMultipleChoice(question) && typeof value === "string"
      ? value.split(", ")
      : [value];
  return values.map((entry) => (hasOptions ? toLabel(String(entry), question) : String(entry))).join(", ");
}
