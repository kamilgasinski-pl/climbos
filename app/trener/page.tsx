"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Users } from "lucide-react";
import { useRola } from "../engine/rolaEngine";

export default function Trener() {
  const { rola, wczytana } = useRola();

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
        <Card className="p-5 mt-5 max-w-2xl">
          <div className="flex items-center gap-2 font-bold mb-2">
            <Users size={18} />
            Panel trenera w budowie
          </div>
          <p className="text-sm text-gray-600">
            Tutaj pojawi się zarządzanie treningiem grupy: sekcje i grupy, do których zawodnicy dołączają swoim kodem
            użytkownika, oraz plany i postępy grupy. Na razie rola jest zapisana na Twoim koncie.
          </p>
        </Card>
      )}
    </main>
  );
}
