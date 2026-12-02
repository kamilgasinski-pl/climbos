"use client";

import { useState, useEffect } from "react";
import { HeartPulse, X } from "lucide-react";
import { supabase } from "../supabaseclient";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import CwiczenieKarta from "./CwiczenieKarta";
import { Cwiczenie, dzisiajLokalnie } from "../engine/cwiczeniaEngine";

type ZestawFizjo = {
  id: number;
  nazwa: string;
  uraz_id: number | null;
  urazy: { nazwa: string } | null;
  cwiczenia_zestawu: Cwiczenie[];
};

function klasaBolu(poziom: number): string {
  if (poziom <= 3) return "bg-emerald-100 text-emerald-800";
  if (poziom <= 6) return "bg-amber-100 text-amber-800";
  return "bg-red-100 text-red-800";
}

/**
 * Panel w Realizacji po odhaczeniu zadania fizjoterapii: opcjonalny zapis
 * wyników ćwiczeń zestawu oraz poziomu bólu (do dziennika urazu).
 */
export default function ZapisWynikowFizjo({
  zestawId,
  tytul,
  zamknijAction,
}: {
  zestawId: number;
  tytul: string;
  zamknijAction: () => void;
}) {
  const [zestaw, setZestaw] = useState<ZestawFizjo | null>(null);
  const [ladowanie, setLadowanie] = useState(true);
  const [blad, setBlad] = useState("");

  const [poziom, setPoziom] = useState(3);
  const [notatka, setNotatka] = useState("");
  const [zapisywanie, setZapisywanie] = useState(false);
  const [zapisanyBol, setZapisanyBol] = useState<number | null>(null);

  useEffect(() => {
    let aktualne = true;
    supabase
      .from("zestawy_cwiczen")
      .select("id, nazwa, uraz_id, urazy(nazwa), cwiczenia_zestawu(*)")
      .eq("id", zestawId)
      .order("kolejnosc", { referencedTable: "cwiczenia_zestawu", ascending: true })
      .single()
      .then(({ data, error }) => {
        if (!aktualne) return;
        if (error) {
          console.error("Błąd pobierania zestawu fizjoterapii:", error);
          setBlad("Nie udało się pobrać zestawu.");
        } else {
          setZestaw(data as unknown as ZestawFizjo);
        }
        setLadowanie(false);
      });
    return () => {
      aktualne = false;
    };
  }, [zestawId]);

  async function zapiszBol() {
    if (!zestaw?.uraz_id) return;
    setBlad("");
    setZapisywanie(true);
    const { error } = await supabase.from("bol_urazu").insert({
      uraz_id: zestaw.uraz_id,
      data: dzisiajLokalnie(),
      poziom,
      notatka: notatka.trim() === "" ? null : notatka.trim(),
    });
    setZapisywanie(false);
    if (error) {
      console.error("Błąd zapisu bólu:", error);
      setBlad("Nie udało się zapisać bólu.");
      return;
    }
    setZapisanyBol(poziom);
    setNotatka("");
  }

  return (
    <Card className="mt-4 p-4 border-l-4 border-l-emerald-500">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-bold flex items-center gap-2">
            <HeartPulse size={17} className="text-emerald-600" />
            {tytul}
          </div>
          <p className="text-gray-500 text-xs mt-0.5">
            Zadanie odhaczone. Wyniki ćwiczeń i ból są opcjonalne, możesz od razu zamknąć panel.
          </p>
        </div>
        <button
          onClick={zamknijAction}
          className="text-gray-400 hover:text-gray-700 shrink-0"
          aria-label="Zamknij panel wyników"
        >
          <X size={16} />
        </button>
      </div>

      {ladowanie ? (
        <p className="text-gray-500 text-sm mt-3">Ładowanie...</p>
      ) : !zestaw ? (
        <p className="text-gray-400 text-sm mt-3">{blad || "Nie znaleziono zestawu."}</p>
      ) : (
        <div className="mt-3 flex flex-col gap-4">
          <div>
            <div className="text-sm font-medium mb-2">Wyniki ćwiczeń: {zestaw.nazwa}</div>
            {zestaw.cwiczenia_zestawu.length === 0 ? (
              <p className="text-gray-400 text-sm">Ten zestaw nie ma jeszcze ćwiczeń.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {zestaw.cwiczenia_zestawu.map((c) => (
                  <CwiczenieKarta key={c.id} cwiczenie={c} zmianaAction={() => {}} tylkoWpisy />
                ))}
              </div>
            )}
          </div>

          {zestaw.uraz_id && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-3 flex flex-col gap-2">
              <div className="text-sm font-medium">
                Ból po ćwiczeniach{zestaw.urazy ? ` (${zestaw.urazy.nazwa})` : ""}
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={poziom}
                  onChange={(e) => setPoziom(Number(e.target.value))}
                  className="w-40 accent-emerald-600"
                  aria-label="Poziom bólu 0-10"
                />
                <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${klasaBolu(poziom)}`}>
                  {poziom}/10
                </span>
              </div>
              <Input
                value={notatka}
                onChange={(e) => setNotatka(e.target.value)}
                placeholder="Notatka (opcjonalnie)"
                className="h-8 text-sm max-w-md"
              />
              {blad && <p className="text-red-600 text-xs">{blad}</p>}
              <div className="flex items-center gap-3">
                <Button size="sm" className="w-fit" onClick={zapiszBol} disabled={zapisywanie}>
                  {zapisywanie ? "Zapisywanie..." : "Zapisz ból"}
                </Button>
                {zapisanyBol !== null && (
                  <span className="text-emerald-700 text-sm">Zapisano: {zapisanyBol}/10</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
