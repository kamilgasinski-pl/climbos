"use client";

import { useEffect, useState } from "react";
import { supabase } from "../supabaseclient";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import { Check, Dumbbell, HeartPulse } from "lucide-react";
import { KOLOR_FIZJO, TLO_FIZJO } from "./fizjoStyl";
import Konfetti from "./Konfetti";
import { zapewnijTydzien, poniedzialekISO } from "../engine/planTygodniaEngine";
import { buttonVariants } from "@/components/ui/button";

const DNI_TYGODNIA = ["Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota", "Niedziela"];

type BlokDzisiaj = {
  id: number;
  godzina_start: string;
  godzina_koniec: string;
  tytul: string;
  kategorie_treningowe: { nazwa: string; kolor: string } | null;
  zestawy_cwiczen: { id: number; nazwa: string; typ: "trening" | "fizjo" } | null;
};

type Wykonanie = {
  id: number;
  blok_id: number;
  tydzien_start: string;
};

type CelDzienny = {
  id: number;
  tytul: string;
  wykonany: boolean;
};

type Props = {
  onZmianaAction?: () => void;
};

function dzisiejszyIndeks(): number {
  const jsDzien = new Date().getDay();
  return (jsDzien + 6) % 7;
}

function toISODate(data: Date): string {
  return data.toISOString().split("T")[0];
}

function skroconaGodzina(godzina: string): string {
  return godzina.slice(0, 5);
}

export default function DzisiejszeAktywnosci({ onZmianaAction }: Props) {
  const [bloki, setBloki] = useState<BlokDzisiaj[]>([]);
  const [wykonania, setWykonania] = useState<Wykonanie[]>([]);
  const [celeDzienne, setCeleDzienne] = useState<CelDzienny[]>([]);
  const [ladowanie, setLadowanie] = useState(true);
  const [blad, setBlad] = useState("");
  const [konfetti, setKonfetti] = useState(0);

  const tydzienStart = poniedzialekISO(new Date());
  const dzisiaj = toISODate(new Date());

  useEffect(() => {
    pobierz();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function pobierz() {
    try {
      await zapewnijTydzien(tydzienStart);
    } catch (e) {
      console.error("Błąd przygotowania bieżącego tygodnia:", e);
      setBlad("Nie udało się przygotować planu bieżącego tygodnia.");
      setLadowanie(false);
      return;
    }

    const [blokiRes, wykonaniaRes, dzienneRes] = await Promise.all([
      supabase
        .from("bloki_tygodniowe")
        .select(
          "id, godzina_start, godzina_koniec, tytul, kategorie_treningowe(nazwa, kolor), zestawy_cwiczen(id, nazwa, typ)"
        )
        .eq("tydzien_start", tydzienStart)
        .eq("dzien_tygodnia", dzisiejszyIndeks())
        .eq("pomijaj_w_realizacji", false)
        .order("godzina_start", { ascending: true }),
      supabase.from("wykonania_blokow").select("id, blok_id, tydzien_start").eq("tydzien_start", tydzienStart),
      supabase.from("cele_dzienne").select("id, tytul, wykonany").eq("data", dzisiaj),
    ]);

    if (blokiRes.error || wykonaniaRes.error || dzienneRes.error) {
      console.error(
        "Błąd pobierania dzisiejszych aktywności:",
        blokiRes.error ?? wykonaniaRes.error ?? dzienneRes.error
      );
      setBlad("Nie udało się pobrać dzisiejszych aktywności.");
      setLadowanie(false);
      return;
    }
    setBloki(blokiRes.data as unknown as BlokDzisiaj[]);
    setWykonania(wykonaniaRes.data as Wykonanie[]);
    setCeleDzienne(dzienneRes.data as CelDzienny[]);
    setLadowanie(false);
  }

  async function przelaczWykonanie(blokId: number) {
    const istniejace = wykonania.find((w) => w.blok_id === blokId);

    if (istniejace) {
      const { error } = await supabase.from("wykonania_blokow").delete().eq("id", istniejace.id);
      if (error) {
        console.error("Błąd usuwania wykonania:", error);
        setBlad("Nie udało się zaktualizować. Spróbuj ponownie.");
        return;
      }
      setWykonania((poprzednie) => poprzednie.filter((w) => w.id !== istniejace.id));
    } else {
      const { data, error } = await supabase
        .from("wykonania_blokow")
        .insert({ blok_id: blokId, tydzien_start: tydzienStart })
        .select()
        .single();

      if (error) {
        console.error("Błąd zapisu wykonania:", error);
        setBlad("Nie udało się zaktualizować. Spróbuj ponownie.");
        return;
      }
      setWykonania((poprzednie) => [...poprzednie, data as Wykonanie]);
      if (wszystkoGotowe([...wykonania, data as Wykonanie], celeDzienne)) setKonfetti((n) => n + 1);
    }

    onZmianaAction?.();
  }

  async function przelaczCelDzienny(cel: CelDzienny) {
    const { error } = await supabase
      .from("cele_dzienne")
      .update({ wykonany: !cel.wykonany })
      .eq("id", cel.id);

    if (error) {
      console.error("Błąd aktualizacji aktywności:", error);
      setBlad("Nie udało się zaktualizować. Spróbuj ponownie.");
      return;
    }

    const noweCele = celeDzienne.map((c) => (c.id === cel.id ? { ...c, wykonany: !c.wykonany } : c));
    setCeleDzienne(noweCele);
    if (!cel.wykonany && wszystkoGotowe(wykonania, noweCele)) setKonfetti((n) => n + 1);
  }

  // Wszystkie dzisiejsze bloki i dodatkowe aktywności są odhaczone (i jest co odhaczać).
  function wszystkoGotowe(listaWykonan: Wykonanie[], listaCelow: CelDzienny[]): boolean {
    if (bloki.length + listaCelow.length === 0) return false;
    return (
      bloki.every((b) => listaWykonan.some((w) => w.blok_id === b.id)) &&
      listaCelow.every((c) => c.wykonany)
    );
  }

  const dzisiejszaNazwa = DNI_TYGODNIA[dzisiejszyIndeks()];
  const brakCzegokolwiek = bloki.length === 0 && celeDzienne.length === 0;

  return (
    <Card className="p-4 mt-6">
      <Konfetti wyzwalacz={konfetti} />
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 mb-3">
        <h2 className="font-bold text-lg">Dzisiejsze aktywności</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/planner?tab=realizacja" className={buttonVariants({ size: "sm" })}>
            Zobacz w Planerze
          </Link>
          <span className="text-gray-400 text-sm">{dzisiejszaNazwa}</span>
        </div>
      </div>

      {ladowanie ? (
        <p className="text-gray-500 text-sm">Ładowanie...</p>
      ) : blad ? (
        <p className="text-red-600 text-sm">{blad}</p>
      ) : brakCzegokolwiek ? (
        <div className="text-gray-500 text-sm">
          Nic nie zaplanowano na dziś.{" "}
                    <Link
            href="/planner?tab=harmonogram"
            className={`${buttonVariants({ size: "sm" })} ml-2`}
          >
            + Dodaj aktywność
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {bloki.map((b) => {
            const fizjo = b.zestawy_cwiczen?.typ === "fizjo";
            const kolor = fizjo ? KOLOR_FIZJO : b.kategorie_treningowe?.kolor ?? "#9ca3af";
            const wykonano = wykonania.some((w) => w.blok_id === b.id);
            return (
              <li
                key={`blok-${b.id}`}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-3 py-2"
                style={{
                  backgroundColor: kolor + "1a",
                  backgroundImage: fizjo ? TLO_FIZJO : undefined,
                  borderLeft: `${fizjo ? 4 : 3}px solid ${kolor}`,
                }}
              >
                <button
                  onClick={() => przelaczWykonanie(b.id)}
                  className={`w-5 h-5 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
                    wykonano
                      ? "bg-green-600 border-green-600 text-white"
                      : "border-gray-300 hover:border-gray-400"
                  }`}
                  aria-label={wykonano ? "Oznacz jako niewykonane" : "Oznacz jako wykonane"}
                >
                  {wykonano && <Check size={12} />}
                </button>
                <span className="text-sm font-mono text-gray-500 md:w-[90px] shrink-0">
                  {skroconaGodzina(b.godzina_start)}–{skroconaGodzina(b.godzina_koniec)}
                </span>
                <span
                  className={`text-sm font-medium min-w-0 flex-1 basis-32 ${
                    wykonano ? "line-through text-gray-400" : ""
                  }`}
                >
                  {b.tytul}
                </span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 basis-full pl-8 md:pl-0 md:basis-auto md:ml-auto">
                  {b.zestawy_cwiczen && (
                    <Link
                      href={fizjo ? "/planner?tab=fizjoterapia" : "/planner?tab=zestawy"}
                      className={`${buttonVariants({ size: "sm" })} max-w-full ${
                        fizjo ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""
                      }`}
                      title={`${fizjo ? "Otwórz fizjoterapię" : "Otwórz zestaw"}: ${b.zestawy_cwiczen.nazwa}`}
                    >
                      {fizjo ? <HeartPulse size={12} /> : <Dumbbell size={12} />}
                      {b.zestawy_cwiczen.nazwa}
                    </Link>
                  )}
                  {b.kategorie_treningowe?.nazwa && (
                    <span className="text-xs text-gray-400">{b.kategorie_treningowe.nazwa}</span>
                  )}
                </div>
              </li>
            );
          })}

          {celeDzienne.map((cel) => (
            <li
              key={`dzienny-${cel.id}`}
              className="flex items-center gap-3 rounded-md px-3 py-2 bg-gray-50"
            >
              <button
                onClick={() => przelaczCelDzienny(cel)}
                className={`w-5 h-5 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
                  cel.wykonany
                    ? "bg-green-600 border-green-600 text-white"
                    : "border-gray-300 hover:border-gray-400"
                }`}
                aria-label={cel.wykonany ? "Oznacz jako niewykonane" : "Oznacz jako wykonane"}
              >
                {cel.wykonany && <Check size={12} />}
              </button>
              <span className={`text-sm font-medium ${cel.wykonany ? "line-through text-gray-400" : ""}`}>
                {cel.tytul}
              </span>
              <span className="text-xs text-gray-400 ml-auto">Dodatkowe</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}