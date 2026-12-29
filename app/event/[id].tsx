import { SafeAreaView } from "react-native-safe-area-context";
import { eventShareLink } from "@/constants/links";
import { shareLink } from "@/utils/share";
import { formatAmount, formatPrice, isPaid, parsePrice } from "@/utils/price";
import { useCheckout } from "@/hooks/useCheckout";
import { createEventCheckout } from "@/services/payments.service";
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
  Linking,
  Pressable,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import * as Calendar from "expo-calendar/legacy";
import { Event } from "@/types/event";
import { getClubById } from "@/services/clubs.service";
import { getEventById, getEventsLikeCount, getEventStatus, recordEventView } from "@/services/events.service";
import { Club } from "@/types/club";
import { mapApiClubToDetail } from "@/mappers/club.mapper";
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import EngagementBar from "@/components/EngagementBar";
import { useAuth } from "@/context/AuthContext";
import { getSportById } from "@/services/sports.service";
import { styles } from "@/components/event/eventDetail.styles";
import { Colors } from "@/constants/colors";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import Tag from "@/components/ui/Tag";
import ListItem from "@/components/ui/ListItem";

// -------------------
// Calendrier
// -------------------

async function getCalendarPermission() {
  // Seul le calendrier est utilisé : pas de demande d'accès aux rappels.
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  return status === "granted";
}

async function addToCalendar(event: Event) {
  try {
    const hasPermission = await getCalendarPermission();
    if (!hasPermission) {
      Alert.alert(
        "Permission refusée",
        "Impossible d'accéder au calendrier"
      );
      return;
    }

    let defaultCalendarId: string | undefined;

    if (Platform.OS === "ios") {
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      const cal = calendars.find((c) => c.allowsModifications);
      defaultCalendarId = cal?.id;
    } else {
      const cal = await Calendar.getDefaultCalendarAsync();
      defaultCalendarId = (cal as any)?.id;
    }

    if (!defaultCalendarId) {
      Alert.alert("Erreur", "Aucun calendrier disponible");
      return;
    }

    await Calendar.createEventAsync(defaultCalendarId, {
      title: event.name,
      startDate: new Date(`${event.startDate}`),
      endDate: new Date(`${event.endDate}`),
      location: `${event.address.city}, ${event.address.street}`,
      notes: event.description,
    });

    Alert.alert("Succès", "Événement ajouté au calendrier !");
  } catch (err) {
    console.error(err);
    Alert.alert("Erreur", "Impossible d'ajouter l'événement");
  }
}

const formatDateReadable = (dateStr: string) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
  });
};

const formatTimeReadable = (dateStr: string) => {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).replace(':', 'h');
};

function confirmAddToCalendar(event: Event) {
  // Préparation des strings formatées
  const dateEvent = formatDateReadable(event.eventDate || "");
  const heureDebut = formatTimeReadable(event.startDate || "");
  const heureFin = formatTimeReadable(event.endDate || "");

  Alert.alert(
    "Ajouter au calendrier",
    `📅 ${event.name}\n\n` +
    `🗓️ Le ${dateEvent}\n` +
    `⏰ de ${heureDebut} à ${heureFin}\n` +
    `📍 ${event.address.city}, ${event.address.street}`,
    [
      { text: "Annuler", style: "cancel" },
      {
        text: "Ajouter",
        onPress: () => addToCalendar(event),
        style: "default"
      },
    ],
    { cancelable: true }
  );
}
const formatEventTime = (dateString: string | null) => {
  if (!dateString) return "--h--";

  const date = new Date(dateString);

  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date).replace(':', 'h'); // Transforme 13:00 en 13h00
};

const formatEventDate = (dateString: string | null) => {
  if (!dateString) return "Date à définir";

  const date = new Date(dateString);
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
  }).format(date); // Exemple: "16 avril"
};

const openNavigation = (street: string, city: string) => {
  const address = `${street}, ${city}`;
  const url = Platform.select({
    ios: `maps:0,0?q=${address}`,
    android: `geo:0,0?q=${address}`,
  });

  if (url) {
    Linking.canOpenURL(url).then((supported) => {
      if (supported) {
        Linking.openURL(url);
      } else {
        Alert.alert("Erreur", "Impossible d'ouvrir l'application de navigation");
      }
    });
  }
};

// -------------------
// Composant principal
// -------------------
function EventDetailScreenContent() {
  const params = useLocalSearchParams();
  const eventId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [event, setEvent] = useState<Event | null>(null);
  const [resolvedSportName, setResolvedSportName] = useState<string | null>(null);
  const router = useRouter();
  const { user } = useAuth();
  const isLoggedIn = !!user;

  const [club, setClub] = useState<Club | null>(null);
  const regionFake = {
    latitude: 49.1191, // Exemple: Metz
    longitude: 6.1727,
    latitudeDelta: 0.001,
    longitudeDelta: 0.05,
  };
  const [region, setRegion] = useState(regionFake);
  const [isMapReady, setIsMapReady] = useState(false);
  const [participating, setParticipating] = useState(false);
  // Change après un paiement : la barre d'actions repart de l'état confirmé par l'API.
  const [engagementKey, setEngagementKey] = useState(0);
  const { pay, paying, unavailable: paymentUnavailable } = useCheckout();

  useEffect(() => {
    const fetchClub = async () => {
      if (event?.clubId) {
        try {
          const clubData = await getClubById(event.clubId);
          setClub(clubData.data[0] ? mapApiClubToDetail(clubData.data[0]) : null);
        } catch (error) {
          console.error("Erreur lors de la récupération du club organisateur:", error);
          setClub(null);
        }
      }
    };

    fetchClub();
  }, [event?.clubId]);

  useEffect(() => {
    if (eventId) recordEventView(eventId);
  }, [eventId]);

  useEffect(() => {
    const fetchEvent = async () => {
      if (eventId) {
        try {
          const eventData = await getEventById(eventId);
          if (isLoggedIn) {
            const eventStatus = await getEventStatus(eventId);
            eventData.status = eventStatus;
            const eventLikeCount = await getEventsLikeCount(eventId);
            eventData.status.countLikes = eventLikeCount.count;
          } else {
            eventData.status = {};
          }

          const sportDetails = await getSportById(eventData?.sportId);
          setResolvedSportName(sportDetails?.name || null);

          setEvent(eventData);
          setParticipating(isLoggedIn ? (eventData.status?.isParticipating ?? false) : false);
          const newRegion = { ...regionFake };
          newRegion.latitude = Number(eventData?.address.latitude || 49.1191);
          newRegion.longitude = Number(eventData?.address.longitude || 6.1727);

          setRegion(newRegion);
        } catch (error) {
          console.error("Erreur lors de la récupération de l'événement:", error);
        }
      }
    };

    fetchEvent();
  }, [eventId, isLoggedIn]);

  const promptLogin = () =>
    Alert.alert("Connexion requise", "Connecte-toi ou crée un compte pour t'inscrire à cet événement.", [
      { text: "Annuler", style: "cancel" },
      { text: "Se connecter", onPress: () => router.push("/(auth)/login") },
      { text: "Créer un compte", onPress: () => router.push("/(auth)/register") },
    ]);

  /** Événement payant (F41) : paiement Stripe, puis participation confirmée par l'API (F26). */
  const payAndParticipate = async () => {
    if (!event) return;
    if (!isLoggedIn) {
      promptLogin();
      return;
    }
    const outcome = await pay(() => createEventCheckout(event.id));
    if (outcome === "paid") {
      const status = await getEventStatus(event.id).catch(() => null);
      const confirmed = status?.isParticipating ?? true;
      setEvent((current) => (current ? { ...current, status: { ...current.status, ...status, isParticipating: confirmed } } : current));
      setParticipating(confirmed);
      setEngagementKey((key) => key + 1);
      Alert.alert("Paiement confirmé 🎉", `Tu es inscrit·e à "${event.name}". Retrouve l'événement dans ton profil.`);
    } else if (outcome === "pending") {
      Alert.alert(
        "Paiement non finalisé",
        "Ton inscription sera confirmée dès que le paiement sera validé. Tu peux reprendre le paiement à tout moment."
      );
    } else if (outcome === "failed") {
      Alert.alert("Paiement refusé", "Le paiement n'a pas abouti. Aucun montant n'a été débité, tu peux réessayer.");
    }
  };

  if (!event) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.fond }}>
        <View style={{ height: 260, backgroundColor: Colors.grisClair }} />
        <View style={{ padding: 20 }}>
          <View style={{ height: 24, width: '70%', borderRadius: 12, backgroundColor: Colors.grisClair, marginBottom: 16 }} />
          <View style={{ height: 16, width: '40%', borderRadius: 12, backgroundColor: Colors.grisClair, marginBottom: 20 }} />
          <View style={{ height: 12, width: '95%', borderRadius: 12, backgroundColor: Colors.grisClair, marginBottom: 12 }} />
          <View style={{ height: 12, width: '90%', borderRadius: 12, backgroundColor: Colors.grisClair, marginBottom: 12 }} />
          <View style={{ height: 12, width: '85%', borderRadius: 12, backgroundColor: Colors.grisClair, marginBottom: 24 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ height: 44, width: '48%', borderRadius: 12, backgroundColor: Colors.grisClair }} />
            <View style={{ height: 44, width: '48%', borderRadius: 12, backgroundColor: Colors.grisClair }} />
          </View>
        </View>
      </View>
    );
  }

  const paid = isPaid(event.price);
  // Un seul bouton principal par écran : payer, puis scanner sa présence, sinon partager.
  const mustPay = paid && !(isLoggedIn && participating);
  // Un brouillon ou un événement archivé n'a pas de page publique à partager.
  const shareable = event.isPublished !== false && event.isArchived !== true;

  return (
    <ScrollView style={styles.container}>
      {/* HEADER */}
      <View style={styles.headerRow}>
        <IconButton
          name="arrow-back"
          accessibilityLabel="Retour"
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/search');
            }
          }}
        />
      </View>

      {/* IMAGE */}
      <View style={styles.imageContainer}>
        <Image source={{ uri: event.coverImagePath ?? "https://meetings.quebec-cite.com/sites/qda/files/styles/landscape_wide_desktop/public/media/image/%C2%A9James-Startt--peloton-frontenac02_GP-quebec_2018-%281-of-1%29.jpg?h=e397a55a&itok=K1A0H_pt" }} style={styles.image} resizeMode="cover" />
      </View>

      {/* TITRE */}
      <Text style={styles.title}>{event.name}</Text>

      {/* TAGS */}
      {(event.eventType || resolvedSportName) && (
        <View style={styles.tagContainer}>
          {resolvedSportName ? (
            <Tag label={resolvedSportName} variant="doux" style={styles.tag} />
          ) : null}
          {event.eventType ? <Tag label={event.eventType} variant="doux" style={styles.tag} /> : null}
        </View>
      )}

      <Pressable
        accessibilityRole="link"
        style={({ pressed }) => [styles.clubContainer, pressed && { opacity: 0.6 }]}
        disabled={!event.clubId}
        onPress={() => event.clubId && router.push(`/club/${event.clubId}`)}
      >
        {club?.profile.profileImagePath != undefined && (
          <Image source={{ uri: club.profile.profileImagePath }} style={styles.clubImage} />
        )}
        <Text style={styles.clubName}>Publié par {club?.name}</Text>
      </Pressable>

      {event.partnerClubs && event.partnerClubs.length > 0 && (
        <View style={styles.partnerSection}>
          <Text style={styles.partnerTitle}>Clubs partenaires</Text>
          {event.partnerClubs.map((partner) => (
            <ListItem
              key={partner.id}
              label={partner.name}
              style={styles.partnerChip}
              onPress={() => router.push(`/club/${partner.id}`)}
            />
          ))}
        </View>
      )}

      {/* DESCRIPTION */}
      {event.description && (
        <Text style={styles.description}>{event.description}</Text>
      )}

      {/* INFOS */}
      <View style={styles.infoBlock}>
        {/* DATE */}
        <View style={styles.infoRow}>
          <Icon name="time-outline" size={22} color={Colors.bleu} />
          <Text style={styles.infoText}>
            Le {formatEventDate(event.eventDate)}, {formatEventTime(event.startDate)} - {formatEventTime(event.endDate)}
          </Text>
        </View>

        {event.address.city && event.address.street ? (
          <>
            <View style={[styles.infoRow, { marginBottom: 12 }]}>
              <Icon name="location-outline" size={22} color={Colors.bleu} />
              <Text style={styles.infoText}>
                {event.address.street}, {event.address.city}
              </Text>
            </View>

            {/* LA CARTE */}
            <View style={styles.mapWrapper}>
              <MapView
                provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                style={styles.map}
                initialRegion={region}
                scrollEnabled={false}
                zoomEnabled={false}
                onMapReady={() => setIsMapReady(true)}
                onPress={() => openNavigation(event.address.street, event.address.city)}
              >
                <Marker coordinate={region} pinColor={Colors.rouge} />
              </MapView>

              {!isMapReady && (
                <View style={styles.mapLoadingOverlay} pointerEvents="none">
                  <ActivityIndicator size="small" color={Colors.rouge} />
                </View>
              )}

              <Button
                label="Y aller"
                icon="navigate"
                style={styles.navOverlayButton}
                onPress={() => openNavigation(event.address.street, event.address.city)}
              />
            </View>
          </>
        ) : (
          <View style={styles.infoRow}>
            <Icon name="location-outline" size={22} color={Colors.bleu} />
            <Text style={{ ...styles.infoText, fontStyle: "italic", color: Colors.grisTexte }}>
              Adresse non communiquée
            </Text>
          </View>
        )}

        {/* PRIX */}
        <View style={styles.infoRow}>
          <Icon name="eur" size={22} color={Colors.bleu} />
          <Text style={styles.infoText}>{formatPrice(event.price)}</Text>
        </View>

        <View style={styles.infoRow}>
          <Icon name="fitness-outline" size={22} color={Colors.bleu} />
          <Text style={styles.infoText}>{resolvedSportName || "Sport non précisé"}</Text>
        </View>
      </View>

      <EngagementBar
        key={engagementKey}
        item={{ id: event.id, kind: "event", name: event.name, imageUrl: event.coverImagePath || undefined }}
        initialLiked={isLoggedIn ? (event.status?.isLiked ?? false) : false}
        initialSaved={isLoggedIn ? (event.status?.isSaved ?? false) : false}
        initialParticipating={isLoggedIn ? (event.status?.isParticipating ?? false) : false}
        initialLikeCount={isLoggedIn ? (event.status?.countLikes ?? 0) : 0}
        isLoggedIn={isLoggedIn}
        onPaidParticipation={paid ? payAndParticipate : undefined}
        onParticipationChange={setParticipating}
      />

      {mustPay && (
        <Button
          label={`S'inscrire et payer · ${formatAmount(parsePrice(event.price) ?? 0)}`}
          icon="eur"
          size="l"
          loading={paying}
          disabled={paymentUnavailable}
          style={styles.shareButton}
          onPress={payAndParticipate}
        />
      )}

      {isLoggedIn && participating && (
        <Button
          label="Scanner ma présence"
          icon="qr-code"
          size="l"
          style={styles.shareButton}
          onPress={() => router.push("/check-in")}
        />
      )}

      {shareable && <Button
        label="Partager"
        icon="share-social-outline"
        variant={mustPay || (isLoggedIn && participating) ? "secondaire" : "primaire"}
        size="l"
        style={mustPay || (isLoggedIn && participating) ? styles.secondaryButton : styles.shareButton}
        onPress={() => {
          const tags = ["iziclub", "sport", event.eventType?.toLowerCase() || "event", event.address.city?.toLowerCase().replace(/\s+/g, "")]
            .filter(Boolean)
            .map((tag) => `#${tag}`)
            .join(" ");

          shareLink({
            title: `Regarde cet événement : ${event.name}`,
            text: `Regarde cet événement !\n\n🎉 ${event.name}\n📍 ${event.address.city}\n🗓️ ${formatEventDate(event.eventDate)}\n⏰ ${formatEventTime(event.startDate)} - ${formatEventTime(event.endDate)}\n\n${event.description || "Un événement à découvrir sur iziClub."}\n\n${tags}`,
            link: eventShareLink(event.id, event.shareUrl),
          });
        }}
      />}

      <Button
        label="Ajouter à l'agenda"
        icon="calendar-outline"
        variant="secondaire"
        size="l"
        style={styles.secondaryButton}
        onPress={() => confirmAddToCalendar(event)}
      />
      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

// Écran plein écran (hors onglets) : on réserve les zones système en haut et en bas.
export default function EventDetailScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.fond }} edges={["top", "bottom"]}>
      <EventDetailScreenContent />
    </SafeAreaView>
  );
}
