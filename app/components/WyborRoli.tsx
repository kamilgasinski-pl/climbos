"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Check } from "lucide-react";
import { ROLE, Rola, useRola, zapiszRole } from "../engine/rolaEngine";

export default function WyborRoli() {
  const { rola } = useRola();
  const [blad, setBlad] = useState("");
  const [zapisywanie, setZapisywanie] = useState(false);

  async function wybierz(nowa: Rola) {
    if (nowa === rola || zapisywanie) return;
    setBlad("");
    setZapisywanie(true);
    const wynik = await zapiszRole(nowa);
    setZapisywanie(false);
    if (wynik) setBlad(wynik);
  }

  return (
    <Card className="p-5 mt-5 max-w-md">
      <div className="font-bold mb-1">Rola</div>
      <p className="text-gray-500 text-sm mb-4">Wybierz, jak korzystasz z aplikacji. Możesz ją zmienić w każdej chwili.</p>
      <div className="flex flex-col gap-2">
        {ROLE.map((r) => {
          const wybrana = r.klucz === rola;
          return (
            <button
              key={r.klucz}
              type="button"
              onClick={() => wybierz(r.klucz)}
              disabled={zapisywanie}
              aria-pressed={wybrana}
              className={`text-left rounded-md border p-3 flex items-start gap-3 transition-colors ${
                wybrana ? "border-gray-900 bg-gray-50" : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <span
                className={`mt-0.5 w-4 h-4 shrink-0 rounded-full border flex items-center justify-center ${
                  wybrana ? "bg-gray-900 border-gray-900 text-white" : "border-gray-400"
                }`}
              >
                {wybrana && <Check size={10} />}
              </span>
              <span>
                <span className="block text-sm font-medium">{r.etykieta}</span>
                <span className="block text-xs text-gray-500">{r.opis}</span>
              </span>
            </button>
          );
        })}
      </div>
      {blad && <p className="text-red-600 text-sm mt-2">{blad}</p>}
    </Card>
  );
}
