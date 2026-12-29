import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { changeMyPassword } from '@/services/account.service';
import { NEW_PASSWORD_RULES, isValidNewPassword } from '@/utils/password';
import { Colors } from '@/constants/colors';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import IconButton from '@/components/ui/IconButton';
import Input from '@/components/ui/Input';

/** Changement de mot de passe (F4) : le mot de passe actuel est redemandé. */
export default function ChangePasswordScreen() {
  const insets = useSafeAreaInsets();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [currentError, setCurrentError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const mismatch = confirmation.length > 0 && confirmation !== password;
  const sameAsCurrent = password.length > 0 && password === currentPassword;
  const canSave =
    currentPassword.length > 0 && isValidNewPassword(password) && confirmation === password && !sameAsCurrent && !saving;

  const save = async () => {
    setSaving(true);
    setCurrentError(undefined);
    try {
      await changeMyPassword(currentPassword, password);
      Alert.alert('Mot de passe modifié', 'Tu te connecteras désormais avec ton nouveau mot de passe.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      const status = e?.response?.status;
      // Sur cette route, un 401 signale un mauvais mot de passe (la session reste ouverte).
      if (status === 401) setCurrentError('Mot de passe actuel incorrect.');
      else if (status === 429) setCurrentError('Trop de tentatives. Réessaie dans quelques minutes.');
      else Alert.alert('Modification impossible', 'Une erreur est survenue. Réessaie dans un instant.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[styles.container, { paddingTop: insets.top }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <IconButton name="arrow-back" accessibilityLabel="Retour" onPress={() => router.back()} />
        <Text style={styles.headerTitle}>Changer mon mot de passe</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Input
          label="Mot de passe actuel"
          placeholder="Ton mot de passe actuel"
          password
          value={currentPassword}
          onChangeText={(value) => { setCurrentPassword(value); setCurrentError(undefined); }}
          error={currentError}
          autoCapitalize="none"
          autoComplete="current-password"
          required
        />
        <Input
          label="Nouveau mot de passe"
          placeholder="Ton nouveau mot de passe"
          password
          value={password}
          onChangeText={setPassword}
          error={sameAsCurrent ? 'Choisis un mot de passe différent de l\'actuel.' : undefined}
          autoCapitalize="none"
          autoComplete="new-password"
          required
        />

        <View style={styles.rules}>
          {NEW_PASSWORD_RULES.map((rule) => {
            const valid = rule.test(password);
            return (
              <View key={rule.label} style={styles.rule}>
                <Icon name={valid ? 'checkmark-circle' : 'radio-button-off'} size={18} color={valid ? Colors.vertFonce : Colors.gris} />
                <Text style={[styles.ruleText, valid && { color: Colors.noir }]}>{rule.label}</Text>
              </View>
            );
          })}
        </View>

        <Input
          label="Confirmer le nouveau mot de passe"
          placeholder="Saisis-le une seconde fois"
          password
          value={confirmation}
          onChangeText={setConfirmation}
          error={mismatch ? 'Les deux mots de passe ne sont pas identiques.' : undefined}
          autoCapitalize="none"
          autoComplete="new-password"
          required
        />
        <Button label="Enregistrer" size="l" fullWidth loading={saving} disabled={!canSave} onPress={save} style={{ marginTop: 8 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.fond },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.grisClair,
    backgroundColor: Colors.blanc,
  },
  headerTitle: { fontSize: 18, fontFamily: Fonts.titre, color: Colors.noir },
  content: { padding: 20, gap: 16 },
  rules: { backgroundColor: Colors.blanc, borderRadius: Radius.m, padding: Spacing[4], gap: Spacing[2] },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[2] },
  ruleText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: Fonts.regular, color: Colors.grisTexte },
});
