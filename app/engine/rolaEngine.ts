"use client";

import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "../supabaseclient";

export type Rola = "wspinacz" | "trener";

export const ROLE: { klucz: Rola; etykieta: string; opis: string }[] = [
  {
    klucz: "wspinacz",
    etykieta: "Wspinacz",
    opis: "Domyślna rola: cała aplikacja do własnego treningu (Home, Planner, Statystyki, Sesje).",
  },
  {
    klucz: "trener",
    etykieta: "Trener",
    opis: "Dodaje panel trenera do zarządzania treningiem grupy. Własny trening nadal jest dostępny.",
  },
];

// Jedna wspólna kopia roli dla menu, Profilu i panelu trenera.
let aktualnaRola: Rola = "wspinacz";
let pobrano = false;
const sluchacze = new Set<() => void>();

function powiadom() {
  sluchacze.forEach((s) => s());
}

function subskrybuj(sluchacz: () => void) {
  sluchacze.add(sluchacz);
  return () => {
    sluchacze.delete(sluchacz);
  };
}

async function pobierzRole() {
  const { data: sesja } = await supabase.auth.getSession();
  if (!sesja.session) return;
  const { data, error } = await supabase.rpc("pobierz_moja_role");
  if (error) {
    console.error("Błąd pobierania roli:", error);
    return;
  }
  aktualnaRola = data === "trener" ? "trener" : "wspinacz";
  pobrano = true;
  powiadom();
}

/** Zapisuje rolę; zwraca komunikat błędu albo null. */
export async function zapiszRole(rola: Rola): Promise<string | null> {
  const { error } = await supabase.rpc("ustaw_moja_role", { p_rola: rola });
  if (error) {
    console.error("Błąd zapisu roli:", error);
    return "Nie udało się zapisać roli. Spróbuj ponownie.";
  }
  aktualnaRola = rola;
  pobrano = true;
  powiadom();
  return null;
}

/** Rola zalogowanego użytkownika (domyślnie "wspinacz", także zanim się wczyta). */
export function useRola(): { rola: Rola; wczytana: boolean } {
  const rola = useSyncExternalStore(subskrybuj, () => aktualnaRola, () => "wspinacz" as Rola);
  const wczytana = useSyncExternalStore(subskrybuj, () => pobrano, () => false);

  useEffect(() => {
    if (!pobrano) pobierzRole();
    const { data: listener } = supabase.auth.onAuthStateChange((zdarzenie) => {
      if (zdarzenie === "SIGNED_OUT") {
        aktualnaRola = "wspinacz";
        pobrano = false;
        powiadom();
      } else if (zdarzenie === "SIGNED_IN") {
        pobierzRole();
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  return { rola, wczytana };
}
