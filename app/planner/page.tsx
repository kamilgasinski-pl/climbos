"use client";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import HarmonogramTygodniowy from "../components/HarmonogramTygodniowy";
import SledzenieRealizacji from "../components/SledzenieRealizacji";
import PiramidaCelow from "../components/PiramidaCelow";
import { useSearchParams } from "next/navigation";
import Projekty from "../components/Projekty";
import ZestawyCwiczen from "../components/ZestawyCwiczen";
import Fizjoterapia from "../components/Fizjoterapia";
import { HeartPulse } from "lucide-react";
import PostepZestawow from "../components/PostepZestawow";
import { pobierzUstawienia } from "../engine/ustawieniaEngine";


type Zakladka = "harmonogram" | "realizacja" | "cele" | "projekty" | "zestawy" | "fizjoterapia";

function poprawnaZakladka(wartosc: string | null): Zakladka {
  if (
    wartosc === "harmonogram" ||
    wartosc === "realizacja" ||
    wartosc === "cele" ||
    wartosc === "projekty" ||
    wartosc === "zestawy" ||
    wartosc === "fizjoterapia"
  ) {
    return wartosc;
  }
  return "harmonogram";
}

export default function Planner() {
  const searchParams = useSearchParams();
  const [aktywnaZakladka, setAktywnaZakladka] = useState<Zakladka>(
    poprawnaZakladka(searchParams.get("tab"))
  );

  useEffect(() => {
    pobierzUstawienia().then((u) => {
      // Domyślna zakładka działa tylko, gdy link nie wskazuje własnej (?tab=...).
      if (!searchParams.get("tab")) setAktywnaZakladka(u.domyslna_zakladka_plannera);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="p-4 md:p-10 font-sans">
      <h1 className="text-3xl font-bold">Planner</h1>
      <p className="text-gray-500">Plan treningowy, realizacja, cele, projekty, zestawy i fizjoterapia</p>

      <div className="flex gap-2 mt-5 flex-wrap">
        <Button
          variant={aktywnaZakladka === "harmonogram" ? "default" : "outline"}
          onClick={() => setAktywnaZakladka("harmonogram")}
        >
          Harmonogram tygodniowy
        </Button>
        <Button
          variant={aktywnaZakladka === "realizacja" ? "default" : "outline"}
          onClick={() => setAktywnaZakladka("realizacja")}
        >
          Realizacja
        </Button>
        <Button
          variant={aktywnaZakladka === "cele" ? "default" : "outline"}
          onClick={() => setAktywnaZakladka("cele")}
        >
          Cele
        </Button>
        <Button
          variant={aktywnaZakladka === "projekty" ? "default" : "outline"}
          onClick={() => setAktywnaZakladka("projekty")}
        >
          Projekty
        </Button>
        <Button
          variant={aktywnaZakladka === "zestawy" ? "default" : "outline"}
          onClick={() => setAktywnaZakladka("zestawy")}
        >
          Zestawy
        </Button>
        <Button
          variant={aktywnaZakladka === "fizjoterapia" ? "default" : "outline"}
          className={aktywnaZakladka === "fizjoterapia" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "border-emerald-600 text-emerald-700 hover:bg-emerald-50"}
          onClick={() => setAktywnaZakladka("fizjoterapia")}
        >
          <HeartPulse size={15} className="mr-1.5" />
          Fizjoterapia
        </Button>
      </div>

      {aktywnaZakladka === "harmonogram" ? (
        <div className="mt-5">
          <HarmonogramTygodniowy />
        </div>
            ) : aktywnaZakladka === "realizacja" ? (
        <div className="mt-5 flex flex-col gap-5">
          <SledzenieRealizacji />
          <PostepZestawow />
        </div>
      ) : aktywnaZakladka === "cele" ? (
        <div className="mt-5">
          <PiramidaCelow />
        </div>
      ) : aktywnaZakladka === "projekty" ? (
        <div className="mt-5">
          <Projekty />
        </div>
      ) : aktywnaZakladka === "fizjoterapia" ? (
        <Fizjoterapia />
      ) : (
        <ZestawyCwiczen />
      )}
    </main>
  );
}