"use client";

import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

type SesjaDoObciazenia = {
  id: number;
  data_treningu: string;
  czas_trwania_min: number;
  rpe: number | null;
  typ_sesji: string | null;
};

type Punkt = {
  id: number;
  data: string;
  obciazenie: number;
  czas: number;
  rpe: number;
  typ: "sportowa" | "bouldering" | "mix";
};

const KOLORY: Record<Punkt["typ"], string> = {
  sportowa: "#2563eb",
  bouldering: "#9333ea",
  mix: "#0d9488",
};

const NAZWY: Record<Punkt["typ"], string> = {
  sportowa: "Wspinaczka",
  bouldering: "Bouldering",
  mix: "50:50",
};

function formatujDate(data: string): string {
  return new Date(data).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

/**
 * Obciążenie sesji metodą session-RPE: czas trwania (min) × RPE (1-10).
 * Sesje bez RPE nie mają obciążenia i są pomijane (ich liczbę pokazujemy pod wykresem).
 */
export function policzObciazenieSesji(sesje: SesjaDoObciazenia[]): { punkty: Punkt[]; bezRpe: number } {
  const punkty: Punkt[] = [];
  let bezRpe = 0;

  for (const s of sesje) {
    if (s.rpe == null) {
      bezRpe++;
      continue;
    }
    punkty.push({
      id: s.id,
      data: s.data_treningu,
      obciazenie: s.czas_trwania_min * s.rpe,
      czas: s.czas_trwania_min,
      rpe: s.rpe,
      typ: s.typ_sesji === "bouldering" || s.typ_sesji === "mix" ? s.typ_sesji : "sportowa",
    });
  }

  punkty.sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id);
  return { punkty, bezRpe };
}

export default function WykresObciazenia({ sesje }: { sesje: SesjaDoObciazenia[] }) {
  const { punkty, bezRpe } = policzObciazenieSesji(sesje);

  if (punkty.length === 0) {
    return (
      <p className="text-gray-500 py-5">
        Brak danych: obciążenie liczymy z czasu trwania i RPE sesji. Uzupełnij RPE w szczegółach sesji.
      </p>
    );
  }

  const uzyteTypy = (Object.keys(KOLORY) as Punkt["typ"][]).filter((t) => punkty.some((p) => p.typ === t));

  return (
    <div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart
          data={punkty}
          margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="data" tickFormatter={formatujDate} tick={{ fontSize: 12, fill: "#6b7280" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#6b7280" }} width={40} />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const p = payload[0].payload as Punkt;
              return (
                <div className="bg-white border border-gray-300 rounded-md px-3 py-2 shadow-sm">
                  <div className="text-sm text-gray-500">
                    {formatujDate(p.data)} · {NAZWY[p.typ]}
                  </div>
                  <div className="font-bold">{p.obciazenie} pkt</div>
                  <div className="text-xs text-gray-500">
                    {p.czas} min × RPE {p.rpe}
                  </div>
                </div>
              );
            }}
          />
          <Bar dataKey="obciazenie" radius={[4, 4, 0, 0]}>
            {punkty.map((p) => (
              <Cell key={p.id} fill={KOLORY[p.typ]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="flex gap-4 justify-center mt-2 text-sm text-gray-600">
        {uzyteTypy.map((t) => (
          <span key={t} className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: KOLORY[t] }} />
            {NAZWY[t]}
          </span>
        ))}
      </div>
      {bezRpe > 0 && (
        <p className="text-gray-500 text-xs mt-2">
          Pominięto {bezRpe} {bezRpe === 1 ? "sesję" : "sesji"} bez RPE.
        </p>
      )}
    </div>
  );
}
