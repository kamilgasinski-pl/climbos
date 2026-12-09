"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { useRola } from "../engine/rolaEngine";
import HarmonogramTygodniowy from "../components/HarmonogramTygodniowy";
import GrupyTrenera from "../components/GrupyTrenera";

type Zakladka = "harmonogram" | "grupy";

export default function Trener() {
  const { rola, wczytana } = useRola();
  const [aktywnaZakladka, setAktywnaZakladka] = useState<Zakladka>("harmonogram");

  return (
    <main className="p-4 md:p-10 font-sans">
      <h1 className="text-3xl font-bold">Trener</h1>
      <p className="text-gray-500">Zarządzanie treningiem grupy</p>

      {!wczytana ? null : rola !== "trener" ? (
        <Card className="p-5 mt-5 max-w-md">
          <p className="text-sm text-gray-600 mb-4">
            Panel trenera jest dostępny po włączeniu roli Trener w Profilu. Twój własny trening zostaje bez zmian.
          </p>
          <Link href="/profil" className={buttonVariants({ size: "sm" })}>
            Przejdź do Profilu
          </Link>
        </Card>
      ) : (
        <>
          <div className="flex gap-2 mt-5 flex-wrap">
            <Button
              variant={aktywnaZakladka === "harmonogram" ? "default" : "outline"}
              onClick={() => setAktywnaZakladka("harmonogram")}
            >
              Harmonogram tygodniowy
            </Button>
            <Button
              variant={aktywnaZakladka === "grupy" ? "default" : "outline"}
              onClick={() => setAktywnaZakladka("grupy")}
            >
              Grupy
            </Button>
          </div>

          <div className="mt-5">
            {aktywnaZakladka === "harmonogram" ? (
              <HarmonogramTygodniowy tryb="trener" przejdzDoGrupAction={() => setAktywnaZakladka("grupy")} />
            ) : (
              <GrupyTrenera />
            )}
          </div>
        </>
      )}
    </main>
  );
}
