"use client";

import { useState, useEffect, useRef } from "react";
import { useCzyTelefon } from "./useCzyTelefon";
import { supabase } from "../supabaseclient";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import KategorieManager, { Kategoria } from "./KategorieManager";
import { X, Pencil, StickyNote, Dumbbell, HeartPulse, ChevronLeft, ChevronRight } from "lucide-react";
import { KOLOR_FIZJO, TLO_FIZJO } from "./fizjoStyl";
import {
  zapewnijTydzien,
  oznaczTydzien,
  poniedzialekISO,
  dodajDniISO,
  etykietaTygodnia,
  pobierzSzablon,
  zapiszSzablon,
  zastosujSzablon,
  RekordBloku,
  ZRODLO_OSOBISTE,
  ZRODLO_TRENERA,
} from "../engine/planTygodniaEngine";

const DNI_TYGODNIA = ["Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota", "Niedziela"];
const DNI_SKROT = ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Nd"];
const GODZINA_START_SIATKI = 5;
const GODZINA_KONIEC_SIATKI = 23;
const LICZBA_TYGODNI_WSTECZ = 12;
const LICZBA_TYGODNI_DO_PRZODU = 8;

type Blok = {
  id: number;
  dzien_tygodnia: number;
  godzina_start: string;
  godzina_koniec: string;
  tytul: string;
  kategoria_id: number | null;
  notatka: string | null;
  pomijaj_w_realizacji: boolean;
  zestaw_id: number | null;
  grupa_id?: number | null;
  tydzien_start: string;
  kategorie_treningowe: { nazwa: string; kolor: string } | null;
};

type GrupaSkrot = {
  id: number;
  nazwa: string;
  kolor: string;
};

type ZestawSkrot = {
  id: number;
  nazwa: string;
  typ: "trening" | "fizjo";
  urazy: { nazwa: string } | null;
};

const OPCJE_POWTORZEN_TYGODNI = [1, 2, 4, 8];

type Zaznaczenie = {
  dzien: number;
  start: number;
  koniec: number;
};

type TrybPrzeciagania = "przesun" | "rozciagnijGora" | "rozciagnijDol";

type PrzeciaganieBloku = {
  blokId: number;
  tryb: TrybPrzeciagania;
  dlugosc: number;
  uchwytOffset: number;
  kolor: string;
};

type PodgladBloku = {
  dzien: number;
  start: number;
  koniec: number;
};

type BlokDoPorownania = {
  dzien_tygodnia: number;
  godzina_start: string;
  godzina_koniec: string;
  tytul: string;
  kategoria_id: number | null;
  zestaw_id: number | null;
  grupa_id?: number | null;
};

type Komunikat = { typ: "ok" | "blad"; tekst: string };

function godzinaNaLiczbe(godzina: string): number {
  const [h, m] = godzina.split(":").map(Number);
  return h + m / 60;
}

/** Godzina początku wiersza siatki; krok to długość wiersza w godzinach (1 albo 0.5). */
function indeksNaGodzine(indeks: number, krok: number): string {
  const minuty = Math.round((GODZINA_START_SIATKI + indeks * krok) * 60);
  const h = Math.floor(minuty / 60);
  const m = minuty % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function opisTygodnia(tydzien: string, biezacy: string): string {
  const znacznik = tydzien === biezacy ? " · dziś" : tydzien < biezacy ? " · minął" : "";
  return `${etykietaTygodnia(tydzien)}${znacznik}`;
}

/** Tekstowy "odcisk" dnia, żeby sprawdzić czy dzień różni się od szablonu. */
function dzienMiesiacISO(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${Number(d)}.${m}`;
}

function podpisDnia(bloki: BlokDoPorownania[], dzien: number): string {
  return bloki
    .filter((b) => b.dzien_tygodnia === dzien)
    .map(
      (b) =>
        `${b.godzina_start.slice(0, 5)}-${b.godzina_koniec.slice(0, 5)}|${b.tytul}|${
          b.kategoria_id ?? ""
        }|${b.zestaw_id ?? ""}|${b.grupa_id ?? ""}`
    )
    .sort()
    .join(";");
}

type HarmonogramProps = {
  /** "trener": plan grup trenera (osobne tabele, bloki przypisane do grup). */
  tryb?: "osobisty" | "trener";
  /** Tylko tryb trenera: przejście do zakładki z grupami, gdy nie ma jeszcze żadnej. */
  przejdzDoGrupAction?: () => void;
};

export default function HarmonogramTygodniowy({ tryb = "osobisty", przejdzDoGrupAction }: HarmonogramProps) {
  const trener = tryb === "trener";
  const zrodlo = trener ? ZRODLO_TRENERA : ZRODLO_OSOBISTE;
  // Trener planuje co pół godziny (np. 18:30–20:00), własny plan co godzinę.
  const krok = trener ? 0.5 : 1;
  const wierszeNaGodzine = 1 / krok;
  const wysokoscWiersza = trener ? 22 : 36;
  const [kategorie, setKategorie] = useState<Kategoria[]>([]);
  const [zestawy, setZestawy] = useState<ZestawSkrot[]>([]);
  const [grupy, setGrupy] = useState<GrupaSkrot[]>([]);
  const [grupaId, setGrupaId] = useState("");
  const [filtrGrupy, setFiltrGrupy] = useState<number | null>(null);
  const [bloki, setBloki] = useState<Blok[]>([]);
  const [ladowanie, setLadowanie] = useState(true);
  const [bladPobierania, setBladPobierania] = useState("");

  const [tydzien, setTydzien] = useState(() => poniedzialekISO(new Date()));
  const czyTelefon = useCzyTelefon();
  // Który dzień pokazuje widok telefonu (0 = poniedziałek). Domyślnie dzisiejszy.
  const [aktywnyDzien, setAktywnyDzien] = useState(() => (new Date().getDay() + 6) % 7);

  const [szablon, setSzablon] = useState<RekordBloku[]>([]);
  const [panelSzablonu, setPanelSzablonu] = useState(false);
  const [dniDoZapisu, setDniDoZapisu] = useState<number[]>([]);
  const [pracaSzablonu, setPracaSzablonu] = useState(false);
  const [komunikat, setKomunikat] = useState<Komunikat | null>(null);

  const [pokazFormularz, setPokazFormularz] = useState(false);
  const [dzien, setDzien] = useState("0");
  const [godzinaStart, setGodzinaStart] = useState("06:00");
  const [godzinaKoniec, setGodzinaKoniec] = useState("07:00");
  const [tytul, setTytul] = useState("");
  const [kategoriaId, setKategoriaId] = useState("");
  const [zestawId, setZestawId] = useState("");
  // Powtarzanie bloków fizjoterapii: dodatkowe dni tygodnia i liczba tygodni (łącznie z bieżącym).
  const [powtorzDni, setPowtorzDni] = useState<number[]>([]);
  const [powtorzTygodnie, setPowtorzTygodnie] = useState(1);
  const [notatkaTekst, setNotatkaTekst] = useState("");
  const [pomijajWRealizacji, setPomijajWRealizacji] = useState(false);
  const [edytowanyBlokId, setEdytowanyBlokId] = useState<number | null>(null);
  const [bladFormularza, setBladFormularza] = useState("");
  const [zapisywanie, setZapisywanie] = useState(false);

  const [zaznaczenie, setZaznaczenie] = useState<Zaznaczenie | null>(null);
  const [przeciaganie, setPrzeciaganie] = useState(false);

  const [przeciaganieBloku, setPrzeciaganieBloku] = useState<PrzeciaganieBloku | null>(null);
  const [podgladBloku, setPodgladBloku] = useState<PodgladBloku | null>(null);

  const formularzRef = useRef<HTMLDivElement>(null);

  const biezacyTydzien = poniedzialekISO(new Date());
  const opcjeTygodni: string[] = [];
  for (let i = -LICZBA_TYGODNI_WSTECZ; i <= LICZBA_TYGODNI_DO_PRZODU; i++) {
    opcjeTygodni.push(dodajDniISO(biezacyTydzien, i * 7));
  }
  const indeksTygodnia = opcjeTygodni.indexOf(tydzien);

  const maSzablon = szablon.length > 0;
  const dniRoznych = DNI_TYGODNIA.map((_, i) => podpisDnia(bloki, i) !== podpisDnia(szablon, i));
  const wszystkieDni = DNI_TYGODNIA.map((_, i) => i);
  const liczbaWierszy = (GODZINA_KONIEC_SIATKI - GODZINA_START_SIATKI + 1) * wierszeNaGodzine;
  const dniWidoczne = czyTelefon ? [aktywnyDzien] : wszystkieDni;
  const dzisISO = dodajDniISO(biezacyTydzien, (new Date().getDay() + 6) % 7);

  useEffect(() => {
    if (trener) pobierzGrupy();
    else pobierzZestawy();
    odswiezSzablon();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let aktualne = true;

    setPokazFormularz(false);
    setEdytowanyBlokId(null);
    setZaznaczenie(null);
    setPanelSzablonu(false);
    setKomunikat(null);

    async function zaladuj() {
      setLadowanie(true);
      setBladPobierania("");
      try {
        await zapewnijTydzien(tydzien, zrodlo);
      } catch (e) {
        console.error("Błąd przygotowania tygodnia:", e);
        if (aktualne) {
          setBladPobierania("Nie udało się przygotować planu tego tygodnia. Odśwież stronę.");
          setLadowanie(false);
        }
        return;
      }
      if (aktualne) await pobierzBloki(tydzien);
    }

    zaladuj();
    return () => {
      aktualne = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tydzien]);

  useEffect(() => {
    function zakoncz() {
      setPrzeciaganie((byloPrzeciaganie) => {
        if (byloPrzeciaganie) {
          zakonczZaznaczanie();
        }
        return false;
      });
      if (przeciaganieBloku) {
        zakonczPrzeciaganieBloku();
      }
    }
    window.addEventListener("mouseup", zakoncz);
    return () => window.removeEventListener("mouseup", zakoncz);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zaznaczenie, przeciaganieBloku, podgladBloku, tydzien]);

  useEffect(() => {
    if (pokazFormularz && formularzRef.current) {
      formularzRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [pokazFormularz]);

  async function pobierzBloki(tydzienDocelowy: string) {
    const { data, error } = await supabase
      .from(zrodlo.bloki)
      .select("*, kategorie_treningowe(nazwa, kolor)")
      .eq("tydzien_start", tydzienDocelowy)
      .order("godzina_start", { ascending: true });

    if (error) {
      console.error("Błąd pobierania harmonogramu:", error);
      setBladPobierania("Nie udało się pobrać harmonogramu. Sprawdź połączenie i odśwież stronę.");
      setLadowanie(false);
      return;
    }
    setBloki(data as unknown as Blok[]);
    setLadowanie(false);
  }

  async function pobierzGrupy() {
    const { data, error } = await supabase
      .from("grupy")
      .select("id, nazwa, kolor")
      .order("created_at", { ascending: true });
    if (error) {
      console.error("Błąd pobierania grup:", error);
      return;
    }
    setGrupy(data as GrupaSkrot[]);
  }

  async function pobierzZestawy() {
    const { data, error } = await supabase
      .from("zestawy_cwiczen")
      .select("id, nazwa, typ, urazy(nazwa)")
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Błąd pobierania zestawów:", error);
      return;
    }
    setZestawy(data as unknown as ZestawSkrot[]);
  }

  async function odswiezSzablon() {
    try {
      setSzablon(await pobierzSzablon(zrodlo));
    } catch (e) {
      console.error("Błąd pobierania szablonu:", e);
    }
  }

  function przelaczPanelSzablonu() {
    if (panelSzablonu) {
      setPanelSzablonu(false);
      return;
    }
    // Z istniejącym szablonem zaznaczamy dni, które się od niego różnią;
    // przy pierwszym zapisie zaznaczamy wszystkie.
    setDniDoZapisu(maSzablon ? wszystkieDni.filter((i) => dniRoznych[i]) : wszystkieDni);
    setKomunikat(null);
    setPokazFormularz(false);
    setPanelSzablonu(true);
  }

  function przelaczDzienSzablonu(dzienIndex: number) {
    setDniDoZapisu((poprzednie) =>
      poprzednie.includes(dzienIndex)
        ? poprzednie.filter((d) => d !== dzienIndex)
        : [...poprzednie, dzienIndex]
    );
  }

  async function zapiszSzablonKlik() {
    setPracaSzablonu(true);
    setKomunikat(null);
    const blad = await zapiszSzablon(tydzien, dniDoZapisu, zrodlo);
    setPracaSzablonu(false);

    if (blad) {
      setKomunikat({ typ: "blad", tekst: blad });
      return;
    }

    await odswiezSzablon();
    setPanelSzablonu(false);
    setKomunikat({
      typ: "ok",
      tekst: "Szablon zapisany. Nowe tygodnie będą powstawać z szablonu.",
    });
  }

  async function zastosujSzablonKlik() {
    const potwierdzenie = window.confirm(
      "Zastąpić plan tego tygodnia szablonem? Zmiany wprowadzone w tym tygodniu zostaną utracone."
    );
    if (!potwierdzenie) return;

    setPracaSzablonu(true);
    setKomunikat(null);
    const blad = await zastosujSzablon(tydzien, zrodlo);
    setPracaSzablonu(false);

    if (blad) {
      setKomunikat({ typ: "blad", tekst: blad });
      return;
    }

    await pobierzBloki(tydzien);
    setKomunikat({ typ: "ok", tekst: "Plan tego tygodnia zastąpiony szablonem." });
  }

  function rozpocznijZaznaczanie(dzienIndex: number, godzinaIndex: number) {
    if (przeciaganieBloku) return;
    // Bloki trenera są przypisane do grup, więc bez grupy nie ma czego dodawać.
    if (trener && grupy.length === 0) return;
    setZaznaczenie({ dzien: dzienIndex, start: godzinaIndex, koniec: godzinaIndex });
    setPrzeciaganie(true);
    setPokazFormularz(false);
  }

  function kontynuujZaznaczanie(dzienIndex: number, godzinaIndex: number) {
    setZaznaczenie((poprzednie) => {
      if (!poprzednie || !przeciaganie || poprzednie.dzien !== dzienIndex) return poprzednie;
      return { ...poprzednie, koniec: godzinaIndex };
    });
  }

  function zakonczZaznaczanie() {
    setZaznaczenie((aktualne) => {
      if (!aktualne) return null;

      const start = Math.min(aktualne.start, aktualne.koniec);
      const koniec = Math.max(aktualne.start, aktualne.koniec);

      setDzien(String(aktualne.dzien));
      setGodzinaStart(indeksNaGodzine(start, krok));
      setGodzinaKoniec(indeksNaGodzine(koniec + 1, krok));

      // Jeśli NIE edytujemy istniejącego bloku, to jest nowy blok -
      // czyścimy resztę formularza. Jeśli edytujemy, zachowujemy
      // tytuł/kategorię/zestaw/notatkę - przeciągnięcie
      // zmienia tylko dzień/godziny tego bloku.
      setEdytowanyBlokId((biezacyEdytowanyId) => {
        if (biezacyEdytowanyId === null) {
          setTytul("");
          setKategoriaId("");
          setZestawId("");
          setPowtorzDni([]);
          setPowtorzTygodnie(1);
          setNotatkaTekst("");
          setPomijajWRealizacji(false);
          if (trener) {
            setGrupaId(filtrGrupy !== null ? String(filtrGrupy) : grupy.length === 1 ? String(grupy[0].id) : "");
          }
        }
        return biezacyEdytowanyId;
      });

      setBladFormularza("");
      setPanelSzablonu(false);
      setPokazFormularz(true);

      return aktualne;
    });
  }

  function rozpocznijPrzeciaganieBloku(
    e: React.MouseEvent<HTMLDivElement>,
    blok: Blok,
    tryb: TrybPrzeciagania
  ) {
    e.preventDefault();
    e.stopPropagation();

    const startIdx = Math.round((godzinaNaLiczbe(blok.godzina_start) - GODZINA_START_SIATKI) / krok);
    const koniecIdx = Math.round((godzinaNaLiczbe(blok.godzina_koniec) - GODZINA_START_SIATKI) / krok) - 1;

    let uchwytOffset = 0;
    if (tryb === "przesun") {
      const prostokat = e.currentTarget.getBoundingClientRect();
      const liczbaRzedow = koniecIdx - startIdx + 1;
      const wysokoscRzedu = prostokat.height / liczbaRzedow;
      uchwytOffset = Math.min(
        liczbaRzedow - 1,
        Math.max(0, Math.floor((e.clientY - prostokat.top) / wysokoscRzedu))
      );
    }

    setPrzeciaganieBloku({
      blokId: blok.id,
      tryb,
      dlugosc: koniecIdx - startIdx,
      uchwytOffset,
      kolor: kolorBloku(blok),
    });
    setPodgladBloku({ dzien: blok.dzien_tygodnia, start: startIdx, koniec: koniecIdx });
    setPokazFormularz(false);
  }

  function aktualizujPodgladPrzeciagania(dzienIndex: number, godzinaIndex: number) {
    setPrzeciaganieBloku((aktualne) => {
      if (!aktualne) return aktualne;

      setPodgladBloku((poprzedni) => {
        if (!poprzedni) return poprzedni;
        const maks = liczbaWierszy - 1;

        if (aktualne.tryb === "przesun") {
          let nowyStart = godzinaIndex - aktualne.uchwytOffset;
          let nowyKoniec = nowyStart + aktualne.dlugosc;
          if (nowyStart < 0) {
            nowyKoniec -= nowyStart;
            nowyStart = 0;
          }
          if (nowyKoniec > maks) {
            nowyStart -= nowyKoniec - maks;
            nowyKoniec = maks;
          }
          return { dzien: dzienIndex, start: nowyStart, koniec: nowyKoniec };
        }

        if (aktualne.tryb === "rozciagnijGora") {
          const nowyStart = Math.max(0, Math.min(godzinaIndex, poprzedni.koniec));
          return { ...poprzedni, start: nowyStart };
        }

        const nowyKoniec = Math.min(maks, Math.max(godzinaIndex, poprzedni.start));
        return { ...poprzedni, koniec: nowyKoniec };
      });

      return aktualne;
    });
  }

  async function zakonczPrzeciaganieBloku() {
    const blokId = przeciaganieBloku?.blokId;
    const zakres = podgladBloku;

    setPrzeciaganieBloku(null);
    setPodgladBloku(null);

    if (!blokId || !zakres) return;

    const { error } = await supabase
      .from(zrodlo.bloki)
      .update({
        dzien_tygodnia: zakres.dzien,
        godzina_start: indeksNaGodzine(zakres.start, krok),
        godzina_koniec: indeksNaGodzine(zakres.koniec + 1, krok),
      })
      .eq("id", blokId);

    if (error) {
      console.error("Błąd przesuwania/rozciągania bloku:", error);
      setBladPobierania("Nie udało się zaktualizować bloku. Spróbuj ponownie.");
      return;
    }

    pobierzBloki(tydzien);
  }

  function czyBlokFizjo(blok: { zestaw_id: number | null }): boolean {
    if (trener) return false;
    return blok.zestaw_id !== null && zestawy.find((z) => z.id === blok.zestaw_id)?.typ === "fizjo";
  }

  function grupaBloku(blok: { grupa_id?: number | null }): GrupaSkrot | undefined {
    return blok.grupa_id ? grupy.find((g) => g.id === blok.grupa_id) : undefined;
  }

  function kolorBloku(blok: Blok): string {
    if (trener) return grupaBloku(blok)?.kolor ?? "#9ca3af";
    return czyBlokFizjo(blok) ? KOLOR_FIZJO : blok.kategorie_treningowe?.kolor ?? "#9ca3af";
  }

  const wybranyZestawFizjo = zestawy.find((z) => String(z.id) === zestawId && z.typ === "fizjo");

  function przelaczDzienPowtorzenia(d: number) {
    setPowtorzDni((aktualne) => (aktualne.includes(d) ? aktualne.filter((x) => x !== d) : [...aktualne, d]));
  }

  function przelaczZestaw(zestaw: ZestawSkrot) {
    const juzWybrany = zestawId === String(zestaw.id);
    setZestawId(juzWybrany ? "" : String(zestaw.id));
    // Puste pole nazwy wypełniamy nazwą zestawu, ale nigdy nie nadpisujemy
    // nazwy wpisanej wcześniej przez użytkownika.
    if (!juzWybrany && tytul.trim() === "") {
      setTytul(zestaw.nazwa);
    }
  }

  function przesunTydzien(kierunek: -1 | 1) {
    const nowyIndeks = indeksTygodnia + kierunek;
    if (nowyIndeks >= 0 && nowyIndeks < opcjeTygodni.length) {
      setTydzien(opcjeTygodni[nowyIndeks]);
    }
  }

  function anulujFormularz() {
    setPowtorzDni([]);
    setPowtorzTygodnie(1);
    setPokazFormularz(false);
    setZaznaczenie(null);
    setEdytowanyBlokId(null);
  }

  function edytujBlok(blok: Blok) {
    setEdytowanyBlokId(blok.id);
    setDzien(String(blok.dzien_tygodnia));
    setGodzinaStart(blok.godzina_start.slice(0, 5));
    setGodzinaKoniec(blok.godzina_koniec.slice(0, 5));
    setTytul(blok.tytul);
    setKategoriaId(blok.kategoria_id ? String(blok.kategoria_id) : "");
    setZestawId(blok.zestaw_id ? String(blok.zestaw_id) : "");
    setGrupaId(blok.grupa_id ? String(blok.grupa_id) : "");
    setNotatkaTekst(blok.notatka ?? "");
    setPomijajWRealizacji(blok.pomijaj_w_realizacji);
    setBladFormularza("");
    setZaznaczenie(null);
    setPanelSzablonu(false);
    setPokazFormularz(true);
  }

  async function zapiszBlok() {
    if (tytul.trim() === "") {
      setBladFormularza("Podaj tytuł aktywności.");
      return;
    }
    if (trener && grupaId === "") {
      setBladFormularza("Wybierz grupę.");
      return;
    }
    if (godzinaKoniec <= godzinaStart) {
      setBladFormularza("Godzina końca musi być późniejsza niż start.");
      return;
    }
    setBladFormularza("");
    setZapisywanie(true);

    try {
      // Tydzień z ręcznie dodanym blokiem ma własny plan, nawet jeśli to pierwszy blok.
      if (!edytowanyBlokId) await oznaczTydzien(tydzien, zrodlo);
    } catch (e) {
      console.error("Błąd oznaczania tygodnia:", e);
      setZapisywanie(false);
      setBladFormularza("Nie udało się zapisać bloku. Spróbuj ponownie.");
      return;
    }

    const rekord = {
      dzien_tygodnia: Number(dzien),
      godzina_start: godzinaStart,
      godzina_koniec: godzinaKoniec,
      tytul,
      kategoria_id: kategoriaId ? Number(kategoriaId) : null,
      zestaw_id: zestawId ? Number(zestawId) : null,
      notatka: notatkaTekst.trim() === "" ? null : notatkaTekst,
      pomijaj_w_realizacji: pomijajWRealizacji,
      ...(trener ? { grupa_id: Number(grupaId) } : {}),
    };

    // Blok fizjoterapii można powtórzyć na kilka dni i kilka kolejnych tygodni.
    const dniPowtorzen = Array.from(new Set([Number(dzien), ...powtorzDni])).sort((a, b) => a - b);
    const powtarzamy =
      !edytowanyBlokId && wybranyZestawFizjo && (dniPowtorzen.length > 1 || powtorzTygodnie > 1);

    let error;
    if (powtarzamy) {
      const granica = dodajDniISO(biezacyTydzien, 7 * LICZBA_TYGODNI_DO_PRZODU);
      const tygodnieDocelowe: string[] = [];
      for (let i = 0; i < powtorzTygodnie; i++) {
        const t = dodajDniISO(tydzien, 7 * i);
        if (t <= granica) tygodnieDocelowe.push(t);
      }

      try {
        // Przyszłe tygodnie najpierw dostają swój plan (z szablonu), dopiero potem nowe bloki.
        for (const t of tygodnieDocelowe) await zapewnijTydzien(t, zrodlo);
      } catch (e) {
        console.error("Błąd przygotowania tygodni do powtórzeń:", e);
        setZapisywanie(false);
        setBladFormularza("Nie udało się przygotować kolejnych tygodni. Spróbuj ponownie.");
        return;
      }

      // Jedna linia na dzień tygodnia, żeby Realizacja zestawiała kolejne tygodnie w jednym wierszu.
      const wiersze = dniPowtorzen.flatMap((d) => {
        const liniaId = crypto.randomUUID();
        return tygodnieDocelowe.map((t) => ({
          ...rekord,
          dzien_tygodnia: d,
          kompetencje: [],
          tydzien_start: t,
          linia_id: liniaId,
        }));
      });
      ({ error } = await supabase.from(zrodlo.bloki).insert(wiersze));
    } else {
      ({ error } = edytowanyBlokId
        ? await supabase.from(zrodlo.bloki).update(rekord).eq("id", edytowanyBlokId)
        : await supabase.from(zrodlo.bloki).insert({ ...rekord, kompetencje: [], tydzien_start: tydzien }));
    }

    setZapisywanie(false);

    if (error) {
      console.error("Błąd zapisu bloku:", error);
      setBladFormularza("Nie udało się zapisać bloku. Spróbuj ponownie.");
      return;
    }

    setTytul("");
    setZestawId("");
    setPowtorzDni([]);
    setPowtorzTygodnie(1);
    setNotatkaTekst("");
    setPomijajWRealizacji(false);
    setPokazFormularz(false);
    setZaznaczenie(null);
    setEdytowanyBlokId(null);
    pobierzBloki(tydzien);
  }

  async function usunBlok(id: number) {
    const { error } = await supabase.from(zrodlo.bloki).delete().eq("id", id);
    if (error) {
      console.error("Błąd usuwania bloku:", error);
      setBladPobierania("Nie udało się usunąć bloku. Spróbuj ponownie.");
      return;
    }
    pobierzBloki(tydzien);
  }


  return (
    <div>
      {!trener && (
        <Card className="p-4 mb-5">
          <div className="font-bold mb-3">Kategorie</div>
          <KategorieManager onZmiana={setKategorie} />
        </Card>
      )}

      {trener && grupy.length === 0 && (
        <Card className="p-4 mb-5">
          <p className="text-sm text-gray-600">
            Najpierw dodaj grupę. Bloki harmonogramu trenera są przypisane do grup.
          </p>
          {przejdzDoGrupAction && (
            <Button size="sm" className="mt-3" onClick={przejdzDoGrupAction}>
              Przejdź do grup
            </Button>
          )}
        </Card>
      )}

      {trener && grupy.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="text-gray-500 text-xs">Pokaż:</span>
          <button
            type="button"
            onClick={() => setFiltrGrupy(null)}
            className={`px-3 py-1 rounded-full text-sm border transition-colors ${
              filtrGrupy === null
                ? "bg-gray-900 border-gray-900 text-white"
                : "border-gray-300 text-gray-600 hover:border-gray-400"
            }`}
          >
            Wszystkie grupy
          </button>
          {grupy.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setFiltrGrupy(filtrGrupy === g.id ? null : g.id)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-sm border transition-colors"
              style={
                filtrGrupy === g.id
                  ? { backgroundColor: g.kolor, borderColor: g.kolor, color: "#fff" }
                  : { borderColor: g.kolor + "80", color: g.kolor, backgroundColor: g.kolor + "0d" }
              }
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: filtrGrupy === g.id ? "#fff" : g.kolor }}
              />
              {g.nazwa}
            </button>
          ))}
        </div>
      )}

      <Card className="p-3 mb-4 flex flex-row items-center gap-2 flex-wrap">
        <Button
          variant="outline"
          size="sm"
          onClick={() => przesunTydzien(-1)}
          disabled={indeksTygodnia <= 0}
        >
          <ChevronLeft size={16} />
        </Button>

        <Select value={tydzien} onValueChange={(v) => v && setTydzien(v)}>
          <SelectTrigger className="w-[280px]">
            <span>{opisTygodnia(tydzien, biezacyTydzien)}</span>
          </SelectTrigger>
          <SelectContent>
            {opcjeTygodni.map((t) => (
              <SelectItem key={t} value={t}>
                {opisTygodnia(t, biezacyTydzien)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          size="sm"
          onClick={() => przesunTydzien(1)}
          disabled={indeksTygodnia < 0 || indeksTygodnia >= opcjeTygodni.length - 1}
        >
          <ChevronRight size={16} />
        </Button>

        {tydzien !== biezacyTydzien && (
          <Button variant="outline" size="sm" onClick={() => setTydzien(biezacyTydzien)}>
            Bieżący tydzień
          </Button>
        )}

        <div className="ml-auto flex items-center gap-2">
          {maSzablon && tydzien >= biezacyTydzien && (
            <Button
              variant="outline"
              size="sm"
              onClick={zastosujSzablonKlik}
              disabled={pracaSzablonu || ladowanie}
            >
              Zastosuj szablon
            </Button>
          )}
          <Button size="sm" onClick={przelaczPanelSzablonu} disabled={ladowanie}>
            Zapisz szablon
          </Button>
        </div>

        <span className="w-full text-gray-400 text-xs">
          {maSzablon
            ? "Zmiany dotyczą tylko wybranego tygodnia. Nowy tydzień powstaje z zapisanego szablonu."
            : "Zmiany dotyczą tylko wybranego tygodnia. Nowy tydzień powstaje jako kopia poprzedniego — zapisz szablon, żeby to zmienić."}
        </span>
      </Card>

      {panelSzablonu && (
        <Card className="p-4 mb-4">
          <div className="font-bold">Zapisz szablon z tygodnia {etykietaTygodnia(tydzien)}</div>
          <p className="text-gray-500 text-sm mt-1">
            {maSzablon
              ? "Zaznacz dni, które mają nadpisać swoją wersję w szablonie. Pozostałe dni szablonu zostają bez zmian. Kropka oznacza dzień różniący się od szablonu."
              : "Zaznacz dni, które mają trafić do szablonu."}
          </p>

          <div className="flex flex-wrap gap-2 mt-3">
            {wszystkieDni.map((i) => {
              const wybrany = dniDoZapisu.includes(i);
              const liczba = bloki.filter((b) => b.dzien_tygodnia === i).length;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => przelaczDzienSzablonu(i)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    wybrany
                      ? "bg-gray-900 border-gray-900 text-white"
                      : "border-gray-300 text-gray-600 hover:border-gray-400"
                  }`}
                >
                  {DNI_SKROT[i]} · {liczba}
                  {maSzablon && dniRoznych[i] && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-orange-500"
                      title="Różni się od szablonu"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex gap-3 mt-2 text-sm">
            <button
              type="button"
              onClick={() => setDniDoZapisu(wszystkieDni)}
              className="text-gray-500 hover:text-gray-800 underline"
            >
              Wszystkie
            </button>
            <button
              type="button"
              onClick={() => setDniDoZapisu([])}
              className="text-gray-500 hover:text-gray-800 underline"
            >
              Żaden
            </button>
          </div>

          {maSzablon && dniRoznych.every((r) => !r) && (
            <p className="text-gray-400 text-xs mt-2">Ten tydzień jest zgodny z szablonem.</p>
          )}
          {dniDoZapisu.some((i) => bloki.filter((b) => b.dzien_tygodnia === i).length === 0) && (
            <p className="text-orange-600 text-xs mt-2">
              Zaznaczony dzień bez bloków wyczyści ten dzień w szablonie.
            </p>
          )}
          {!maSzablon && bloki.length === 0 && (
            <p className="text-orange-600 text-xs mt-2">
              Ten tydzień nie ma jeszcze żadnych bloków, więc nie ma czego zapisać.
            </p>
          )}

          <div className="flex gap-2 mt-3">
            <Button
              onClick={zapiszSzablonKlik}
              disabled={
                pracaSzablonu || dniDoZapisu.length === 0 || (!maSzablon && bloki.length === 0)
              }
            >
              {pracaSzablonu ? "Zapisywanie..." : "Zapisz szablon"}
            </Button>
            <Button variant="outline" onClick={() => setPanelSzablonu(false)}>
              Anuluj
            </Button>
          </div>
        </Card>
      )}

      {komunikat && (
        <p
          className={`text-sm mb-3 ${komunikat.typ === "ok" ? "text-green-700" : "text-red-600"}`}
        >
          {komunikat.tekst}
        </p>
      )}

      <p className="text-gray-500 text-sm mb-3">
        Kliknij i przeciągnij po siatce poniżej, żeby zaznaczyć dzień i zakres godzin nowego bloku.
        Istniejący blok możesz przenieść (chwyć środek) albo rozciągnąć (chwyć górną/dolną krawędź).
      </p>

      {pokazFormularz && (
        <Card className="p-4 mb-5" ref={formularzRef}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {edytowanyBlokId && (
                <span className="text-xs font-bold uppercase tracking-wide text-gray-400">
                  Edycja
                </span>
              )}
              <div className="px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-md text-sm font-medium text-blue-700">
                {DNI_TYGODNIA[Number(dzien)]} · {godzinaStart}–{godzinaKoniec}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={anulujFormularz}>
              Anuluj
            </Button>
          </div>

          <p className="text-gray-400 text-xs mb-3">
            Żeby zmienić dzień lub godziny, po prostu przeciągnij ponownie po siatce.
          </p>

          <div className="flex gap-2 flex-wrap items-center">
            <Input
              value={tytul}
              onChange={(e) => setTytul(e.target.value)}
              placeholder="Nazwa aktywności"
              className="w-[200px]"
              autoFocus
            />
          </div>

          {trener && (
            <div className="mt-3">
              <div className="text-gray-500 text-xs mb-2">Grupa</div>
              <div className="flex flex-wrap gap-2">
                {grupy.map((g) => {
                  const wybrana = grupaId === String(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGrupaId(wybrana ? "" : String(g.id))}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors"
                      style={
                        wybrana
                          ? { backgroundColor: g.kolor, borderColor: g.kolor, color: "#fff" }
                          : { borderColor: g.kolor + "80", color: g.kolor, backgroundColor: g.kolor + "0d" }
                      }
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: wybrana ? "#fff" : g.kolor }}
                      />
                      {g.nazwa}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!trener && (
          <div className="mt-3">
            <div className="text-gray-500 text-xs mb-2">Kategoria</div>
            <div className="flex flex-wrap gap-2">
              {kategorie.map((k) => {
                const wybrana = kategoriaId === String(k.id);
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setKategoriaId(wybrana ? "" : String(k.id))}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors"
                    style={
                      wybrana
                        ? { backgroundColor: k.kolor, borderColor: k.kolor, color: "#fff" }
                        : { borderColor: k.kolor + "80", color: k.kolor, backgroundColor: k.kolor + "0d" }
                    }
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: wybrana ? "#fff" : k.kolor }}
                    />
                    {k.nazwa}
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {!trener && (
          <div className="mt-3">
            <div className="text-gray-500 text-xs mb-2">Zestaw ćwiczeń (opcjonalnie)</div>
            {zestawy.filter((z) => z.typ === "trening").length === 0 ? (
              <p className="text-gray-400 text-xs">
                Brak zestawów — utwórz pierwszy w zakładce „Zestawy".
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {zestawy
                  .filter((z) => z.typ === "trening")
                  .map((z) => {
                    const wybrany = zestawId === String(z.id);
                    return (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => przelaczZestaw(z)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors ${
                          wybrany
                            ? "bg-gray-900 border-gray-900 text-white"
                            : "border-gray-300 text-gray-600 hover:border-gray-400"
                        }`}
                      >
                        <Dumbbell size={13} />
                        {z.nazwa}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
          )}

          {!trener && zestawy.some((z) => z.typ === "fizjo") && (
            <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50/50 p-3">
              <div className="text-emerald-800 text-xs mb-2 flex items-center gap-1.5 font-medium">
                <HeartPulse size={13} /> Fizjoterapia (zestaw rehabilitacyjny)
              </div>
              <div className="flex flex-wrap gap-2">
                {zestawy
                  .filter((z) => z.typ === "fizjo")
                  .map((z) => {
                    const wybrany = zestawId === String(z.id);
                    return (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => przelaczZestaw(z)}
                        title={z.urazy ? `Uraz: ${z.urazy.nazwa}` : undefined}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors ${
                          wybrany
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "border-emerald-400 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        <HeartPulse size={13} />
                        {z.nazwa}
                        {z.urazy && <span className="text-xs opacity-70">· {z.urazy.nazwa}</span>}
                      </button>
                    );
                  })}
              </div>

              {wybranyZestawFizjo && !edytowanyBlokId && (
                <div className="mt-3">
                  <div className="text-emerald-800 text-xs mb-1.5">Powtarzaj w dni:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {DNI_SKROT.map((nazwa, d) => {
                      const glowny = d === Number(dzien);
                      const aktywny = glowny || powtorzDni.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          disabled={glowny}
                          onClick={() => przelaczDzienPowtorzenia(d)}
                          className={`rounded-full px-3 py-1 text-sm border transition-colors ${
                            aktywny
                              ? "bg-emerald-600 border-emerald-600 text-white"
                              : "border-emerald-400 text-emerald-700 hover:bg-emerald-100"
                          } ${glowny ? "opacity-80 cursor-default" : ""}`}
                        >
                          {nazwa}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-emerald-800 text-xs mt-3 mb-1.5">Przez ile tygodni (od wybranego):</div>
                  <div className="flex flex-wrap gap-1.5">
                    {OPCJE_POWTORZEN_TYGODNI.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setPowtorzTygodnie(n)}
                        className={`rounded-full px-3 py-1 text-sm border transition-colors ${
                          powtorzTygodnie === n
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "border-emerald-400 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        {n === 1 ? "tylko ten" : `${n} tyg.`}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!trener && (
            <label className="flex items-center gap-2 mt-3 text-sm text-gray-600 cursor-pointer select-none w-fit">
              <input
                type="checkbox"
                checked={pomijajWRealizacji}
                onChange={(e) => setPomijajWRealizacji(e.target.checked)}
                className="rounded border-gray-300"
              />
              Nie uwzględniaj w Realizacji
            </label>
          )}

          <div className="mt-3">
            <div className="text-gray-500 text-xs mb-2">Notatka (opcjonalnie)</div>
            <textarea
              value={notatkaTekst}
              onChange={(e) => setNotatkaTekst(e.target.value)}
              placeholder="Np. link do sekwencji treningowej, dodatkowe informacje..."
              rows={2}
              className="w-full p-2 border border-gray-300 rounded-md resize-none text-sm"
            />
          </div>

                    <div className="flex items-center justify-end mt-3">
            <Button onClick={zapiszBlok} disabled={zapisywanie}>
              {zapisywanie ? "Zapisywanie..." : edytowanyBlokId ? "Zapisz zmiany" : "Zapisz blok"}
            </Button>
          </div>

          {bladFormularza && <p className="text-red-600 text-sm mt-3">{bladFormularza}</p>}
        </Card>
      )}

      {ladowanie ? (
        <p className="text-gray-500">Ładowanie harmonogramu...</p>
      ) : bladPobierania ? (
        <p className="text-red-600">{bladPobierania}</p>
      ) : (
        <>
        {/* zakładki dni na telefonie */}
        <div className="flex gap-1 md:hidden">
          {wszystkieDni.map((i) => {
            const data = dodajDniISO(tydzien, i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => setAktywnyDzien(i)}
                className={`flex-1 rounded-full py-1.5 text-sm transition-colors ${
                  aktywnyDzien === i ? "bg-gray-900 text-white" : "bg-gray-200 text-gray-700"
                }`}
              >
                {DNI_SKROT[i]}
                <span
                  className={`block text-[10px] ${
                    data === dzisISO ? "font-bold opacity-100" : "opacity-70"
                  }`}
                >
                  {dzienMiesiacISO(data)}
                </span>
              </button>
            );
          })}
        </div>

        <Card className="p-2 md:p-4 overflow-x-auto">
          {bloki.length === 0 && (
            <p className="text-gray-400 text-sm mb-3">
              Ten tydzień nie ma jeszcze bloków — przeciągnij po siatce, żeby dodać pierwszy.
            </p>
          )}
          <div
            className="grid text-sm select-none"
            style={{
              gridTemplateColumns: `${czyTelefon ? "44px" : "60px"} repeat(${dniWidoczne.length}, minmax(${
                czyTelefon ? "0" : "120px"
              }, 1fr))`,
              gridTemplateRows: `auto repeat(${liczbaWierszy}, ${wysokoscWiersza}px)`,
            }}
          >
            <div />
            {dniWidoczne.map((d) => (
              <div key={d} className="font-bold text-center pb-2 border-b border-gray-200">
                {DNI_TYGODNIA[d]}
              </div>
            ))}

            {Array.from({ length: liczbaWierszy }).map((_, i) => {
              const pelnaGodzina = i % wierszeNaGodzine === 0;
              const godzina = GODZINA_START_SIATKI + Math.floor(i / wierszeNaGodzine);
              return (
                <div
                  key={i}
                  className={`text-gray-400 text-xs text-right pr-2 border-t ${
                    pelnaGodzina ? "border-gray-100" : "border-gray-50"
                  }`}
                  style={{ gridColumn: 1, gridRow: i + 2 }}
                >
                  {pelnaGodzina ? `${String(godzina).padStart(2, "0")}:00` : ""}
                </div>
              );
            })}

            {dniWidoczne.map((dzienIndex, kolumna) =>
              Array.from({ length: liczbaWierszy }).map((_, i) => {
                const zaznaczone =
                  zaznaczenie &&
                  zaznaczenie.dzien === dzienIndex &&
                  i >= Math.min(zaznaczenie.start, zaznaczenie.koniec) &&
                  i <= Math.max(zaznaczenie.start, zaznaczenie.koniec);

                return (
                  <div
                    key={`${dzienIndex}-${i}`}
                    onMouseDown={() => rozpocznijZaznaczanie(dzienIndex, i)}
                    onMouseEnter={() => {
                      if (przeciaganieBloku) {
                        aktualizujPodgladPrzeciagania(dzienIndex, i);
                      } else {
                        kontynuujZaznaczanie(dzienIndex, i);
                      }
                    }}
                    className={`border-t border-l cursor-pointer transition-colors ${
                      i % wierszeNaGodzine === 0 ? "border-gray-100" : "border-t-gray-50"
                    } ${zaznaczone ? "bg-blue-100" : "hover:bg-gray-50"}`}
                    style={{ gridColumn: kolumna + 2, gridRow: i + 2 }}
                  />
                );
              })
            )}

            {bloki
              .filter(
                (blok) =>
                  blok.id !== przeciaganieBloku?.blokId &&
                  dniWidoczne.includes(blok.dzien_tygodnia) &&
                  (filtrGrupy === null || blok.grupa_id === filtrGrupy)
              )
              .map((blok) => {
                const start = godzinaNaLiczbe(blok.godzina_start);
                const koniec = godzinaNaLiczbe(blok.godzina_koniec);
                const rowStart = Math.floor((start - GODZINA_START_SIATKI) / krok) + 2;
                const rowEnd = Math.ceil((koniec - GODZINA_START_SIATKI) / krok) + 2;
                const fizjo = czyBlokFizjo(blok);
                const kolor = kolorBloku(blok);
                const grupaTegoBloku = grupaBloku(blok);
                const zestawBloku = blok.zestaw_id
                  ? zestawy.find((z) => z.id === blok.zestaw_id)
                  : undefined;

                return (
                  <div
                    key={blok.id}
                    className="group relative m-0.5 rounded-md px-2 py-1 overflow-hidden cursor-move"
                    style={{
                      gridColumn: dniWidoczne.indexOf(blok.dzien_tygodnia) + 2,
                      gridRow: `${rowStart} / ${rowEnd}`,
                      backgroundColor: kolor + "33",
                      backgroundImage: fizjo ? TLO_FIZJO : undefined,
                      borderLeft: `${fizjo ? 4 : 3}px solid ${kolor}`,
                      pointerEvents: przeciaganieBloku ? "none" : undefined,
                    }}
                    onMouseDown={(e) => rozpocznijPrzeciaganieBloku(e, blok, "przesun")}
                  >
                    <div
                      className="absolute top-0 left-0 right-0 h-2 cursor-ns-resize"
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        rozpocznijPrzeciaganieBloku(e, blok, "rozciagnijGora");
                      }}
                    />
                    <div
                      className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize"
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        rozpocznijPrzeciaganieBloku(e, blok, "rozciagnijDol");
                      }}
                    />
                    {trener && grupaTegoBloku && (
                      <div className="text-[10px] font-bold uppercase tracking-wide truncate" style={{ color: kolor }}>
                        {grupaTegoBloku.nazwa}
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-medium truncate" style={{ color: kolor }}>
                        {blok.tytul}
                      </span>
                      {zestawBloku && (
                        <span title={`${fizjo ? "Fizjoterapia" : "Zestaw"}: ${zestawBloku.nazwa}`} className="shrink-0 flex">
                          {fizjo ? (
                            <HeartPulse size={11} style={{ color: kolor }} />
                          ) : (
                            <Dumbbell size={10} className="opacity-70" style={{ color: kolor }} />
                          )}
                        </span>
                      )}
                      {blok.notatka && (
                        <StickyNote size={10} className="shrink-0 opacity-60" style={{ color: kolor }} />
                      )}
                    </div>
                    <div className="absolute top-0.5 right-0.5 flex items-center gap-2 md:gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                      <button
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => edytujBlok(blok)}
                        className="text-gray-500 hover:text-blue-600"
                      >
                        <Pencil size={czyTelefon ? 16 : 12} />
                      </button>
                      <button
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => usunBlok(blok.id)}
                        className="text-gray-500 hover:text-red-600"
                      >
                        <X size={czyTelefon ? 16 : 12} />
                      </button>
                    </div>
                  </div>
                );
              })}

            {podgladBloku && przeciaganieBloku && dniWidoczne.includes(podgladBloku.dzien) && (
              <div
                className="relative m-0.5 rounded-md px-2 py-1 overflow-hidden pointer-events-none border-2 border-dashed"
                style={{
                  gridColumn: dniWidoczne.indexOf(podgladBloku.dzien) + 2,
                  gridRow: `${podgladBloku.start + 2} / ${podgladBloku.koniec + 3}`,
                  backgroundColor: przeciaganieBloku.kolor + "55",
                  borderColor: przeciaganieBloku.kolor,
                }}
              />
            )}
          </div>
        </Card>
        </>
      )}
    </div>
  );
}