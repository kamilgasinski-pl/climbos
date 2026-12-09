"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Check } from "lucide-react";
import { useRola, zapiszRole } from "../engine/rolaEngine";

export default function WyborRoli() {
  const { rola } = useRola();
  const [blad, setBlad] = useState("");
  const [zapisywanie, setZapisywanie] = useState(false);
  const jestTrenerem = rola === "trener";

  async function przelaczTrenera() {
    if (zapisywanie) return;
    setBlad("");
    setZapisywanie(true);
    const wynik = await zapiszRole(jestTrenerem ? "wspinacz" : "trener");
    setZapisywanie(false);
    if (wynik) setBlad(wynik);
  }

  return (
    <Card className="p-5 mt-5 max-w-md">
      <div className="font-bold mb-1">Role</div>
      <p className="text-gray-500 text-sm mb-4">
        Role się łączą: trener nadal ma własny trening. Włączenie i wyłączenie roli trenera niczego nie usuwa z Twoich
        danych treningowych.
      </p>
      <div className="flex flex-col gap-2">
        <div className="rounded-md border border-gray-200 bg-gray-50 p-3 flex items-start gap-3">
          <span className="mt-0.5 w-4 h-4 shrink-0 rounded border bg-gray-400 border-gray-400 text-white flex items-center justify-center">
            <Check size={10} />
          </span>
          <span>
            <span className="block text-sm font-medium">Wspinacz</span>
            <span className="block text-xs text-gray-500">
              Zawsze włączona: Twój własny trening (Home, Planner, Statystyki, Sesje).
            </span>
          </span>
        </div>
        <button
          type="button"
          onClick={przelaczTrenera}
          disabled={zapisywanie}
          aria-pressed={jestTrenerem}
          className={`text-left rounded-md border p-3 flex items-start gap-3 transition-colors ${
            jestTrenerem ? "border-gray-900 bg-gray-50" : "border-gray-200 hover:border-gray-400"
          }`}
        >
          <span
            className={`mt-0.5 w-4 h-4 shrink-0 rounded border flex items-center justify-center ${
              jestTrenerem ? "bg-gray-900 border-gray-900 text-white" : "border-gray-400"
            }`}
          >
            {jestTrenerem && <Check size={10} />}
          </span>
          <span>
            <span className="block text-sm font-medium">Trener</span>
            <span className="block text-xs text-gray-500">
              Dodaje panel trenera do budowania grupy i śledzenia jej postępów.
            </span>
          </span>
        </button>
      </div>
      {blad && <p className="text-red-600 text-sm mt-2">{blad}</p>}
    </Card>
  );
}
