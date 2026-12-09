"use client";

import { useState, useEffect } from "react";
import { supabase } from "../supabaseclient";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, Pencil, Plus, Trash2, X, Loader2, ChevronDown, ChevronUp } from "lucide-react";

type Grupa = {
  id: number;
  nazwa: string;
  opis: string | null;
  kolor: string;
};

type Czlonek = {
  id: number;
  grupa_id: number;
  /** Kod ClimbOS; null dla osoby dodanej ręcznie (bez konta w aplikacji). */
  kod: string | null;
  etykieta: string | null;
};

function formatujKod(kod: string): string {
  return kod.length === 8 ? `${kod.slice(0, 4)}-${kod.slice(4)}` : kod;
}

function nazwaCzlonka(c: Czlonek): string {
  return c.etykieta ?? (c.kod ? formatujKod(c.kod) : "osoba");
}

const KOLORY_GRUP = ["#2563eb", "#059669", "#d97706", "#dc2626", "#7c3aed", "#db2777", "#0891b2", "#4b5563"];

function WyborKoloru({ wartosc, zmienAction }: { wartosc: string; zmienAction: (k: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {KOLORY_GRUP.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => zmienAction(k)}
          aria-label={`Kolor ${k}`}
          aria-pressed={wartosc === k}
          className={`w-6 h-6 rounded-full border-2 ${wartosc === k ? "border-gray-900" : "border-transparent"}`}
          style={{ backgroundColor: k }}
        />
      ))}
    </div>
  );
}

export default function GrupyTrenera() {
  const [grupy, setGrupy] = useState<Grupa[]>([]);
  const [ladowanie, setLadowanie] = useState(true);
  const [blad, setBlad] = useState("");

  const [formularz, setFormularz] = useState(false);
  const [nazwa, setNazwa] = useState("");
  const [opis, setOpis] = useState("");
  const [kolor, setKolor] = useState(KOLORY_GRUP[0]);
  const [zapisywanie, setZapisywanie] = useState(false);

  const [czlonkowie, setCzlonkowie] = useState<Czlonek[]>([]);
  const [zwinieteGrupy, setZwinieteGrupy] = useState<number[]>([]);
  const [nowyKod, setNowyKod] = useState("");
  const [nowaEtykieta, setNowaEtykieta] = useState("");
  const [dodawanie, setDodawanie] = useState(false);
  const [trybDodawania, setTrybDodawania] = useState<"kod" | "reczny">("kod");
  const [bladCzlonka, setBladCzlonka] = useState<{ grupaId: number; tekst: string } | null>(null);
  const [edytowanyCzlonekId, setEdytowanyCzlonekId] = useState<number | null>(null);
  const [edEtykieta, setEdEtykieta] = useState("");

  const [edytowanaId, setEdytowanaId] = useState<number | null>(null);
  const [edNazwa, setEdNazwa] = useState("");
  const [edOpis, setEdOpis] = useState("");
  const [edKolor, setEdKolor] = useState(KOLORY_GRUP[0]);

  useEffect(() => {
    async function pobierz() {
      const { data, error } = await supabase
        .from("grupy")
        .select("id, nazwa, opis, kolor")
        .order("created_at", { ascending: true });
      if (error) {
        console.error("Błąd pobierania grup:", error);
        setBlad("Nie udało się pobrać grup. Odśwież stronę.");
      } else {
        setGrupy(data as Grupa[]);
      }
      const { data: osoby, error: bladOsob } = await supabase
        .from("czlonkowie_grup")
        .select("id, grupa_id, kod, etykieta")
        .order("created_at", { ascending: true });
      if (bladOsob) {
        console.error("Błąd pobierania członków grup:", bladOsob);
        setBlad("Nie udało się pobrać członków grup.");
      } else {
        setCzlonkowie(osoby as Czlonek[]);
      }
      setLadowanie(false);
    }
    pobierz();
  }, []);

  async function odswiezCzlonkow() {
    const { data, error } = await supabase
      .from("czlonkowie_grup")
      .select("id, grupa_id, kod, etykieta")
      .order("created_at", { ascending: true });
    if (error) {
      console.error("Błąd pobierania członków grup:", error);
      setBlad("Nie udało się odświeżyć listy członków.");
      return;
    }
    setCzlonkowie(data as Czlonek[]);
  }

  function przelaczGrupe(id: number) {
    setZwinieteGrupy((z) => (z.includes(id) ? z.filter((x) => x !== id) : [...z, id]));
    setNowyKod("");
    setNowaEtykieta("");
    setBladCzlonka(null);
  }

  async function dodajCzlonka(g: Grupa) {
    if (nowyKod.trim() === "") {
      setBladCzlonka({ grupaId: g.id, tekst: "Wpisz kod ClimbOS osoby." });
      return;
    }
    setBladCzlonka(null);
    setDodawanie(true);
    const { error } = await supabase.rpc("dodaj_czlonka_do_grupy", {
      p_grupa_id: g.id,
      p_kod: nowyKod,
      p_etykieta: nowaEtykieta.trim() === "" ? null : nowaEtykieta.trim(),
    });
    setDodawanie(false);
    if (error) {
      console.error("Błąd dodawania członka:", error);
      // Komunikaty z bazy (kod P0001) są po polsku i zrozumiałe dla użytkownika.
      setBladCzlonka({
        grupaId: g.id,
        tekst: error.code === "P0001" ? error.message : "Nie udało się dodać osoby. Spróbuj ponownie.",
      });
      return;
    }
    setNowyKod("");
    setNowaEtykieta("");
    odswiezCzlonkow();
  }

  async function dodajOsobeRecznie(g: Grupa) {
    if (nowaEtykieta.trim() === "") {
      setBladCzlonka({ grupaId: g.id, tekst: "Wpisz imię i nazwisko osoby." });
      return;
    }
    setBladCzlonka(null);
    setDodawanie(true);
    const { error } = await supabase
      .from("czlonkowie_grup")
      .insert({ grupa_id: g.id, etykieta: nowaEtykieta.trim() });
    setDodawanie(false);
    if (error) {
      console.error("Błąd dodawania osoby bez konta:", error);
      setBladCzlonka({ grupaId: g.id, tekst: "Nie udało się dodać osoby. Spróbuj ponownie." });
      return;
    }
    setNowaEtykieta("");
    odswiezCzlonkow();
  }

  async function usunCzlonka(c: Czlonek) {
    if (!window.confirm(`Usunąć ${nazwaCzlonka(c)} z grupy?`)) return;
    const { error } = await supabase.from("czlonkowie_grup").delete().eq("id", c.id);
    if (error) {
      console.error("Błąd usuwania członka:", error);
      setBlad("Nie udało się usunąć osoby z grupy.");
      return;
    }
    odswiezCzlonkow();
  }

  async function zapiszEtykiete(c: Czlonek) {
    if (c.kod === null && edEtykieta.trim() === "") {
      setBlad("Osoba bez konta ClimbOS musi mieć imię.");
      return;
    }
    setBlad("");
    const { error } = await supabase
      .from("czlonkowie_grup")
      .update({ etykieta: edEtykieta.trim() === "" ? null : edEtykieta.trim() })
      .eq("id", c.id);
    if (error) {
      console.error("Błąd zapisu podpisu:", error);
      setBlad("Nie udało się zapisać podpisu.");
      return;
    }
    setEdytowanyCzlonekId(null);
    odswiezCzlonkow();
  }

  async function odswiez() {
    const { data, error } = await supabase
      .from("grupy")
      .select("id, nazwa, opis, kolor")
      .order("created_at", { ascending: true });
    if (error) {
      console.error("Błąd pobierania grup:", error);
      setBlad("Nie udało się odświeżyć listy grup.");
      return;
    }
    setGrupy(data as Grupa[]);
  }

  async function dodaj() {
    if (nazwa.trim() === "") {
      setBlad("Podaj nazwę grupy.");
      return;
    }
    setBlad("");
    setZapisywanie(true);
    const { error } = await supabase.from("grupy").insert({
      nazwa: nazwa.trim(),
      opis: opis.trim() === "" ? null : opis.trim(),
      kolor,
    });
    setZapisywanie(false);
    if (error) {
      console.error("Błąd dodawania grupy:", error);
      setBlad("Nie udało się dodać grupy.");
      return;
    }
    setNazwa("");
    setOpis("");
    setFormularz(false);
    odswiez();
  }

  function rozpocznijEdycje(g: Grupa) {
    setEdytowanaId(g.id);
    setEdNazwa(g.nazwa);
    setEdOpis(g.opis ?? "");
    setEdKolor(g.kolor);
    setBlad("");
  }

  async function zapiszEdycje(id: number) {
    if (edNazwa.trim() === "") {
      setBlad("Nazwa grupy nie może być pusta.");
      return;
    }
    setBlad("");
    const { error } = await supabase
      .from("grupy")
      .update({ nazwa: edNazwa.trim(), opis: edOpis.trim() === "" ? null : edOpis.trim(), kolor: edKolor })
      .eq("id", id);
    if (error) {
      console.error("Błąd edycji grupy:", error);
      setBlad("Nie udało się zapisać zmian.");
      return;
    }
    setEdytowanaId(null);
    odswiez();
  }

  async function usun(g: Grupa) {
    if (
      !window.confirm(
        `Usunąć grupę „${g.nazwa}”? Razem z nią zostaną usunięte jej bloki w harmonogramie trenera. Twój własny trening zostaje bez zmian.`
      )
    ) {
      return;
    }
    const { error } = await supabase.from("grupy").delete().eq("id", g.id);
    if (error) {
      console.error("Błąd usuwania grupy:", error);
      setBlad("Nie udało się usunąć grupy.");
      return;
    }
    odswiez();
  }

  return (
    <Card className="p-5 max-w-2xl">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="font-bold mb-1">Grupy</div>
          <p className="text-gray-500 text-sm">
            Sekcje i grupy, którymi zarządzasz. Osoby dodajesz po kodzie ClimbOS (widocznym w ich Profilu). Bloki w
            harmonogramie trenera są przypisane do grup.
          </p>
        </div>
        {!formularz && (
          <Button size="sm" onClick={() => setFormularz(true)}>
            <Plus size={14} className="mr-1" />
            Nowa grupa
          </Button>
        )}
      </div>

      {formularz && (
        <div className="rounded-md border border-gray-200 bg-gray-50 p-3 mb-4 flex flex-col gap-2">
          <Input value={nazwa} onChange={(e) => setNazwa(e.target.value)} placeholder="Nazwa grupy" autoFocus />
          <Input value={opis} onChange={(e) => setOpis(e.target.value)} placeholder="Opis (opcjonalnie)" />
          <WyborKoloru wartosc={kolor} zmienAction={setKolor} />
          <div className="flex gap-2">
            <Button size="sm" onClick={dodaj} disabled={zapisywanie}>
              {zapisywanie ? "Zapisywanie..." : "Dodaj grupę"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setFormularz(false);
                setNazwa("");
                setOpis("");
              }}
            >
              Anuluj
            </Button>
          </div>
        </div>
      )}

      {ladowanie ? (
        <Loader2 className="animate-spin text-gray-400" size={18} />
      ) : grupy.length === 0 ? (
        <p className="text-gray-400 text-sm">Nie masz jeszcze żadnej grupy.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {grupy.map((g) =>
            edytowanaId === g.id ? (
              <li key={g.id} className="rounded-md border border-gray-200 bg-gray-50 p-3 flex flex-col gap-2">
                <Input value={edNazwa} onChange={(e) => setEdNazwa(e.target.value)} autoFocus />
                <Input value={edOpis} onChange={(e) => setEdOpis(e.target.value)} placeholder="Opis (opcjonalnie)" />
                <WyborKoloru wartosc={edKolor} zmienAction={setEdKolor} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => zapiszEdycje(g.id)}>
                    <Check size={14} className="mr-1" />
                    Zapisz
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEdytowanaId(null)}>
                    <X size={14} />
                  </Button>
                </div>
              </li>
            ) : (
              <li
                key={g.id}
                className="rounded-md bg-gray-50 px-3 py-2 flex items-start gap-3"
                style={{ borderLeft: `4px solid ${g.kolor}` }}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{g.nazwa}</div>
                  {g.opis && <div className="text-xs text-gray-500 whitespace-pre-line">{g.opis}</div>}
                  <button
                    type="button"
                    onClick={() => przelaczGrupe(g.id)}
                    className="mt-1 text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1"
                  >
                    {zwinieteGrupy.includes(g.id) ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
                    Członkowie ({czlonkowie.filter((c) => c.grupa_id === g.id).length})
                  </button>

                  {!zwinieteGrupy.includes(g.id) && (
                    <div className="mt-2 flex flex-col gap-2">
                      {czlonkowie.filter((c) => c.grupa_id === g.id).length === 0 ? (
                        <p className="text-xs text-gray-400">Nikogo jeszcze nie dodano.</p>
                      ) : (
                        <ul className="flex flex-col gap-1">
                          {czlonkowie
                            .filter((c) => c.grupa_id === g.id)
                            .map((c) =>
                              edytowanyCzlonekId === c.id ? (
                                <li key={c.id} className="flex items-center gap-2">
                                  <Input
                                    value={edEtykieta}
                                    onChange={(e) => setEdEtykieta(e.target.value)}
                                    placeholder="Imię / podpis"
                                    className="h-7 text-sm max-w-[200px]"
                                    autoFocus
                                  />
                                  <button
                                    onClick={() => zapiszEtykiete(c)}
                                    className="text-green-600 hover:text-green-800"
                                    aria-label="Zapisz podpis"
                                  >
                                    <Check size={15} />
                                  </button>
                                  <button
                                    onClick={() => setEdytowanyCzlonekId(null)}
                                    className="text-gray-400 hover:text-red-600"
                                    aria-label="Anuluj"
                                  >
                                    <X size={15} />
                                  </button>
                                </li>
                              ) : (
                                <li key={c.id} className="flex items-center gap-2 text-sm">
                                  {c.etykieta && <span className="font-medium">{c.etykieta}</span>}
                                  {c.kod ? (
                                    <span className="font-mono text-xs text-gray-500">{formatujKod(c.kod)}</span>
                                  ) : (
                                    <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] text-gray-600">
                                      bez konta
                                    </span>
                                  )}
                                  <button
                                    onClick={() => {
                                      setEdytowanyCzlonekId(c.id);
                                      setEdEtykieta(c.etykieta ?? "");
                                    }}
                                    className="ml-auto text-gray-400 hover:text-blue-600"
                                    aria-label="Zmień podpis"
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button
                                    onClick={() => usunCzlonka(c)}
                                    className="text-gray-400 hover:text-red-600"
                                    aria-label="Usuń z grupy"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </li>
                              )
                            )}
                        </ul>
                      )}

                      <div className="flex gap-1.5">
                        {(
                          [
                            ["kod", "Z kontem ClimbOS (kod)"],
                            ["reczny", "Bez konta"],
                          ] as const
                        ).map(([tryb, etykieta]) => (
                          <button
                            key={tryb}
                            type="button"
                            onClick={() => {
                              setTrybDodawania(tryb);
                              setBladCzlonka(null);
                            }}
                            aria-pressed={trybDodawania === tryb}
                            className={`rounded-full px-3 py-1 text-xs border transition-colors ${
                              trybDodawania === tryb
                                ? "bg-gray-900 border-gray-900 text-white"
                                : "border-gray-300 text-gray-600 hover:border-gray-400"
                            }`}
                          >
                            {etykieta}
                          </button>
                        ))}
                      </div>

                      {trybDodawania === "kod" ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Input
                            value={nowyKod}
                            onChange={(e) => setNowyKod(e.target.value)}
                            placeholder="Kod ClimbOS, np. K7M2-9QXA"
                            className="h-8 text-sm w-[210px] font-mono"
                          />
                          <Input
                            value={nowaEtykieta}
                            onChange={(e) => setNowaEtykieta(e.target.value)}
                            placeholder="Imię / podpis (opcjonalnie)"
                            className="h-8 text-sm w-[200px]"
                          />
                          <Button size="sm" onClick={() => dodajCzlonka(g)} disabled={dodawanie}>
                            {dodawanie ? "Dodawanie..." : "Dodaj osobę"}
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <Input
                            value={nowaEtykieta}
                            onChange={(e) => setNowaEtykieta(e.target.value)}
                            placeholder="Imię i nazwisko"
                            className="h-8 text-sm w-[240px]"
                          />
                          <Button size="sm" onClick={() => dodajOsobeRecznie(g)} disabled={dodawanie}>
                            {dodawanie ? "Dodawanie..." : "Dodaj osobę"}
                          </Button>
                        </div>
                      )}
                      {bladCzlonka && bladCzlonka.grupaId === g.id && (
                        <p className="text-red-600 text-xs">{bladCzlonka.tekst}</p>
                      )}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => rozpocznijEdycje(g)}
                  className="text-gray-400 hover:text-blue-600"
                  aria-label="Edytuj grupę"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => usun(g)}
                  className="text-gray-400 hover:text-red-600"
                  aria-label="Usuń grupę"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            )
          )}
        </ul>
      )}

      {blad && <p className="text-red-600 text-sm mt-3">{blad}</p>}
    </Card>
  );
}
