import { supabase } from "../supabaseclient";
import { SKALA_KURTYKI } from "./gradeEngine";

export type ZakladkaPlannera =
  | "harmonogram"
  | "realizacja"
  | "cele"
  | "projekty"
  | "zestawy";

export type Ustawienia = {
  domyslna_zakladka_plannera: ZakladkaPlannera;
  dni_na_wykonanie_bloku: number;
  zarzadzanie_kompetencjami: boolean;
  /** Poziom zadeklarowany przez wspinacza (skala Kurtyki), punkt startowy Mega Celu. null = jeszcze nie określony. */
  poziom_wspinaczkowy: string | null;
};

export const ZAKLADKI_PLANNERA: { klucz: ZakladkaPlannera; etykieta: string }[] = [
  { klucz: "harmonogram", etykieta: "Harmonogram tygodniowy" },
  { klucz: "realizacja", etykieta: "Realizacja" },
  { klucz: "cele", etykieta: "Cele" },
  { klucz: "projekty", etykieta: "Projekty" },
  { klucz: "zestawy", etykieta: "Zestawy" },
];

export const MIN_DNI = 1;
export const MAX_DNI = 60;

export const DOMYSLNE_USTAWIENIA: Ustawienia = {
  domyslna_zakladka_plannera: "harmonogram",
  dni_na_wykonanie_bloku: 7,
  zarzadzanie_kompetencjami: false,
  poziom_wspinaczkowy: null,
};

function poprawneUstawienia(surowe: Record<string, unknown> | null): Ustawienia {
  const zakladka =
    ZAKLADKI_PLANNERA.find((z) => z.klucz === surowe?.domyslna_zakladka_plannera)?.klucz ??
    DOMYSLNE_USTAWIENIA.domyslna_zakladka_plannera;

  const dni = Number(surowe?.dni_na_wykonanie_bloku);
  const poprawneDni =
    Number.isInteger(dni) && dni >= MIN_DNI && dni <= MAX_DNI
      ? dni
      : DOMYSLNE_USTAWIENIA.dni_na_wykonanie_bloku;

  return {
    domyslna_zakladka_plannera: zakladka,
    dni_na_wykonanie_bloku: poprawneDni,
    zarzadzanie_kompetencjami:
      typeof surowe?.zarzadzanie_kompetencjami === "boolean"
        ? surowe.zarzadzanie_kompetencjami
        : DOMYSLNE_USTAWIENIA.zarzadzanie_kompetencjami,
    poziom_wspinaczkowy:
      SKALA_KURTYKI.find((o) => o === surowe?.poziom_wspinaczkowy) ??
      DOMYSLNE_USTAWIENIA.poziom_wspinaczkowy,
  };
}

/** Zwraca zapisane ustawienia albo wartości domyślne (gdy brak zapisu lub błąd). */
export async function pobierzUstawienia(): Promise<Ustawienia> {
  const { data, error } = await supabase
    .from("ustawienia_uzytkownika")
    .select(
      "domyslna_zakladka_plannera, dni_na_wykonanie_bloku, zarzadzanie_kompetencjami, poziom_wspinaczkowy"
    )
    .maybeSingle();

  if (error) {
    console.error("Błąd pobierania ustawień:", error);
    return DOMYSLNE_USTAWIENIA;
  }
  return poprawneUstawienia(data as Record<string, unknown> | null);
}

/** Zapisuje ustawienia. Zwraca komunikat błędu albo null, gdy się udało. */
export async function zapiszUstawienia(ustawienia: Ustawienia): Promise<string | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return "Nie udało się zidentyfikować użytkownika. Zaloguj się ponownie.";

  const { error } = await supabase.from("ustawienia_uzytkownika").upsert(
    { user_id: user.id, ...ustawienia, updated_at: new Date().toISOString() },
    { onConflict: "user_id" }
  );

  if (error) {
    console.error("Błąd zapisu ustawień:", error);
    return "Nie udało się zapisać ustawień. Spróbuj ponownie.";
  }
  return null;
}

/** Zapisuje sam poziom wspinaczkowy, nie ruszając pozostałych ustawień. */
export async function zapiszPoziomWspinaczkowy(poziom: string | null): Promise<string | null> {
  const biezace = await pobierzUstawienia();
  return zapiszUstawienia({ ...biezace, poziom_wspinaczkowy: poziom });
}
