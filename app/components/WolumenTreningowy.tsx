"use client";

import { useState } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Button } from "@/components/ui/button";

type Sesja = { data_treningu: string; czas_trwania_min: number };

type Okres = "tydzien" | "miesiac";

type Punkt = { klucz: string; etykieta: string; godziny: number; treningi: number };

const LICZBA_OKRESOW = 12;
const MIESIACE = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];

function dataZISO(iso: string): Date {
  const [r, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(r, m - 1, d));
}

function naISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function poniedzialek(iso: string): string {
  const d = dataZISO(iso);
  const dzien = (d.getUTCDay() + 6) % 7; // 0 = poniedziałek
  d.setUTCDate(d.getUTCDate() - dzien);
  return naISO(d);
}

/** Klucze ostatnich N okresów (łącznie z bieżącym), od najstarszego. */
function ostatnieOkresy(okres: Okres, n: number): string[] {
  const dzis = new Date();
  const dzisISO = naISO(new Date(Date.UTC(dzis.getFullYear(), dzis.getMonth(), dzis.getDate())));
  const klucze: string[] = [];

  if (okres === "tydzien") {
    const biezacy = dataZISO(poniedzialek(dzisISO));
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(biezacy);
      d.setUTCDate(d.getUTCDate() - 7 * i);
      klucze.push(naISO(d));
    }
  } else {
    const r = dzis.getFullYear();
    const m = dzis.getMonth();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(r, m - i, 1));
      klucze.push(naISO(d).slice(0, 7));
    }
  }
  return klucze;
}

function etykieta(klucz: string, okres: Okres): string {
  if (okres === "miesiac") {
    const [r, m] = klucz.split("-").map(Number);
    return `${MIESIACE[m - 1]} ${String(r).slice(2)}`;
  }
  const d = dataZISO(klucz);
  return `${d.getUTCDate()} ${MIESIACE[d.getUTCMonth()]}`;
}

function policz(sesje: Sesja[], okres: Okres): Punkt[] {
  const klucze = ostatnieOkresy(okres, LICZBA_OKRESOW);
  const mapa = new Map<string, { minuty: number; treningi: number }>(
    klucze.map((k) => [k, { minuty: 0, treningi: 0 }])
  );

  for (const s of sesje) {
    const klucz = okres === "tydzien" ? poniedzialek(s.data_treningu) : s.data_treningu.slice(0, 7);
    const wpis = mapa.get(klucz);
    if (!wpis) continue;
    wpis.minuty += s.czas_trwania_min;
    wpis.treningi += 1;
  }

  return klucze.map((k) => {
    const w = mapa.get(k)!;
    return {
      klucz: k,
      etykieta: etykieta(k, okres),
      godziny: Math.round((w.minuty / 60) * 10) / 10,
      treningi: w.treningi,
    };
  });
}

export default function WolumenTreningowy({ sesje }: { sesje: Sesja[] }) {
  const [okres, setOkres] = useState<Okres>("tydzien");
  const dane = policz(sesje, okres);
  const brakDanych = dane.every((p) => p.treningi === 0);

  return (
    <div>
      <div className="flex gap-2 mb-3">
        <Button size="sm" variant={okres === "tydzien" ? "default" : "outline"} onClick={() => setOkres("tydzien")}>
          Tygodnie
        </Button>
        <Button size="sm" variant={okres === "miesiac" ? "default" : "outline"} onClick={() => setOkres("miesiac")}>
          Miesiące
        </Button>
      </div>

      {brakDanych ? (
        <p className="text-gray-500 py-5">Brak sesji w ostatnich {LICZBA_OKRESOW} okresach.</p>
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={dane} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="etykieta" tick={{ fontSize: 11, fill: "#6b7280" }} interval="preserveStartEnd" />
            <YAxis yAxisId="godziny" tick={{ fontSize: 12, fill: "#2563eb" }} width={35} />
            <YAxis
              yAxisId="treningi"
              orientation="right"
              allowDecimals={false}
              tick={{ fontSize: 12, fill: "#ea580c" }}
              width={30}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const p = payload[0].payload as Punkt;
                return (
                  <div className="bg-white border border-gray-300 rounded-md px-3 py-2 shadow-sm">
                    <div className="text-sm text-gray-500">
                      {okres === "tydzien" ? `Tydzień od ${p.etykieta}` : p.etykieta}
                    </div>
                    <div className="text-sm">
                      Czas: <strong>{p.godziny} h</strong>
                    </div>
                    <div className="text-sm">
                      Treningi: <strong>{p.treningi}</strong>
                    </div>
                  </div>
                );
              }}
            />
            <Legend />
            <Bar yAxisId="godziny" dataKey="godziny" name="Czas (h, lewa oś)" fill="#2563eb" radius={[4, 4, 0, 0]} />
            <Line
              yAxisId="treningi"
              type="monotone"
              dataKey="treningi"
              name="Treningi (prawa oś)"
              stroke="#ea580c"
              strokeWidth={2}
              dot={{ r: 3, fill: "#ea580c" }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
