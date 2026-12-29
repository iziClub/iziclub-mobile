import api from "./api";

/** Envoie l'e-mail « mot de passe oublié ». La réponse est la même que le compte existe ou non. */
export const requestPasswordReset = async (email: string): Promise<void> => {
  await api.post("/forgot-password", { email: email.trim().toLowerCase() });
};

export interface MemberProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

/** Modifie le profil du membre connecté. Seuls les champs envoyés sont modifiés. */
export const updateMyProfile = async (
  changes: Partial<Pick<MemberProfile, "firstName" | "lastName" | "email">>
): Promise<MemberProfile> => {
  const response = await api.patch("/member/me", changes);
  return response.data.data;
};

/** Supprime définitivement le compte connecté. Le mot de passe est redemandé par l'API. */
export const deleteMyAccount = async (password: string): Promise<void> => {
  await api.delete("/me", { data: { password } });
};

/** Change le mot de passe du compte connecté. Le mot de passe actuel est redemandé par l'API. */
export const changeMyPassword = async (currentPassword: string, password: string): Promise<void> => {
  await api.patch("/me/password", { currentPassword, password });
};
