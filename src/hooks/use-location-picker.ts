import { useCallback, useRef, useState } from "react";
import * as Location from "expo-location";
import {
  forwardGeocodeNominatim,
  reverseGeocodeNominatim,
} from "../services/geocoding/nominatim";

export interface LocationData {
  latitude: number;
  longitude: number;
  cidade: string;
  bairro: string;
}

export type GPSMotivo =
  | "servico_desligado"
  | "permissao_negada"
  | "timeout"
  | "erro_gps";

export type GPSResult =
  | { ok: true; data: LocationData }
  | { ok: false; motivo: GPSMotivo };

const GPS_TIMEOUT_MS = 8000;
const DEBOUNCE_MS = 800;

export function useLocationPicker() {
  const [buscando, setBuscando] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const buscarPorGPS = useCallback(async (): Promise<GPSResult> => {
    setBuscando(true);
    try {
      const servicesOk = await Location.hasServicesEnabledAsync();
      if (!servicesOk) return { ok: false, motivo: "servico_desligado" };

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return { ok: false, motivo: "permissao_negada" };

      let coords: { latitude: number; longitude: number } | null = null;

      try {
        const loc = await Promise.race([
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }),
          new Promise<never>((_, rej) =>
            setTimeout(() => rej(new Error("timeout")), GPS_TIMEOUT_MS)
          ),
        ]);
        coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      } catch {
        const last = await Location.getLastKnownPositionAsync();
        if (last) {
          coords = { latitude: last.coords.latitude, longitude: last.coords.longitude };
        }
      }

      if (!coords) return { ok: false, motivo: "timeout" };

      let cidade = "";
      let bairro = "";

      try {
        const reverse = await Location.reverseGeocodeAsync(coords);
        if (reverse?.[0]) {
          cidade = reverse[0].city || reverse[0].subregion || "";
          bairro = reverse[0].district || reverse[0].name || "";
        }
      } catch {
        // expo reverse failed, try Nominatim
      }

      if (!cidade) {
        const nom = await reverseGeocodeNominatim(coords.latitude, coords.longitude);
        if (nom) {
          cidade = nom.cidade;
          if (!bairro) bairro = nom.bairro;
        }
      }

      return { ok: true, data: { ...coords, cidade, bairro } };
    } catch {
      return { ok: false, motivo: "erro_gps" };
    } finally {
      setBuscando(false);
    }
  }, []);

  const buscarCoordenadaPorCidade = useCallback(
    async (
      cidade: string,
      uf?: string
    ): Promise<{ latitude: number; longitude: number } | null> => {
      return forwardGeocodeNominatim(cidade, uf);
    },
    []
  );

  const resolverCidadeDebounced = useCallback(
    (
      cidade: string,
      onResult: (lat: number, lon: number) => void
    ) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (!cidade.trim() || cidade.trim().length < 3) return;
      debounceRef.current = setTimeout(async () => {
        const result = await forwardGeocodeNominatim(cidade.trim());
        if (result) onResult(result.latitude, result.longitude);
      }, DEBOUNCE_MS);
    },
    []
  );

  return { buscando, buscarPorGPS, buscarCoordenadaPorCidade, resolverCidadeDebounced };
}
