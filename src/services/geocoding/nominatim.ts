const BASE_URL = "https://nominatim.openstreetmap.org";
const HEADERS = { "User-Agent": "MatchTrainer/1.0 (mobile-app)", Accept: "application/json" };

interface ReverseResult {
  cidade: string;
  bairro: string;
  uf: string;
}

export async function reverseGeocodeNominatim(
  lat: number,
  lon: number
): Promise<ReverseResult | null> {
  try {
    const url = `${BASE_URL}/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=pt-BR&zoom=14`;
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address || {};
    const cidade =
      addr.city || addr.town || addr.municipality || addr.village || "";
    const bairro = addr.suburb || addr.neighbourhood || addr.quarter || "";
    const uf = addr.state || "";
    if (!cidade) return null;
    return { cidade, bairro, uf };
  } catch {
    return null;
  }
}

interface ForwardResult {
  latitude: number;
  longitude: number;
}

export async function forwardGeocodeNominatim(
  cidade: string,
  uf?: string
): Promise<ForwardResult | null> {
  try {
    const query = uf ? `${cidade}, ${uf}, Brasil` : `${cidade}, Brasil`;
    const url = `${BASE_URL}/search?q=${encodeURIComponent(query)}&format=json&limit=1&countrycodes=br&accept-language=pt-BR`;
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;
    const lat = parseFloat(data[0].lat);
    const lon = parseFloat(data[0].lon);
    if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
    return { latitude: lat, longitude: lon };
  } catch {
    return null;
  }
}
