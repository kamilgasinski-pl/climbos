"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { PunktAktywnosciRazem } from "../engine/progressionEngine";

type Props = {
  dane: PunktAktywnosciRazem[];
};

const KOLOR_DROGI = "#2563eb";
const KOLOR_BOULDERING = "#9333ea";

function formatujDate(data: string): string {
  return new Date(data).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

export default function WykresAktywnosciRazem({ dane }: Props) {
  if (dane.length === 0) {
    return (
      <p className="text-gray-500 py-5">
        Brak danych — dodaj kilka sesji, żeby zobaczyć aktywność.
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={dane} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis dataKey="data" tickFormatter={formatujDate} tick={{ fontSize: 12, fill: "#6b7280" }} />
        <YAxis
          yAxisId="drogi"
          allowDecimals={false}
          tick={{ fontSize: 12, fill: KOLOR_DROGI }}
          width={30}
        />
        <YAxis
          yAxisId="bouldering"
          orientation="right"
          allowDecimals={false}
          tick={{ fontSize: 12, fill: KOLOR_BOULDERING }}
          width={40}
        />
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload || payload.length === 0) return null;
            const punkt = payload[0].payload as PunktAktywnosciRazem;
            return (
              <div className="bg-white border border-gray-300 rounded-md px-3 py-2 shadow-sm">
                <div className="text-sm text-gray-500 mb-1">{formatujDate(punkt.data)}</div>
                {punkt.drogi !== null && (
                  <div className="text-sm">
                    Wspinaczka: <strong>{punkt.drogi} dróg</strong>
                  </div>
                )}
                {punkt.bouldering !== null && (
                  <div className="text-sm">
                    Bouldering: <strong>{punkt.bouldering} pkt</strong>
                  </div>
                )}
              </div>
            );
          }}
        />
        <Legend />
        <Bar
          yAxisId="drogi"
          dataKey="drogi"
          name="Drogi (lewa oś)"
          fill={KOLOR_DROGI}
          radius={[4, 4, 0, 0]}
        />
        <Bar
          yAxisId="bouldering"
          dataKey="bouldering"
          name="Bouldering, czas × RPE (prawa oś)"
          fill={KOLOR_BOULDERING}
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
