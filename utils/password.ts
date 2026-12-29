/** Caractères spéciaux acceptés par l'API pour un mot de passe modifié ou réinitialisé. */
const SPECIALS = "@$!%*?&";

export type PasswordRule = { label: string; test: (password: string) => boolean };

/**
 * Règles d'un nouveau mot de passe, identiques à celles de l'API
 * (changement et réinitialisation) : au moins 8 caractères, une minuscule,
 * une majuscule, un chiffre et un caractère spécial, sans autre caractère.
 */
export const NEW_PASSWORD_RULES: PasswordRule[] = [
  { label: "Au moins 8 caractères.", test: (pw) => pw.length >= 8 },
  { label: "Au moins une lettre en majuscule.", test: (pw) => /[A-Z]/.test(pw) },
  { label: "Au moins une lettre en minuscule.", test: (pw) => /[a-z]/.test(pw) },
  { label: "Au moins un chiffre.", test: (pw) => /\d/.test(pw) },
  { label: `Au moins un caractère spécial (${SPECIALS.split("").join(" ")}).`, test: (pw) => /[@$!%*?&]/.test(pw) },
  {
    label: "Uniquement des lettres sans accent, des chiffres et ces caractères spéciaux.",
    test: (pw) => pw.length > 0 && /^[A-Za-z\d@$!%*?&]+$/.test(pw),
  },
];

export const isValidNewPassword = (password: string): boolean =>
  NEW_PASSWORD_RULES.every((rule) => rule.test(password));
