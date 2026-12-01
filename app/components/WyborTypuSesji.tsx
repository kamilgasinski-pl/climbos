"use client";

export type TypSesji = "sportowa" | "bouldering" | "mix";

type Opcja<T extends string> = { typ: T; etykieta: string };

type Props<T extends string> = {
  wartosc: T;
  zmienTypAction: (typ: T) => void;
  mieszana?: boolean;
  /** Dodatkowe przyciski na końcu (np. widok "Razem" na wykresie aktywności). */
  dodatkowe?: Opcja<T>[];
};

const OPCJE: Opcja<TypSesji>[] = [
  { typ: "sportowa", etykieta: "Wspinaczka sportowa" },
  { typ: "bouldering", etykieta: "Bouldering" },
  { typ: "mix", etykieta: "50:50" },
];

export default function WyborTypuSesji<T extends string = TypSesji>({
  wartosc,
  zmienTypAction,
  mieszana = false,
  dodatkowe = [],
}: Props<T>) {
  const podstawowe = (mieszana ? OPCJE : OPCJE.filter((o) => o.typ !== "mix")) as unknown as Opcja<T>[];
  const opcje = [...podstawowe, ...dodatkowe];

  return (
    <div className="inline-flex flex-wrap rounded-full bg-gray-100 p-1 gap-1">
      {opcje.map((opcja) => (
        <button
          key={opcja.typ}
          type="button"
          onClick={() => zmienTypAction(opcja.typ)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
            wartosc === opcja.typ
              ? "bg-white shadow-sm text-gray-900"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          {opcja.etykieta}
        </button>
      ))}
    </div>
  );
}
