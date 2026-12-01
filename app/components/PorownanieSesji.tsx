"use client";

import { najtrudniejszaOcena, czyUkonczonaWCalosci, poziomTrudnosci } from "../engine/gradeEngine";

type Przejscie = { trudnosc: string; stopien_ukonczenia: string };

type Sesja = {
  id: number;
  data_treningu: string;
  czas_trwania_min: number;
  kalorie_spalone: number | null;
  srednie_bpm: number | null;
  rpe: number | null;
  typ_sesji: string | null;
  przejscia: Przejscie[];
};

const LICZBA_SESJI = 8;

const NAZWY_TYPOW: Record<string, string> = {
  bouldering: "Bouldering",
  mix: "50:50",
};

type Wiersz = {
  id: number;
  data: string;
  typ: string;
  czas: number;
  drogi: number | null;
  najtrudniejsza: string | null;
  poziomNajtrudniejszej: number | null;
  rpe: number | null;
  obciazenie: number | null;
  kcal: number | null;
  bpm: number | null;
};

function przygotuj(sesje: Sesja[]): Wiersz[] {
  return [...sesje]
    .sort((a, b) => b.data_treningu.localeCompare(a.data_treningu) || b.id - a.id)
    .slice(0, LICZBA_SESJI)
    .map((s) => {
      const ukonczone = s.przejscia.filter((p) => czyUkonczonaWCalosci(p.stopien_ukonczenia));
      const najtrudniejsza = najtrudniejszaOcena(ukonczone.map((p) => p.trudnosc));
      return {
        id: s.id,
        data: s.data_treningu,
        typ: NAZWY_TYPOW[s.typ_sesji ?? ""] ?? "Wspinaczka",
        czas: s.czas_trwania_min,
        drogi: s.przejscia.length > 0 ? s.przejscia.length : null,
        najtrudniejsza,
        poziomNajtrudniejszej: najtrudniejsza ? poziomTrudnosci(najtrudniejsza, "kurtyki") : null,
        rpe: s.rpe,
        obciazenie: s.rpe != null ? s.czas_trwania_min * s.rpe : null,
        kcal: s.kalorie_spalone,
        bpm: s.srednie_bpm,
      };
    });
}

type KolumnaLiczbowa = "czas" | "drogi" | "poziomNajtrudniejszej" | "rpe" | "obciazenie" | "kcal" | "bpm";

function maksimum(wiersze: Wiersz[], klucz: KolumnaLiczbowa): number | null {
  const wartosci = wiersze.map((w) => w[klucz]).filter((v): v is number => v !== null);
  return wartosci.length > 1 ? Math.max(...wartosci) : null;
}

function srednia(wiersze: Wiersz[], klucz: KolumnaLiczbowa): number | null {
  const wartosci = wiersze.map((w) => w[klucz]).filter((v): v is number => v !== null);
  if (wartosci.length === 0) return null;
  return Math.round(wartosci.reduce((a, b) => a + b, 0) / wartosci.length);
}

function formatujDate(data: string): string {
  return new Date(data).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

export default function PorownanieSesji({ sesje }: { sesje: Sesja[] }) {
  const wiersze = przygotuj(sesje);

  if (wiersze.length === 0) {
    return <p className="text-gray-500 py-5">Brak sesji do porównania.</p>;
  }

  const najlepsze = {
    czas: maksimum(wiersze, "czas"),
    drogi: maksimum(wiersze, "drogi"),
    poziomNajtrudniejszej: maksimum(wiersze, "poziomNajtrudniejszej"),
    rpe: maksimum(wiersze, "rpe"),
    obciazenie: maksimum(wiersze, "obciazenie"),
    kcal: maksimum(wiersze, "kcal"),
    bpm: maksimum(wiersze, "bpm"),
  };

  function komorka(wartosc: number | string | null, klucz: KolumnaLiczbowa, liczba: number | null) {
    const najlepsza = liczba !== null && najlepsze[klucz] === liczba;
    return (
      <td className="py-2 px-3 text-right whitespace-nowrap">
        {wartosc === null ? (
          <span className="text-gray-300">—</span>
        ) : (
          <span className={najlepsza ? "rounded-full bg-green-100 text-green-800 px-2 py-0.5 font-semibold" : ""}>
            {wartosc}
          </span>
        )}
      </td>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 text-xs border-b border-gray-200">
              <th className="py-2 px-3 text-left font-medium">Sesja</th>
              <th className="py-2 px-3 text-right font-medium">Czas (min)</th>
              <th className="py-2 px-3 text-right font-medium">Drogi</th>
              <th className="py-2 px-3 text-right font-medium">Najtrudniejsza</th>
              <th className="py-2 px-3 text-right font-medium">RPE</th>
              <th className="py-2 px-3 text-right font-medium">Obciążenie</th>
              <th className="py-2 px-3 text-right font-medium">kcal</th>
              <th className="py-2 px-3 text-right font-medium">bpm</th>
            </tr>
          </thead>
          <tbody>
            {wiersze.map((w) => (
              <tr key={w.id} className="border-b border-gray-100">
                <td className="py-2 px-3 whitespace-nowrap">
                  <strong>{formatujDate(w.data)}</strong>
                  <span className="text-gray-500 text-xs ml-1.5">{w.typ}</span>
                </td>
                {komorka(w.czas, "czas", w.czas)}
                {komorka(w.drogi, "drogi", w.drogi)}
                {komorka(w.najtrudniejsza, "poziomNajtrudniejszej", w.poziomNajtrudniejszej)}
                {komorka(w.rpe, "rpe", w.rpe)}
                {komorka(w.obciazenie, "obciazenie", w.obciazenie)}
                {komorka(w.kcal, "kcal", w.kcal)}
                {komorka(w.bpm, "bpm", w.bpm)}
              </tr>
            ))}
            <tr className="text-gray-600 bg-gray-50">
              <td className="py-2 px-3 font-medium">Średnia</td>
              <td className="py-2 px-3 text-right">{srednia(wiersze, "czas") ?? "—"}</td>
              <td className="py-2 px-3 text-right">{srednia(wiersze, "drogi") ?? "—"}</td>
              <td className="py-2 px-3 text-right text-gray-300">—</td>
              <td className="py-2 px-3 text-right">{srednia(wiersze, "rpe") ?? "—"}</td>
              <td className="py-2 px-3 text-right">{srednia(wiersze, "obciazenie") ?? "—"}</td>
              <td className="py-2 px-3 text-right">{srednia(wiersze, "kcal") ?? "—"}</td>
              <td className="py-2 px-3 text-right">{srednia(wiersze, "bpm") ?? "—"}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-gray-500 text-xs mt-2">
        Ostatnie {wiersze.length} sesji, najnowsze u góry. Zielone tło: najwyższa wartość w kolumnie.
        Obciążenie = czas × RPE.
      </p>
    </div>
  );
}
