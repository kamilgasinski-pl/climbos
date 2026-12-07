"use client";

import { useState, useEffect } from "react";
import { supabase } from "../supabaseclient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy, Check, Loader2 } from "lucide-react";

/** 8 znaków zapisanych w bazie bez myślnika, pokazujemy jako XXXX-XXXX. */
function formatujKod(kod: string): string {
  return `${kod.slice(0, 4)}-${kod.slice(4)}`;
}

export default function KodUzytkownika() {
  const [kod, setKod] = useState<string | null>(null);
  const [ladowanie, setLadowanie] = useState(true);
  const [blad, setBlad] = useState("");
  const [skopiowano, setSkopiowano] = useState(false);

  useEffect(() => {
    async function pobierz() {
      const { data, error } = await supabase.rpc("pobierz_moj_kod");
      if (error || typeof data !== "string") {
        console.error("Błąd pobierania kodu użytkownika:", error);
        setBlad("Nie udało się pobrać kodu. Spróbuj odświeżyć stronę.");
      } else {
        setKod(data);
      }
      setLadowanie(false);
    }
    pobierz();
  }, []);

  async function kopiuj() {
    if (!kod) return;
    try {
      await navigator.clipboard.writeText(formatujKod(kod));
      setSkopiowano(true);
      setTimeout(() => setSkopiowano(false), 2000);
    } catch {
      setBlad("Nie udało się skopiować. Zaznacz kod i skopiuj ręcznie.");
    }
  }

  return (
    <Card className="p-5 mt-5 max-w-md">
      <div className="font-bold mb-1">Twój kod użytkownika</div>
      <p className="text-gray-500 text-sm mb-4">
        Unikalny kod Twojego konta. W przyszłości podasz go trenerowi albo organizatorowi wyjazdu, żeby dołączyć do
        grupy, sekcji lub wspólnego wyjazdu. Kod się nie zmienia.
      </p>

      {ladowanie ? (
        <Loader2 className="animate-spin text-gray-400" size={18} />
      ) : kod ? (
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-mono text-2xl font-bold tracking-widest select-all">{formatujKod(kod)}</span>
          <Button size="sm" variant="outline" onClick={kopiuj}>
            {skopiowano ? <Check size={14} /> : <Copy size={14} />}
            {skopiowano ? "Skopiowano" : "Kopiuj"}
          </Button>
        </div>
      ) : null}

      {blad && <p className="text-red-600 text-sm mt-2">{blad}</p>}
    </Card>
  );
}
