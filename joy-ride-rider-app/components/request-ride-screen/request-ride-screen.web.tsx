import { useRiderAuth } from "@/contexts/rider-auth-context";
import { riderFetch, riderPublicFetch } from "@/services/rider-auth";
import {
  formatPngRiderPhone,
  normalizePngRiderPhone,
} from "@/services/png-rider-phone";
import * as Location from "expo-location";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type SelectionMode = "pickup" | "dropoff";
type Coordinate = { latitude: number; longitude: number };
type FareQuote = {
  policyVersion: string;
  distanceMeters: number;
  distanceKm: number;
  durationSeconds: number;
  fare: number;
  legalCapApplied: boolean;
};
type FareQuoteResponse = Partial<FareQuote> & {
  message?: string | string[];
};

function getErrorMessage(data: FareQuoteResponse, fallback: string): string {
  return Array.isArray(data.message)
    ? data.message.join("\n")
    : data.message || fallback;
}

export default function RequestRideWebScreen() {
  const { session } = useRiderAuth();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pickupMarkerRef = useRef<L.CircleMarker | null>(null);
  const dropoffMarkerRef = useRef<L.CircleMarker | null>(null);
  const selectionModeRef = useRef<SelectionMode>("pickup");

  const [selectionMode, setSelectionMode] = useState<SelectionMode>("pickup");
  const [pickupCoordinate, setPickupCoordinate] = useState<Coordinate | null>(
    null,
  );
  const [dropoffCoordinate, setDropoffCoordinate] = useState<Coordinate | null>(
    null,
  );
  const [pickupLabel, setPickupLabel] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [dropoffLabel, setDropoffLabel] = useState("");
  const [dropoffAddress, setDropoffAddress] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [fareQuote, setFareQuote] = useState<FareQuote | null>(null);
  const [fareQuoteError, setFareQuoteError] = useState("");
  const [isFareQuoteLoading, setIsFareQuoteLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    selectionModeRef.current = selectionMode;
  }, [selectionMode]);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) {
      return;
    }

    const map = L.map(container).setView([-9.4438, 147.1803], 13);
    L.tileLayer("https://tile.openstreetmap.de/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, tiles by <a href="https://tile.openstreetmap.de/">OpenStreetMap Deutschland</a>',
    }).addTo(map);
    map.on("click", (event: L.LeafletMouseEvent) => {
      const coordinate = {
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      };

      if (selectionModeRef.current === "pickup") {
        setPickupCoordinate(coordinate);
      } else {
        setDropoffCoordinate(coordinate);
      }
    });

    mapRef.current = map;
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 0);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      pickupMarkerRef.current = null;
      dropoffMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    function updateMarker(
      targetMap: L.Map,
      coordinate: Coordinate | null,
      currentMarker: L.CircleMarker | null,
      color: string,
    ): L.CircleMarker | null {
      if (!coordinate) {
        currentMarker?.remove();
        return null;
      }

      if (currentMarker) {
        currentMarker.setLatLng([coordinate.latitude, coordinate.longitude]);
        return currentMarker;
      }

      return L.circleMarker([coordinate.latitude, coordinate.longitude], {
        radius: 9,
        color,
        fillColor: color,
        fillOpacity: 0.9,
        weight: 2,
      }).addTo(targetMap);
    }

    pickupMarkerRef.current = updateMarker(
      map,
      pickupCoordinate,
      pickupMarkerRef.current,
      "#16a34a",
    );
    dropoffMarkerRef.current = updateMarker(
      map,
      dropoffCoordinate,
      dropoffMarkerRef.current,
      "#dc2626",
    );
  }, [dropoffCoordinate, pickupCoordinate]);

  useEffect(() => {
    if (!pickupCoordinate || !dropoffCoordinate) {
      setFareQuote(null);
      setFareQuoteError("");
      setIsFareQuoteLoading(false);
      return;
    }

    let cancelled = false;
    setFareQuote(null);
    setFareQuoteError("");
    setIsFareQuoteLoading(true);

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await riderPublicFetch("/rides/guest/quote", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              rideType: "STANDARD",
              pickupLabel: "Selected pickup",
              pickupLatitude: pickupCoordinate.latitude,
              pickupLongitude: pickupCoordinate.longitude,
              dropoffLabel: "Selected drop-off",
              dropoffLatitude: dropoffCoordinate.latitude,
              dropoffLongitude: dropoffCoordinate.longitude,
            }),
          });
          const data = (await response.json()) as FareQuoteResponse;

          if (!response.ok) {
            throw new Error(
              getErrorMessage(data, "Fare estimate could not be calculated."),
            );
          }

          if (
            typeof data.policyVersion !== "string" ||
            typeof data.distanceMeters !== "number" ||
            !Number.isFinite(data.distanceMeters) ||
            typeof data.distanceKm !== "number" ||
            !Number.isFinite(data.distanceKm) ||
            typeof data.durationSeconds !== "number" ||
            !Number.isFinite(data.durationSeconds) ||
            typeof data.fare !== "number" ||
            !Number.isFinite(data.fare) ||
            typeof data.legalCapApplied !== "boolean"
          ) {
            throw new Error("The fare estimate response was invalid.");
          }

          if (!cancelled) {
            setFareQuote({
              policyVersion: data.policyVersion,
              distanceMeters: data.distanceMeters,
              distanceKm: data.distanceKm,
              durationSeconds: data.durationSeconds,
              fare: data.fare,
              legalCapApplied: data.legalCapApplied,
            });
          }
        } catch (error) {
          if (!cancelled) {
            setFareQuoteError(
              error instanceof Error
                ? error.message
                : "Fare estimate could not be calculated.",
            );
          }
        } finally {
          if (!cancelled) {
            setIsFareQuoteLoading(false);
          }
        }
      })();
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [dropoffCoordinate, pickupCoordinate]);

  async function locatePickupWithCurrentLocation(): Promise<void> {
    try {
      setIsLocating(true);
      setMessage("");
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coordinate = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      setPickupCoordinate(coordinate);
      setSelectionMode("dropoff");
      mapRef.current?.setView([coordinate.latitude, coordinate.longitude], 15);
    } catch {
      setMessage(
        "Could not read your location. Allow location access or select the pickup point on the map.",
      );
    } finally {
      setIsLocating(false);
    }
  }

  async function submitRideRequest(): Promise<void> {
    setIsSuccess(false);
    const guestInternationalPhone = normalizePngRiderPhone(guestPhone);
    if (!session && (!guestName.trim() || !guestInternationalPhone)) {
      setMessage("Enter your name and valid 8-digit mobile number after +675.");
      return;
    }
    if (
      !pickupLabel.trim() ||
      !pickupAddress.trim() ||
      !dropoffLabel.trim() ||
      !dropoffAddress.trim()
    ) {
      setMessage("Enter the name and address for both ride locations.");
      return;
    }
    if (!pickupCoordinate || !dropoffCoordinate) {
      setMessage("Select both pickup and drop-off points on the map.");
      return;
    }
    if (!fareQuote || isFareQuoteLoading) {
      setMessage(
        "Wait for the current fare estimate before requesting a ride.",
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setMessage("");
      const response = await (session ? riderFetch : riderPublicFetch)(
        session ? "/rides" : "/rides/guest",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rideType: "STANDARD",
            pickupLabel: pickupLabel.trim(),
            pickupAddress: pickupAddress.trim(),
            pickupLatitude: pickupCoordinate.latitude,
            pickupLongitude: pickupCoordinate.longitude,
            dropoffLabel: dropoffLabel.trim(),
            dropoffAddress: dropoffAddress.trim(),
            dropoffLatitude: dropoffCoordinate.latitude,
            dropoffLongitude: dropoffCoordinate.longitude,
            notes: "Created from Joy Ride Rider Website",
            ...(!session
              ? {
                  riderName: guestName.trim(),
                  riderPhone: guestInternationalPhone,
                }
              : {}),
          }),
        },
      );
      const data = await response.json();

      if (!response.ok) {
        setMessage(getErrorMessage(data, "Failed to create ride request."));
        return;
      }

      const fare = Number(data.estimatedFare);
      setMessage(
        `Ride request submitted successfully. Booking reference: ${data.id}. Estimated fare: ${
          Number.isFinite(fare) ? `K${fare.toFixed(2)}` : "Unavailable"
        }. Status: ${data.status}.`,
      );
      setIsSuccess(true);
    } catch {
      setMessage(
        "Could not submit the ride request. Check your internet connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.card}>
        <Text style={styles.title}>Request a Ride</Text>
        <Text style={styles.description}>
          Book without an account. Enter your contact details, choose both
          locations on the map, then review the fare before submitting.
        </Text>

        {!session ? (
          <>
            <Text style={styles.label}>Your name</Text>
            <TextInput
              accessibilityLabel="Rider full name"
              autoCapitalize="words"
              onChangeText={setGuestName}
              placeholder="Your full name"
              style={styles.input}
              value={guestName}
            />
            <Text style={styles.label}>Mobile number</Text>
            <View style={styles.phoneRow}>
              <Text style={styles.countryCode}>+675</Text>
              <TextInput
                accessibilityLabel="Rider mobile number"
                autoCapitalize="none"
                keyboardType="phone-pad"
                onChangeText={(value) =>
                  setGuestPhone(formatPngRiderPhone(value))
                }
                placeholder="7000 0000"
                style={styles.phoneInput}
                value={guestPhone}
              />
            </View>
          </>
        ) : null}

        <Text style={styles.label}>Pickup place name</Text>
        <TextInput
          accessibilityLabel="Pickup place name"
          onChangeText={setPickupLabel}
          placeholder="For example, Ela Beach"
          style={styles.input}
          value={pickupLabel}
        />
        <TextInput
          accessibilityLabel="Pickup address"
          onChangeText={setPickupAddress}
          placeholder="Pickup street or area"
          style={styles.input}
          value={pickupAddress}
        />

        <Text style={styles.label}>Drop-off place name</Text>
        <TextInput
          accessibilityLabel="Drop-off place name"
          onChangeText={setDropoffLabel}
          placeholder="For example, Waigani"
          style={styles.input}
          value={dropoffLabel}
        />
        <TextInput
          accessibilityLabel="Drop-off address"
          onChangeText={setDropoffAddress}
          placeholder="Drop-off street or area"
          style={styles.input}
          value={dropoffAddress}
        />

        <View style={styles.buttonRow}>
          <TouchableOpacity
            accessibilityRole="button"
            disabled={isLocating}
            onPress={() => void locatePickupWithCurrentLocation()}
            style={styles.secondaryButton}
          >
            {isLocating ? (
              <ActivityIndicator color="#1e293b" />
            ) : (
              <Text style={styles.secondaryButtonText}>
                Use my location for pickup
              </Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setSelectionMode("pickup")}
            style={[
              styles.secondaryButton,
              selectionMode === "pickup" && styles.pickupSelected,
            ]}
          >
            <Text style={styles.secondaryButtonText}>Choose pickup on map</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setSelectionMode("dropoff")}
            style={[
              styles.secondaryButton,
              selectionMode === "dropoff" && styles.dropoffSelected,
            ]}
          >
            <Text style={styles.secondaryButtonText}>
              Choose drop-off on map
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.mapHint}>
          Tap the map to set the {selectionMode} point. Green is pickup; red is
          drop-off.
        </Text>
        <div
          aria-label="OpenStreetMap ride location selector"
          ref={mapContainerRef}
          style={styles.map}
        />

        <View style={styles.quoteBox}>
          <Text style={styles.quoteTitle}>Fare estimate</Text>
          {isFareQuoteLoading ? (
            <Text style={styles.quoteText}>Calculating route and fare...</Text>
          ) : fareQuote ? (
            <>
              <Text style={styles.quoteText}>
                {fareQuote.distanceKm.toFixed(1)} km, about{" "}
                {Math.max(1, Math.ceil(fareQuote.durationSeconds / 60))} min
              </Text>
              <Text style={styles.quoteFare}>K{fareQuote.fare.toFixed(2)}</Text>
              {fareQuote.legalCapApplied ? (
                <Text style={styles.quoteText}>
                  The regulated maximum-fare safeguard has been applied.
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.quoteText}>
              {fareQuoteError ||
                "Select pickup and drop-off points to get a fare."}
            </Text>
          )}
        </View>

        {message ? (
          <Text
            accessibilityRole={isSuccess ? undefined : "alert"}
            style={[styles.message, isSuccess && styles.successMessage]}
          >
            {message}
          </Text>
        ) : null}

        <TouchableOpacity
          accessibilityRole="button"
          disabled={isSubmitting || isFareQuoteLoading || !fareQuote}
          onPress={() => void submitRideRequest()}
          style={[
            styles.primaryButton,
            (isSubmitting || isFareQuoteLoading || !fareQuote) &&
              styles.disabledButton,
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.primaryButtonText}>Request Ride</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    backgroundColor: "#f8fafc",
  },
  card: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    gap: 10,
    padding: 22,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#ffffff",
  },
  title: {
    color: "#0f172a",
    fontSize: 28,
    fontWeight: "900",
  },
  description: {
    color: "#475569",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 8,
  },
  label: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "700",
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    backgroundColor: "#ffffff",
    color: "#0f172a",
    fontSize: 15,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  countryCode: {
    paddingHorizontal: 14,
    paddingTop: 14,
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: "#cbd5e1",
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
    backgroundColor: "#f1f5f9",
    color: "#334155",
    fontWeight: "700",
  },
  phoneInput: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    backgroundColor: "#ffffff",
    color: "#0f172a",
    fontSize: 15,
  },
  buttonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  secondaryButton: {
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 9,
    backgroundColor: "#f8fafc",
  },
  secondaryButtonText: {
    color: "#1e293b",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  pickupSelected: {
    borderColor: "#16a34a",
    backgroundColor: "#f0fdf4",
  },
  dropoffSelected: {
    borderColor: "#dc2626",
    backgroundColor: "#fef2f2",
  },
  mapHint: {
    marginTop: 4,
    color: "#475569",
    fontSize: 13,
  },
  map: {
    width: "100%",
    height: 380,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    overflow: "hidden",
  },
  quoteBox: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#f1f5f9",
  },
  quoteTitle: {
    marginBottom: 5,
    color: "#0f172a",
    fontSize: 16,
    fontWeight: "800",
  },
  quoteText: {
    color: "#475569",
    fontSize: 14,
    lineHeight: 20,
  },
  quoteFare: {
    color: "#166534",
    fontSize: 24,
    fontWeight: "900",
  },
  message: {
    color: "#b42318",
    fontSize: 14,
    lineHeight: 20,
  },
  successMessage: {
    color: "#166534",
  },
  primaryButton: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#dc2626",
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.6,
  },
});
