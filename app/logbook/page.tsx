"use client";

import { Card } from "@/components/ui/card";
import { useState, useEffect } from "react";
import { supabase } from "../supabaseclient";
import {
  policzProgresjeProsta,
  policzProgresjeWCzasiePoStylu,
  policzAktywnoscWCzasie,
  policzIntensywnoscBoulderingu,
  policzAktywnoscRazem,
} from "../engine/progressionEngine";
import PasekTrudnosciProsty from "../components/PasekTrudnosciProsty";
import WykresProgresjiStylow from "../components/WykresProgresjiStylow";
import WykresPomiarowCiala from "../components/WykresPomiarowCiala";
import WykresAktywnosci from "../components/WykresAktywnosci";
import WykresAktywnosciRazem from "../components/WykresAktywnosciRazem";
import WyborTypuSesji, { TypSesji } from "../components/WyborTypuSesji";
import { Loader2 } from "lucide-react";
import WykresObciazenia from "../components/WykresObciazenia";
import WolumenTreningowy from "../components/WolumenTreningowy";
import PiramidaTrudnosci from "../components/PiramidaTrudnosci";
import PorownanieSesji from "../components/PorownanieSesji";
import { najtrudniejszaOcena, czyUkonczonaWCalosci } from "../engine/gradeEngine";


type Przejscie = {
  id: number;
  nazwa_drogi: string;
  trudnosc: string;
  styl: string;
  stopien_ukonczenia: string;
  blok: boolean;
};

type Sesja = {
  id: number;
  data_treningu: string;
  miejsce: string;
  czas_trwania_min: number;
  kalorie_spalone: number | null;
  srednie_bpm: number | null;
  rpe: number | null;
  typ_sesji: TypSesji | null;
  przejscia: Przejscie[];
};

export default function Statystyki() {
  const [sesje, setSesje] = useState<Sesja[]>([]);
  const [bladPobierania, setBladPobierania] = useState("");
  const [ladowanie, setLadowanie] = useState(true);
  const [widokAktywnosci, setWidokAktywnosci] = useState<TypSesji | "razem">("sportowa");

  useEffect(() => {
    pobierzDane();
  }, []);

  async function pobierzDane() {
    const { data, error } = await supabase
      .from("sesje")
      .select("*, przejscia(*)")
      .order("data_treningu", { ascending: false });

    if (error) {
      console.error("Błąd pobierania:", error);
      setBladPobierania("Nie udało się pobrać danych. Sprawdź połączenie i odśwież stronę.");
      setLadowanie(false);
      return;
    }
    setSesje(data as Sesja[]);
    setLadowanie(false);
  }

  const wszystkiePrzejscia = sesje.flatMap((s) => s.przejscia);
  const calkowitaLiczbaPrzejsc = wszystkiePrzejscia.length;

  const przejsciaUkonczone = wszystkiePrzejscia.filter((p) => czyUkonczonaWCalosci(p.stopien_ukonczenia));

  const ocenyRP = przejsciaUkonczone.filter((p) => p.styl === "RP").map((p) => p.trudnosc);
  const ocenyOS = przejsciaUkonczone.filter((p) => p.styl === "OS").map((p) => p.trudnosc);
  const ocenyWedka = przejsciaUkonczone.filter((p) => p.styl === "Wędka").map((p) => p.trudnosc);

  const najtrudniejszaRP = najtrudniejszaOcena(ocenyRP) ?? "—";
  const najtrudniejszaOS = najtrudniejszaOcena(ocenyOS) ?? "—";
  const najtrudniejszaWedka = najtrudniejszaOcena(ocenyWedka) ?? "—";

  const liczbaWedka = wszystkiePrzejscia.filter((p) => p.styl === "Wędka").length;
  const liczbaZDolem = wszystkiePrzejscia.filter(
    (p) => p.styl === "OS" || p.styl === "RP" || p.styl === "Projekt"
  ).length;

  const progresja = policzProgresjeProsta(przejsciaUkonczone);
  const sesjeUkonczone = sesje.map((s) => ({
    ...s,
    // Wykres uwzględnia drogi ukończone w całości (także z blokiem); Flash traktujemy jak OS.
    // Projekt przejęty tylko w części trafia na osobną linię "ProjektCzesc".
    przejscia: s.przejscia.flatMap((p) => {
      if (czyUkonczonaWCalosci(p.stopien_ukonczenia)) {
        return [p.styl === "Flash" ? { ...p, styl: "OS" } : p];
      }
      return p.styl === "Projekt" ? [{ ...p, styl: "ProjektCzesc" }] : [];
    }),
  }));
  const progresjaWCzasie = policzProgresjeWCzasiePoStylu(sesjeUkonczone);

  const sesjeSportowe = sesje.filter((s) => s.typ_sesji !== "bouldering");
    const sesjeBoulderingu = sesje.filter(
    (s) => s.typ_sesji === "bouldering" || s.typ_sesji === "mix"
  );
  const aktywnoscSportowa = policzAktywnoscWCzasie(sesjeSportowe).map((p) => ({
    data: p.data,
    wartosc: p.liczbaPrzejsc,
  }));
  const aktywnoscBoulderingu = policzIntensywnoscBoulderingu(sesjeBoulderingu);
  const aktywnoscRazem = policzAktywnoscRazem(sesje);

  return (
    <main className="p-4 md:p-10 font-sans">
            <h1 className="text-3xl font-bold">Statystyki</h1>
      <p className="text-gray-500">Twoja progresja, aktywność i skład ciała</p>

      {ladowanie ? (
        <div className="flex items-center gap-2 text-gray-500 mt-8">
          <Loader2 className="animate-spin" size={20} />
          Ładowanie danych...
        </div>
      ) : bladPobierania ? (
        <p className="text-red-600 mt-8">{bladPobierania}</p>
      ) : (
        <>
          <h2 className="text-xl font-bold mt-5">Progresja w czasie</h2>
          <Card className="p-4">
            <WykresProgresjiStylow dane={progresjaWCzasie} />
          </Card>

          <div className="flex items-center justify-between mt-8 mb-3">
            <h2 className="text-xl font-bold">Aktywność</h2>
            <WyborTypuSesji
              wartosc={widokAktywnosci}
              zmienTypAction={setWidokAktywnosci}
              dodatkowe={[{ typ: "razem", etykieta: "Razem" }]}
            />
          </div>
          <Card className="p-4">
            {widokAktywnosci === "razem" ? (
              <WykresAktywnosciRazem dane={aktywnoscRazem} />
            ) : widokAktywnosci === "bouldering" ? (
              <WykresAktywnosci dane={aktywnoscBoulderingu} jednostka="pkt (czas × RPE)" kolor="#9333ea" />
            ) : (
              <WykresAktywnosci dane={aktywnoscSportowa} jednostka="dróg" />
            )}
          </Card>

          <Card className="flex gap-10 mt-5 p-5 flex-wrap">
            <div>
              <div className="text-gray-500 text-sm">Najtrudniejsza OS</div>
              <div className="text-xl font-bold">{najtrudniejszaOS}</div>
            </div>
            <div>
              <div className="text-gray-500 text-sm">Najtrudniejsza RP</div>
              <div className="text-xl font-bold">{najtrudniejszaRP}</div>
            </div>
            <div>
              <div className="text-gray-500 text-sm">Najtrudniejsza Wędka</div>
              <div className="text-xl font-bold">{najtrudniejszaWedka}</div>
            </div>
            <div>
              <div className="text-gray-500 text-sm">Łącznie przejść Wędka</div>
              <div className="text-xl font-bold">{liczbaWedka}</div>
            </div>
            <div>
              <div className="text-gray-500 text-sm">Łącznie przejść z dołem</div>
              <div className="text-xl font-bold">{liczbaZDolem}</div>
            </div>
            <div>
              <div className="text-gray-500 text-sm">Łączna liczba przejść</div>
              <div className="text-xl font-bold">{calkowitaLiczbaPrzejsc}</div>
            </div>
          </Card>

          <h2 className="text-xl font-bold mt-8 mb-3">Obciążenie treningowe sesji</h2>
          <Card className="p-4">
            <WykresObciazenia sesje={sesje} />
          </Card>

          <h2 className="text-xl font-bold mt-8 mb-3">Wolumen treningowy</h2>
          <Card className="p-4">
            <WolumenTreningowy sesje={sesje} />
          </Card>

          <h2 className="text-xl font-bold mt-8 mb-3">Piramida trudności</h2>
          <Card className="p-4">
            <PiramidaTrudnosci sesje={sesje} />
          </Card>

          <h2 className="text-xl font-bold mt-8 mb-3">Porównanie sesji</h2>
          <Card className="p-4">
            <PorownanieSesji sesje={sesje} />
          </Card>

          <h2 className="text-xl font-bold mt-8 mb-3">Skład ciała</h2>
          <WykresPomiarowCiala />

          <h2 className="text-xl font-bold mt-8">Progresja na skali Kurtyki</h2>
          <Card className="px-4 py-2">
            {progresja.map((w) => (
              <PasekTrudnosciProsty key={w.trudnosc} wynik={w} />
            ))}
          </Card>
        </>
      )}
    </main>
  );
}