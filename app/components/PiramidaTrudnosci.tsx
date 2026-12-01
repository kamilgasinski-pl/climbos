"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { SKALA_KURTYKI, czyUkonczonaWCalosci, poziomTrudnosci } from "../engine/gradeEngine";

type Przejscie = {
  trudnosc: string;
  styl: string;
  stopien_ukonczenia: string;
};

type Sesja = { przejscia: Przejscie[] };

type Wiersz = {
  trudnosc: string;
  poziom: number;
  OS: number;
  RP: number;
  Projekt: number;
  Wędka: number;
  razem: number;
};

const SERIE = [
  { klucz: "OS", kolor: "#16a34a", etykieta: "OS (z Flash)" },
  { klucz: "RP", kolor: "#2563eb", etykieta: "RP" },
  { klucz: "Projekt", kolor: "#ea580c", etykieta: "Projekt" },
  { klucz: "Wędka", kolor: "#9333ea", etykieta: "Wędka" },
] as const;

/** Liczba przejść ukończonych w całości w każdej trudności, rozbita na style. Najtrudniejsze u góry. */
function policzPiramide(sesje: Sesja[]): Wiersz[] {
  const mapa = new Map<string, Wiersz>();

  for (const s of sesje) {
    for (const p of s.przejscia) {
      if (!czyUkonczonaWCalosci(p.stopien_ukonczenia)) continue;
      const styl = p.styl === "Flash" ? "OS" : p.styl;
      if (styl !== "OS" && styl !== "RP" && styl !== "Projekt" && styl !== "Wędka") continue;

      const wiersz =
        mapa.get(p.trudnosc) ??
        {
          trudnosc: p.trudnosc,
          poziom: poziomTrudnosci(p.trudnosc, "kurtyki"),
          OS: 0,
          RP: 0,
          Projekt: 0,
          Wędka: 0,
          razem: 0,
        };
      wiersz[styl] += 1;
      wiersz.razem += 1;
      mapa.set(p.trudnosc, wiersz);
    }
  }

  return [...mapa.values()].sort((a, b) => b.poziom - a.poziom);
}

export default function PiramidaTrudnosci({ sesje }: { sesje: Sesja[] }) {
  const dane = policzPiramide(sesje).filter((w) => SKALA_KURTYKI[w.poziom] !== undefined);

  if (dane.length === 0) {
    return <p className="text-gray-500 py-5">Brak danych: dodaj przejścia ukończone w całości.</p>;
  }

  return (
    <div>
      <ResponsiveContainer width="100%" height={Math.max(160, dane.length * 28 + 40)}>
        <BarChart data={dane} layout="vertical" margin={{ top: 5, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#6b7280" }} />
          <YAxis
            type="category"
            dataKey="trudnosc"
            interval={0}
            tick={{ fontSize: 12, fill: "#6b7280" }}
            width={45}
          />
          <Tooltip
            cursor={{ fill: "#f3f4f6" }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const w = payload[0].payload as Wiersz;
              return (
                <div className="bg-white border border-gray-300 rounded-md px-3 py-2 shadow-sm">
                  <div className="font-bold">
                    {w.trudnosc} · {w.razem} {w.razem === 1 ? "przejście" : "przejść"}
                  </div>
                  {SERIE.filter((s) => w[s.klucz] > 0).map((s) => (
                    <div key={s.klucz} className="text-sm flex items-center gap-1.5">
                      <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: s.kolor }} />
                      {s.etykieta}: <strong>{w[s.klucz]}</strong>
                    </div>
                  ))}
                </div>
              );
            }}
          />
          {SERIE.map((s) => (
            <Bar key={s.klucz} dataKey={s.klucz} stackId="trudnosc" fill={s.kolor} />
          ))}
        </BarChart>
      </ResponsiveContainer>
      <div className="flex gap-4 justify-center flex-wrap mt-2 text-sm text-gray-600">
        {SERIE.map((s) => (
          <span key={s.klucz} className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: s.kolor }} />
            {s.etykieta}
          </span>
        ))}
      </div>
    </div>
  );
}
