"use client";

import { useState, useEffect } from "react";
import { supabase } from "../supabaseclient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { pobierzUstawienia } from "../engine/ustawieniaEngine";
import { Check, X, ChevronLeft, ChevronRight, HeartPulse } from "lucide-react";
import { useCzyTelefon } from "./useCzyTelefon";
import { KOLOR_FIZJO, TLO_FIZJO } from "./fizjoStyl";
import ZapisWynikowFizjo from "./ZapisWynikowFizjo";
import {
  zapewnijTydzien,
  poniedzialekISO,
  dodajDniISO,
  dataZISO,
  numerTygodniaISO,
  zakresTygodnia,
} from "../engine/planTygodniaEngine";

const DNI_TYGODNIA = ["Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota", "Niedziela"];
const DNI_KROTKO = ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Nd"];
const KROK_HISTORII = 4;
const LICZBA_TYGODNI_DO_PRZODU = 3;

type Blok = {
  id: number;
  dzien_tygodnia: number;
  godzina_start: string;
  tytul: string;
  tydzien_start: string;
  linia_id: string;
  zestaw_id: number | null;
  kategorie_treningowe: { nazwa: string; kolor: string } | null;
  zestawy_cwiczen: { typ: "trening" | "fizjo" } | null;
};

type Wykonanie = {
  id: number;
  blok_id: number;
  tydzien_start: string;
};

type Wiersz = {
  klucz: string;
  dzien: number;
  linia: string;
  tytul: string;
  godzinaStart: string;
  kolor: string;
  fizjo: boolean;
};

// Ile dni minęło od zaplanowanego dnia bloku (0 = dziś, ujemne = jeszcze przed nami).
function dniPoTerminie(blok: Blok): number {
  const dzienBloku = dataZISO(blok.tydzien_start);
  dzienBloku.setDate(dzienBloku.getDate() + blok.dzien_tygodnia);
  dzienBloku.setHours(0, 0, 0, 0);
  const dzis = new Date();
  dzis.setHours(0, 0, 0, 0);
  return Math.round((dzis.getTime() - dzienBloku.getTime()) / 86400000);
}

function terminUplynal(blok: Blok, dniNaWykonanie: number): boolean {
  return dniPoTerminie(blok) >= dniNaWykonanie;
}

// Ile dni zostało na dokończenie zaległego bloku (null = blok nie jest jeszcze zaległy albo okno minęło).
function pozostaleDni(blok: Blok, dniNaWykonanie: number): number | null {
  const po = dniPoTerminie(blok);
  if (po < 1) return null;
  const zostalo = dniNaWykonanie - po;
  return zostalo > 0 ? zostalo : null;
}

function czyFizjo(blok: Blok): boolean {
  return blok.zestawy_cwiczen?.typ === "fizjo";
}

function dniSlownie(n: number): string {
  return n === 1 ? "1 dzień" : `${n} dni`;
}

export default function SledzenieRealizacji() {
  const [bloki, setBloki] = useState<Blok[]>([]);
  const [wykonania, setWykonania] = useState<Wykonanie[]>([]);
  const [zapisaneTygodnie, setZapisaneTygodnie] = useState<Set<string>>(new Set());
  const [ladowanie, setLadowanie] = useState(true);
  const [bladPobierania, setBladPobierania] = useState("");
  const [pokazHistorie, setPokazHistorie] = useState(false);
  const [liczbaTygodniHistorii, setLiczbaTygodniHistorii] = useState(KROK_HISTORII);
  const [dniNaWykonanie, setDniNaWykonanie] = useState(7);
  const czyTelefon = useCzyTelefon();
  // Tydzień wybrany w widoku telefonu (null = bieżący).
  const [wybranyTydzien, setWybranyTydzien] = useState<string | null>(null);
  // Blok fizjoterapii, dla którego otwarty jest panel zapisu wyników.
  const [panelFizjoBlokId, setPanelFizjoBlokId] = useState<number | null>(null);

  useEffect(() => {
    zaladuj();
  }, []);

  async function zaladuj() {
    pobierzUstawienia().then((u) => setDniNaWykonanie(u.dni_na_wykonanie_bloku));
    try {
      await zapewnijTydzien(poniedzialekISO(new Date()));
    } catch (e) {
      console.error("Błąd przygotowania bieżącego tygodnia:", e);
      setBladPobierania("Nie udało się przygotować planu bieżącego tygodnia. Odśwież stronę.");
      setLadowanie(false);
      return;
    }

    const [blokiRes, wykonaniaRes, tygodnieRes] = await Promise.all([
      supabase
        .from("bloki_tygodniowe")
        .select(
          "id, dzien_tygodnia, godzina_start, tytul, tydzien_start, linia_id, zestaw_id, kategorie_treningowe(nazwa, kolor), zestawy_cwiczen(typ)"
        )
        .not("tydzien_start", "is", null)
        .eq("pomijaj_w_realizacji", false),
      supabase.from("wykonania_blokow").select("id, blok_id, tydzien_start"),
      supabase.from("tygodnie_planu").select("tydzien_start"),
    ]);

    if (blokiRes.error || wykonaniaRes.error || tygodnieRes.error) {
      console.error(
        "Błąd pobierania:",
        blokiRes.error ?? wykonaniaRes.error ?? tygodnieRes.error
      );
      setBladPobierania("Nie udało się pobrać danych. Sprawdź połączenie i odśwież stronę.");
      setLadowanie(false);
      return;
    }

    setBloki(blokiRes.data as unknown as Blok[]);
    setWykonania(wykonaniaRes.data as Wykonanie[]);
    setZapisaneTygodnie(
      new Set((tygodnieRes.data ?? []).map((t) => t.tydzien_start as string))
    );
    setLadowanie(false);
  }

  async function przelaczWykonanie(blok: Blok) {
    const istniejace = wykonania.find((w) => w.blok_id === blok.id);

    if (istniejace) {
      const { error } = await supabase.from("wykonania_blokow").delete().eq("id", istniejace.id);
      if (error) {
        console.error("Błąd usuwania wykonania:", error);
        setBladPobierania("Nie udało się zaktualizować. Spróbuj ponownie.");
        return;
      }
      setWykonania((poprzednie) => poprzednie.filter((w) => w.id !== istniejace.id));
    } else {
      const { data, error } = await supabase
        .from("wykonania_blokow")
        .insert({ blok_id: blok.id, tydzien_start: blok.tydzien_start })
        .select()
        .single();

      if (error) {
        console.error("Błąd zapisu wykonania:", error);
        setBladPobierania("Nie udało się zaktualizować. Spróbuj ponownie.");
        return;
      }
      setWykonania((poprzednie) => [...poprzednie, data as Wykonanie]);
      if (czyFizjo(blok)) setPanelFizjoBlokId(blok.id);
    }
  }

  if (ladowanie) return <p className="text-gray-500">Ładowanie...</p>;
  if (bladPobierania) return <p className="text-red-600">{bladPobierania}</p>;

  const biezacy = poniedzialekISO(new Date());

  // Tygodnie, dla których istnieją bloki (używane do nawigacji po historii na telefonie).
  const tygodnieZDanymi = new Set(bloki.map((b) => b.tydzien_start));

  // Przyszłe tygodnie pokazujemy tylko wtedy, gdy mają już własny plan.
  const przyszle: string[] = [];
  for (let i = 1; i <= LICZBA_TYGODNI_DO_PRZODU; i++) {
    const t = dodajDniISO(biezacy, 7 * i);
    if (zapisaneTygodnie.has(t)) przyszle.push(t);
  }

  // Telefon: jeden tydzień naraz, nawigacja strzałkami po tygodniach z danymi.
  const tygodnieNawigacji = [
    ...[...tygodnieZDanymi].filter((t) => t < biezacy).sort(),
    biezacy,
    ...przyszle,
  ];
  const aktywnyTydzien =
    wybranyTydzien && tygodnieNawigacji.includes(wybranyTydzien) ? wybranyTydzien : biezacy;
  const indeksAktywnego = tygodnieNawigacji.indexOf(aktywnyTydzien);

  // Komputer: historia (jeśli rozwinięta) → bieżący tydzień → przyszłe tygodnie.
  const tygodnie: string[] = [];

  if (czyTelefon) {
    tygodnie.push(aktywnyTydzien);
  } else {
    if (pokazHistorie) {
      for (let i = liczbaTygodniHistorii; i >= 1; i--) {
        tygodnie.push(dodajDniISO(biezacy, -7 * i));
      }
    }
    tygodnie.push(biezacy, ...przyszle);
  }

  const pokazane = new Set(tygodnie);
  const blokiPokazane = bloki
    .filter((b) => pokazane.has(b.tydzien_start))
    .sort((a, b) => a.tydzien_start.localeCompare(b.tydzien_start));

  const mapaBlokow = new Map<string, Blok>();
  const mapaWierszy = new Map<string, Wiersz>();

  for (const b of blokiPokazane) {
    mapaBlokow.set(`${b.tydzien_start}|${b.linia_id}|${b.dzien_tygodnia}`, b);
    // Późniejszy tydzień nadpisuje nazwę, więc wiersz pokazuje najnowszą.
    mapaWierszy.set(`${b.dzien_tygodnia}|${b.linia_id}`, {
      klucz: `${b.dzien_tygodnia}|${b.linia_id}`,
      dzien: b.dzien_tygodnia,
      linia: b.linia_id,
      tytul: b.tytul,
      godzinaStart: b.godzina_start,
      kolor: czyFizjo(b) ? KOLOR_FIZJO : b.kategorie_treningowe?.kolor ?? "#9ca3af",
      fizjo: czyFizjo(b),
    });
  }

  const wszystkieWiersze = Array.from(mapaWierszy.values());

  const niezrealizowane = blokiPokazane
    .filter((b) => !wykonania.some((w) => w.blok_id === b.id) && terminUplynal(b, dniNaWykonanie))
    .sort(
      (a, b) =>
        b.tydzien_start.localeCompare(a.tydzien_start) || b.dzien_tygodnia - a.dzien_tygodnia
    );

  if (wszystkieWiersze.length === 0) {
    return (
      <p className="text-gray-500 py-5">
        Dodaj bloki w Harmonogramie tygodniowym, żeby zacząć śledzić ich realizację.
      </p>
    );
  }

  return (
    <Card className="p-2 md:p-4 overflow-x-auto">
      {czyTelefon ? (
        <div className="flex items-center justify-between gap-2 mb-3">
          <Button
            variant="outline"
            size="icon"
            aria-label="Poprzedni tydzień"
            disabled={indeksAktywnego <= 0}
            onClick={() => setWybranyTydzien(tygodnieNawigacji[indeksAktywnego - 1])}
          >
            <ChevronLeft size={18} />
          </Button>
          <button
            type="button"
            onClick={() => setWybranyTydzien(null)}
            title="Wróć do bieżącego tygodnia"
            className="rounded-full bg-gray-900 px-4 py-1.5 text-center text-sm text-white"
          >
            T{numerTygodniaISO(dataZISO(aktywnyTydzien))} · {zakresTygodnia(aktywnyTydzien)}
            {aktywnyTydzien === biezacy && <span className="block text-[10px] opacity-70">bieżący tydzień</span>}
            {aktywnyTydzien < biezacy && <span className="block text-[10px] opacity-70">minął · dotknij, by wrócić</span>}
            {aktywnyTydzien > biezacy && <span className="block text-[10px] opacity-70">przyszły · dotknij, by wrócić</span>}
          </button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Następny tydzień"
            disabled={indeksAktywnego >= tygodnieNawigacji.length - 1}
            onClick={() => setWybranyTydzien(tygodnieNawigacji[indeksAktywnego + 1])}
          >
            <ChevronRight size={18} />
          </Button>
        </div>
      ) : (
        <div className="flex justify-end mb-3">
          <Button variant="outline" size="sm" onClick={() => setPokazHistorie(!pokazHistorie)}>
            {pokazHistorie ? "Ukryj historię" : "Pokaż historię"}
          </Button>
        </div>
      )}

      <table className="text-sm border-collapse">
        <thead>
          <tr>
            <th className="text-left p-2 border-b border-gray-200 sticky left-0 bg-white">Dzień</th>
            <th className="text-left p-2 border-b border-gray-200">Aktywność</th>
            {tygodnie.map((t) => (
              <th key={t} className="p-2 border-b border-gray-200 text-center min-w-[90px]">
                <div>
                  T{numerTygodniaISO(dataZISO(t))}
                  {t === biezacy && <span className="text-blue-600"> · dziś</span>}
                </div>
                <div className="text-xs font-normal text-gray-400">{zakresTygodnia(t)}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DNI_TYGODNIA.map((nazwaDnia, dzienIndex) => {
            const wierszeDnia = wszystkieWiersze
              .filter((w) => w.dzien === dzienIndex)
              .sort((a, b) => a.godzinaStart.localeCompare(b.godzinaStart));
            if (wierszeDnia.length === 0) return null;

            const tloParzyste = dzienIndex % 2 === 0 ? "bg-white" : "bg-gray-50";

            return wierszeDnia.map((wiersz, i) => (
              <tr
                key={wiersz.klucz}
                className={tloParzyste}
                style={wiersz.fizjo ? { backgroundImage: TLO_FIZJO } : undefined}
              >
                {i === 0 && (
                  <td
                    rowSpan={wierszeDnia.length}
                    className={`p-2 border-t-2 border-gray-300 align-top font-bold text-gray-700 sticky left-0 ${tloParzyste}`}
                  >
                    {czyTelefon ? DNI_KROTKO[dzienIndex] : nazwaDnia}
                  </td>
                )}
                <td className={`p-2 ${i === 0 ? "border-t-2 border-gray-300" : "border-t border-gray-100"}`}>
                  {wiersz.fizjo ? (
                    <HeartPulse size={13} className="inline-block mr-2 -mt-0.5" style={{ color: KOLOR_FIZJO }} />
                  ) : (
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-2"
                      style={{ backgroundColor: wiersz.kolor }}
                    />
                  )}
                  {wiersz.tytul}
                </td>
                {tygodnie.map((t) => {
                  const blok = mapaBlokow.get(`${t}|${wiersz.linia}|${wiersz.dzien}`);
                  const wykonano = blok ? wykonania.some((w) => w.blok_id === blok.id) : false;
                  const przegapiony = blok ? !wykonano && terminUplynal(blok, dniNaWykonanie) : false;
                  const zostalo = blok && !wykonano ? pozostaleDni(blok, dniNaWykonanie) : null;

                  return (
                    <td
                      key={t}
                      className={`p-2 text-center ${i === 0 ? "border-t-2 border-gray-300" : "border-t border-gray-100"}`}
                    >
                      {blok ? (
                        <>
                        <button
                          onClick={() => przelaczWykonanie(blok)}
                          title={
                            przegapiony
                              ? "Termin minął — nie oznaczono jako wykonane"
                              : zostalo != null
                              ? `Zaległe — zostało ${dniSlownie(zostalo)} na wykonanie`
                              : undefined
                          }
                          className={`w-6 h-6 rounded-md border flex items-center justify-center mx-auto transition-colors ${
                            wykonano
                              ? wiersz.fizjo
                                ? "bg-emerald-600 border-emerald-600 text-white"
                                : "bg-green-600 border-green-600 text-white"
                              : przegapiony
                              ? "bg-red-50 border-red-300 text-red-500 hover:border-red-400"
                              : zostalo != null
                              ? "bg-amber-50 border-amber-300 text-amber-700 hover:border-amber-400"
                              : "border-gray-300 hover:border-gray-400"
                          }`}
                        >
                          {wykonano ? (
                            <Check size={14} />
                          ) : przegapiony ? (
                            <X size={14} />
                          ) : zostalo != null ? (
                            <span className="text-xs font-semibold">{zostalo}</span>
                          ) : null}
                        </button>
                        {wiersz.fizjo && wykonano && (
                          <button
                            type="button"
                            onClick={() => setPanelFizjoBlokId(blok.id)}
                            className="block mx-auto mt-0.5 text-[10px] text-emerald-700 underline"
                          >
                            wyniki
                          </button>
                        )}
                        </>
                      ) : (
                        <div
                          className="w-6 h-6 flex items-center justify-center mx-auto text-gray-300"
                          title="Tego bloku nie było w planie tego tygodnia"
                        >
                          —
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ));
          })}
        </tbody>
      </table>

      {panelFizjoBlokId !== null &&
        (() => {
          const blokPanelu = bloki.find((b) => b.id === panelFizjoBlokId);
          if (!blokPanelu || blokPanelu.zestaw_id === null) return null;
          return (
            <ZapisWynikowFizjo
              key={blokPanelu.id}
              zestawId={blokPanelu.zestaw_id}
              tytul={blokPanelu.tytul}
              zamknijAction={() => setPanelFizjoBlokId(null)}
            />
          );
        })()}

      <p className="mt-3 text-xs text-gray-500">
        Zaległy blok ma {dniSlownie(dniNaWykonanie)} od zaplanowanego dnia — liczba w żółtym polu to
        pozostałe dni. Po tym czasie trafia do niezrealizowanych.
      </p>

      {niezrealizowane.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Niezrealizowane ({niezrealizowane.length})
          </h3>
          <ul className="space-y-1">
            {niezrealizowane.map((b) => (
              <li key={b.id} className="flex items-center gap-2 text-sm text-gray-600">
                <span className="w-5 h-5 rounded-md bg-red-50 border border-red-300 text-red-500 flex items-center justify-center shrink-0">
                  <X size={12} />
                </span>
                <span>
                  {b.tytul}
                  <span className="text-gray-400">
                    {" "}
                    · {DNI_TYGODNIA[b.dzien_tygodnia]}, T{numerTygodniaISO(dataZISO(b.tydzien_start))} (
                    {zakresTygodnia(b.tydzien_start)})
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {pokazHistorie && !czyTelefon && (
        <div className="mt-4 flex gap-2">
          <Button
            variant="outline"
            onClick={() => setLiczbaTygodniHistorii((n) => Math.max(KROK_HISTORII, n - KROK_HISTORII))}
            disabled={liczbaTygodniHistorii <= KROK_HISTORII}
          >
            Pokaż mniej historii
          </Button>
          <Button
            variant="outline"
            onClick={() => setLiczbaTygodniHistorii((n) => n + KROK_HISTORII)}
          >
            Pokaż więcej historii
          </Button>
        </div>
      )}
    </Card>
  );
}