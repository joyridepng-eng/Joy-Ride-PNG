const configuredApiUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim();

if (
  process.env.EXPO_PUBLIC_JOYRIDE_VARIANT === "safety-test" &&
  configuredApiUrl !== "https://joyride-safety-test-api.onrender.com"
) {
  throw new Error("Safety Test backend configuration is invalid.");
}

const normalizedConfiguredApiUrl = configuredApiUrl?.replace(/\/+$/, "");
const resolvedApiUrl =
  normalizedConfiguredApiUrl ===
  "https://explore-png-api.onrender.com"
    ? "https://joy-ride-png.onrender.com"
    : normalizedConfiguredApiUrl;

export const API_BASE_URL =
  resolvedApiUrl && resolvedApiUrl.length > 0
    ? resolvedApiUrl
    : "https://joy-ride-png.onrender.com";
