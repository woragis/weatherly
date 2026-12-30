"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useGeolocation } from "@/hooks/use-geolocation";

export type Place = {
  label: string;
  latitude: number;
  longitude: number;
};

/**
 * Resolve o lugar atual: query params (?lat&lon&label) têm prioridade; depois a
 * última cidade escolhida (para não se perder ao trocar de tela); por fim, a
 * geolocalização do navegador.
 */
const LAST_PLACE = "weatherly:last-place";

export function loadLastPlace(): Place | null {
  try {
    const raw = localStorage.getItem(LAST_PLACE);
    return raw ? (JSON.parse(raw) as Place) : null;
  } catch {
    return null;
  }
}

export function saveLastPlace(place: Place) {
  try {
    localStorage.setItem(LAST_PLACE, JSON.stringify(place));
  } catch {
    // armazenamento indisponível: a escolha vale só para esta tela
  }
}

export function usePlace(): {
  place: Place | null;
  pending: boolean;
  errorMessage: string | null;
  requestGeo: () => void;
} {
  const params = useSearchParams();
  const lat = Number(params.get("lat"));
  const lon = Number(params.get("lon"));
  const label = params.get("label");
  const hasParams = Number.isFinite(lat) && Number.isFinite(lon) && !!label;

  // undefined: ainda não lemos o armazenamento; null: nada salvo
  const [saved, setSaved] = useState<Place | null | undefined>(undefined);

  useEffect(() => {
    if (hasParams) {
      saveLastPlace({ label: label as string, latitude: lat, longitude: lon });
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(loadLastPlace());
  }, [hasParams, label, lat, lon]);

  const geo = useGeolocation(!hasParams && saved === null);

  const place = useMemo<Place | null>(() => {
    if (hasParams) {
      return { label: label as string, latitude: lat, longitude: lon };
    }
    if (saved) return saved;
    if (geo.status === "granted" && geo.coords) {
      return {
        label: "Sua localização",
        latitude: geo.coords.latitude,
        longitude: geo.coords.longitude,
      };
    }
    return null;
  }, [hasParams, label, lat, lon, saved, geo.status, geo.coords]);

  return {
    place,
    pending:
      !hasParams && !saved && (saved === undefined || geo.status === "idle" || geo.status === "pending"),
    errorMessage: !hasParams && !saved ? geo.errorMessage : null,
    requestGeo: geo.request,
  };
}

export function placeQuery(place: Place): string {
  return `lat=${place.latitude}&lon=${place.longitude}&label=${encodeURIComponent(place.label)}`;
}
