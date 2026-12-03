"use client";

import { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { HeartPulse, Pencil, Trash2, ChevronDown, ChevronUp, Check, X } from "lucide-react";
import { supabase } from "../supabaseclient";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import ZestawyCwiczen from "./ZestawyCwiczen";
import PostepZestawow from "./PostepZestawow";
import { dzisiajLokalnie } from "../engine/cwiczeniaEngine";

type StatusUrazu = "aktywny" | "wyleczony";

type Uraz = {
  id: number;
  nazwa: string;
  data_urazu: string | null;
  status: StatusUrazu;
  notatka: string | null;
};

type WpisBolu = {
  id: number;
  uraz_id: number;
  data: string;
  poziom: number;
  notatka: string | null;
};

type DaneUrazu = { nazwa: string; data_urazu: string; notatka: string };

function formatujDate(data: string): string {
  const [r, m, d] = data.split("-").map(Number);
  return new Date(r, m - 1, d).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

/** Kolor poziomu bólu: zielony (0-3), pomarańczowy (4-6), czerwony (7-10). */
function klasaBolu(poziom: number): string {
  if (poziom <= 3) return "bg-emerald-100 text-emerald-800";
  if (poziom <= 6) return "bg-amber-100 text-amber-800";
  return "bg-red-100 text-red-800";
}

function FormularzUrazu({
  poczatkowe,
  etykietaZapisu,
  zapiszAction,
  anulujAction,
}: {
  poczatkowe: DaneUrazu;
  etykietaZapisu: string;
  zapiszAction: (dane: DaneUrazu) => Promise<string | null>;
  anulujAction: () => void;
}) {
  const [nazwa, setNazwa] = useState(poczatkowe.nazwa);
  const [dataUrazu, setDataUrazu] = useState(poczatkowe.data_urazu);
  const [notatka, setNotatka] = useState(poczatkowe.notatka);
  const [blad, setBlad] = useState("");
  const [zapisywanie, setZapisywanie] = useState(false);

  async function zapisz() {
    if (nazwa.trim() === "") {
      setBlad("Podaj nazwę urazu.");
      return;
    }
    setBlad("");
    setZapisywanie(true);
    const wynik = await zapiszAction({
      nazwa: nazwa.trim(),
      data_urazu: dataUrazu,
      notatka: notatka.trim(),
    });
    setZapisywanie(false);
    if (wynik) setBlad(wynik);
  }

  return (
    <div className="flex flex-col gap-2">
      <Input
        value={nazwa}
        onChange={(e) => setNazwa(e.target.value)}
        placeholder="Uraz (np. Palec serdeczny, blok A2)"
        className="max-w-sm"
        autoFocus
      />
      <label className="text-gray-500 text-xs">
        Data urazu (opcjonalnie)
        <Input
          type="date"
          value={dataUrazu}
          onChange={(e) => setDataUrazu(e.target.value)}
          className="max-w-[180px] mt-1"
        />
      </label>
      <textarea
        value={notatka}
        onChange={(e) => setNotatka(e.target.value)}
        placeholder="Notatki: diagnoza, zalecenia lekarza lub fizjoterapeuty (opcjonalnie)"
        rows={2}
        className="p-2 border border-gray-300 rounded-md resize-none text-sm max-w-xl"
      />
      {blad && <p className="text-red-600 text-sm">{blad}</p>}
      <div className="flex gap-2 mt-1">
        <Button onClick={zapisz} disabled={zapisywanie}>
          {zapisywanie ? "Zapisywanie..." : etykietaZapisu}
        </Button>
        <Button variant="outline" onClick={anulujAction}>
          Anuluj
        </Button>
      </div>
    </div>
  );
}

function DziennikBolu({
  uraz,
  wpisy,
  zmianaAction,
}: {
  uraz: Uraz;
  wpisy: WpisBolu[];
  zmianaAction: () => void;
}) {
  const [poziom, setPoziom] = useState(3);
  const [data, setData] = useState(dzisiajLokalnie());
  const [notatka, setNotatka] = useState("");
  const [blad, setBlad] = useState("");
  const [zapisywanie, setZapisywanie] = useState(false);
  const [edytowanyWpisId, setEdytowanyWpisId] = useState<number | null>(null);
  const [edPoziom, setEdPoziom] = useState(0);
  const [edData, setEdData] = useState("");
  const [edNotatka, setEdNotatka] = useState("");

  const chronologicznie = [...wpisy].sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id);
  const ostatnie = [...chronologicznie].reverse().slice(0, 5);

  async function zapisz() {
    setBlad("");
    setZapisywanie(true);
    const { error } = await supabase.from("bol_urazu").insert({
      uraz_id: uraz.id,
      data,
      poziom,
      notatka: notatka.trim() === "" ? null : notatka.trim(),
    });
    setZapisywanie(false);
    if (error) {
      console.error("Błąd zapisu bólu:", error);
      setBlad("Nie udało się zapisać wpisu.");
      return;
    }
    setNotatka("");
    zmianaAction();
  }

  function rozpocznijEdycje(w: WpisBolu) {
    setEdytowanyWpisId(w.id);
    setEdPoziom(w.poziom);
    setEdData(w.data);
    setEdNotatka(w.notatka ?? "");
    setBlad("");
  }

  async function zapiszEdycje(id: number) {
    if (edData === "") {
      setBlad("Podaj datę wpisu.");
      return;
    }
    setBlad("");
    const { error } = await supabase
      .from("bol_urazu")
      .update({
        data: edData,
        poziom: edPoziom,
        notatka: edNotatka.trim() === "" ? null : edNotatka.trim(),
      })
      .eq("id", id);
    if (error) {
      console.error("Błąd edycji wpisu bólu:", error);
      setBlad("Nie udało się zapisać zmian.");
      return;
    }
    setEdytowanyWpisId(null);
    zmianaAction();
  }

  async function usun(id: number) {
    if (!window.confirm("Usunąć ten wpis bólu?")) return;
    const { error } = await supabase.from("bol_urazu").delete().eq("id", id);
    if (error) {
      console.error("Błąd usuwania wpisu bólu:", error);
      setBlad("Nie udało się usunąć wpisu.");
      return;
    }
    zmianaAction();
  }

  return (
    <div>
      <h3 className="font-bold">Dziennik bólu</h3>

      <div className="mt-2 rounded-md border border-emerald-200 bg-emerald-50/50 p-3 flex flex-col gap-2">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm text-gray-600">Ból:</span>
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
          <Input
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            className="max-w-[160px] h-8 text-sm"
          />
        </div>
        <Input
          value={notatka}
          onChange={(e) => setNotatka(e.target.value)}
          placeholder="Notatka (np. po treningu, rano, przy chwytaniu)"
          className="h-8 text-sm max-w-md"
        />
        {blad && <p className="text-red-600 text-xs">{blad}</p>}
        <Button size="sm" className="w-fit" onClick={zapisz} disabled={zapisywanie}>
          {zapisywanie ? "Zapisywanie..." : "Zapisz ból"}
        </Button>
      </div>

      {chronologicznie.length >= 2 && (
        <div className="mt-3">
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={chronologicznie} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="data" tickFormatter={formatujDate} tick={{ fontSize: 11, fill: "#6b7280" }} />
              <YAxis domain={[0, 10]} ticks={[0, 5, 10]} tick={{ fontSize: 11, fill: "#6b7280" }} width={28} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const w = payload[0].payload as WpisBolu;
                  return (
                    <div className="bg-white border border-gray-300 rounded-md px-3 py-2 shadow-sm">
                      <div className="text-sm text-gray-500">{formatujDate(w.data)}</div>
                      <div className="font-bold">{w.poziom}/10</div>
                      {w.notatka && <div className="text-xs text-gray-500">{w.notatka}</div>}
                    </div>
                  );
                }}
              />
              <Line
                type="monotone"
                dataKey="poziom"
                stroke="#059669"
                strokeWidth={2}
                dot={{ r: 3, fill: "#059669" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {ostatnie.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {ostatnie.map((w) =>
            edytowanyWpisId === w.id ? (
              <li
                key={w.id}
                className="rounded-md border border-emerald-200 bg-emerald-50/50 p-2 flex flex-col gap-2"
              >
                <div className="flex items-center gap-3 flex-wrap">
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={edPoziom}
                    onChange={(e) => setEdPoziom(Number(e.target.value))}
                    className="w-40 accent-emerald-600"
                    aria-label="Poziom bólu 0-10"
                  />
                  <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${klasaBolu(edPoziom)}`}>
                    {edPoziom}/10
                  </span>
                  <Input
                    type="date"
                    value={edData}
                    onChange={(e) => setEdData(e.target.value)}
                    className="max-w-[160px] h-8 text-sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    value={edNotatka}
                    onChange={(e) => setEdNotatka(e.target.value)}
                    placeholder="Notatka"
                    className="h-8 text-sm max-w-md"
                  />
                  <button
                    onClick={() => zapiszEdycje(w.id)}
                    className="text-green-600 hover:text-green-800"
                    aria-label="Zapisz zmiany"
                  >
                    <Check size={16} />
                  </button>
                  <button
                    onClick={() => setEdytowanyWpisId(null)}
                    className="text-gray-400 hover:text-red-600"
                    aria-label="Anuluj edycję"
                  >
                    <X size={16} />
                  </button>
                </div>
              </li>
            ) : (
              <li key={w.id} className="flex items-start gap-2 text-sm">
                <span className="text-gray-500 w-14 shrink-0">{formatujDate(w.data)}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold shrink-0 ${klasaBolu(w.poziom)}`}>
                  {w.poziom}/10
                </span>
                {w.notatka && <span className="text-gray-600 min-w-0 break-words">{w.notatka}</span>}
                <button
                  onClick={() => rozpocznijEdycje(w)}
                  className="ml-auto text-gray-300 hover:text-blue-600 shrink-0"
                  aria-label="Edytuj wpis bólu"
                >
                  <Pencil size={13} />
                </button>
                <button
                  onClick={() => usun(w.id)}
                  className="text-gray-300 hover:text-red-600 shrink-0"
                  aria-label="Usuń wpis bólu"
                >
                  <Trash2 size={13} />
                </button>
              </li>
            )
          )}
        </ul>
      )}
    </div>
  );
}

export default function Fizjoterapia() {
  const [urazy, setUrazy] = useState<Uraz[]>([]);
  const [bol, setBol] = useState<WpisBolu[]>([]);
  const [ladowanie, setLadowanie] = useState(true);
  const [blad, setBlad] = useState("");

  const [nowyUraz, setNowyUraz] = useState(false);
  const [edytowanyId, setEdytowanyId] = useState<number | null>(null);
  // Aktywne urazy są domyślnie rozwinięte, wyleczone zwinięte; zbiór trzyma ręczne odwrócenia.
  const [odwroconeId, setOdwroconeId] = useState<Set<number>>(new Set());

  useEffect(() => {
    pobierz();
  }, []);

  async function pobierz() {
    const [wynikUrazow, wynikBolu] = await Promise.all([
      supabase.from("urazy").select("*").order("created_at", { ascending: false }),
      supabase.from("bol_urazu").select("*").order("data", { ascending: true }),
    ]);

    if (wynikUrazow.error || wynikBolu.error) {
      console.error("Błąd pobierania fizjoterapii:", wynikUrazow.error ?? wynikBolu.error);
      setBlad("Nie udało się pobrać danych. Odśwież stronę.");
      setLadowanie(false);
      return;
    }
    setUrazy(wynikUrazow.data as Uraz[]);
    setBol(wynikBolu.data as WpisBolu[]);
    setLadowanie(false);
  }

  async function utworzUraz(dane: DaneUrazu): Promise<string | null> {
    const { error } = await supabase.from("urazy").insert({
      nazwa: dane.nazwa,
      data_urazu: dane.data_urazu === "" ? null : dane.data_urazu,
      notatka: dane.notatka === "" ? null : dane.notatka,
    });
    if (error) {
      console.error("Błąd tworzenia urazu:", error);
      return "Nie udało się zapisać urazu.";
    }
    setNowyUraz(false);
    await pobierz();
    return null;
  }

  async function zapiszUraz(id: number, dane: DaneUrazu): Promise<string | null> {
    const { error } = await supabase
      .from("urazy")
      .update({
        nazwa: dane.nazwa,
        data_urazu: dane.data_urazu === "" ? null : dane.data_urazu,
        notatka: dane.notatka === "" ? null : dane.notatka,
      })
      .eq("id", id);
    if (error) {
      console.error("Błąd edycji urazu:", error);
      return "Nie udało się zapisać zmian.";
    }
    setEdytowanyId(null);
    await pobierz();
    return null;
  }

  async function zmienStatus(uraz: Uraz) {
    const nowy: StatusUrazu = uraz.status === "aktywny" ? "wyleczony" : "aktywny";
    const { error } = await supabase.from("urazy").update({ status: nowy }).eq("id", uraz.id);
    if (error) {
      console.error("Błąd zmiany statusu:", error);
      setBlad("Nie udało się zmienić statusu.");
      return;
    }
    pobierz();
  }

  async function usunUraz(uraz: Uraz) {
    const potwierdzenie = window.confirm(
      `Usunąć uraz „${uraz.nazwa}” razem z dziennikiem bólu, planem rehabilitacji i historią wykonań ćwiczeń?`
    );
    if (!potwierdzenie) return;

    const { error } = await supabase.from("urazy").delete().eq("id", uraz.id);
    if (error) {
      console.error("Błąd usuwania urazu:", error);
      setBlad("Nie udało się usunąć urazu.");
      return;
    }
    pobierz();
  }

  function przelaczZwiniecie(id: number) {
    setOdwroconeId((poprzednie) => {
      const nowe = new Set(poprzednie);
      if (nowe.has(id)) nowe.delete(id);
      else nowe.add(id);
      return nowe;
    });
  }

  if (ladowanie) return <p className="text-gray-500 py-5">Ładowanie...</p>;

  const posortowane = [...urazy].sort((a, b) => {
    if (a.status !== b.status) return a.status === "aktywny" ? -1 : 1;
    return 0;
  });

  return (
    <div className="flex flex-col gap-4 mt-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <HeartPulse size={22} className="text-emerald-600" />
            Fizjoterapia
          </h2>
          <p className="text-gray-500 text-sm mt-0.5">
            Urazy, dziennik bólu i plan rehabilitacji z zestawami ćwiczeń.
          </p>
        </div>
        {!nowyUraz && (
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            onClick={() => setNowyUraz(true)}
          >
            + Nowy uraz
          </Button>
        )}
      </div>

      {blad && <p className="text-red-600 text-sm">{blad}</p>}

      {nowyUraz && (
        <Card className="p-4 border-l-4 border-l-emerald-500">
          <FormularzUrazu
            poczatkowe={{ nazwa: "", data_urazu: "", notatka: "" }}
            etykietaZapisu="Dodaj uraz"
            zapiszAction={utworzUraz}
            anulujAction={() => setNowyUraz(false)}
          />
        </Card>
      )}

      {urazy.length === 0 && !nowyUraz && (
        <p className="text-gray-400 text-sm">
          Brak urazów. Dodaj pierwszy, a następnie zbuduj do niego plan rehabilitacji.
        </p>
      )}

      {posortowane.map((uraz) => {
        const wpisy = bol.filter((w) => w.uraz_id === uraz.id);
        const ostatniBol = wpisy.length > 0 ? wpisy[wpisy.length - 1] : null;
        const aktywny = uraz.status === "aktywny";
        const zwiniety = aktywny ? odwroconeId.has(uraz.id) : !odwroconeId.has(uraz.id);

        return (
          <Card
            key={uraz.id}
            className={`p-4 border-l-4 ${aktywny ? "border-l-emerald-500" : "border-l-gray-300 opacity-90"}`}
          >
            {edytowanyId === uraz.id ? (
              <FormularzUrazu
                poczatkowe={{
                  nazwa: uraz.nazwa,
                  data_urazu: uraz.data_urazu ?? "",
                  notatka: uraz.notatka ?? "",
                }}
                etykietaZapisu="Zapisz zmiany"
                zapiszAction={(dane) => zapiszUraz(uraz.id, dane)}
                anulujAction={() => setEdytowanyId(null)}
              />
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-lg flex items-center gap-2 flex-wrap">
                      <HeartPulse size={17} className={aktywny ? "text-emerald-600" : "text-gray-400"} />
                      {uraz.nazwa}
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          aktywny ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {aktywny ? "Aktywny" : "Wyleczony"}
                      </span>
                      {ostatniBol && (
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${klasaBolu(ostatniBol.poziom)}`}>
                          Ból {ostatniBol.poziom}/10
                        </span>
                      )}
                    </div>
                    {uraz.data_urazu && (
                      <div className="text-gray-500 text-xs mt-0.5">
                        Od {formatujDate(uraz.data_urazu)} {uraz.data_urazu.slice(0, 4)}
                      </div>
                    )}
                    {uraz.notatka && (
                      <p className="text-gray-600 text-sm mt-1 whitespace-pre-line">{uraz.notatka}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => setEdytowanyId(uraz.id)}
                      className="text-gray-400 hover:text-blue-600"
                      aria-label="Edytuj uraz"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => usunUraz(uraz)}
                      className="text-gray-400 hover:text-red-600"
                      aria-label="Usuń uraz"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="flex gap-2 mt-3 flex-wrap">
                  <button
                    onClick={() => zmienStatus(uraz)}
                    className="rounded-full border border-emerald-600 px-3 py-1 text-sm text-emerald-700 hover:bg-emerald-50"
                  >
                    {aktywny ? "Oznacz jako wyleczony" : "Wznów leczenie"}
                  </button>
                  <button
                    onClick={() => przelaczZwiniecie(uraz.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-600 hover:bg-gray-50"
                  >
                    {zwiniety ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    {zwiniety ? "Pokaż szczegóły" : "Ukryj szczegóły"}
                  </button>
                </div>

                {!zwiniety && (
                  <div className="mt-4 flex flex-col gap-6">
                    <DziennikBolu uraz={uraz} wpisy={wpisy} zmianaAction={pobierz} />
                    <ZestawyCwiczen typ="fizjo" urazId={uraz.id} osadzony />
                  </div>
                )}
              </>
            )}
          </Card>
        );
      })}

      {urazy.length > 0 && <PostepZestawow typ="fizjo" />}
    </div>
  );
}
