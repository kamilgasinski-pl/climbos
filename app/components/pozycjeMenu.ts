import {
  Home,
  CalendarDays,
  BarChart3,
  Calendar,
  User,
  Settings,
  LifeBuoy,
  Users,
} from "lucide-react";

export type PozycjaMenu = {
  href: string;
  label: string;
  ikona: typeof Home;
};

/** Wszystkie pozycje menu (menu boczne na komputerze). */
export const linki: PozycjaMenu[] = [
  { href: "/", label: "Home", ikona: Home },
  { href: "/planner", label: "Planner", ikona: CalendarDays },
  { href: "/logbook", label: "Statystyki", ikona: BarChart3 },
  { href: "/sesje", label: "Sesje", ikona: Calendar },
  { href: "/trener", label: "Trener", ikona: Users },
  { href: "/profil", label: "Profil", ikona: User },
  { href: "/ustawienia", label: "Ustawienia", ikona: Settings },
  { href: "/pomoc", label: "Pomoc", ikona: LifeBuoy },
];

/** Menu zależne od roli: "Trener" widzą tylko trenerzy. */
export function linkiDlaRoli(rola: "wspinacz" | "trener"): PozycjaMenu[] {
  return rola === "trener" ? linki : linki.filter((l) => l.href !== "/trener");
}

/** Pozycje w dolnym pasku na telefonie. Reszta jest pod "Więcej". */
export const LINKI_DOLNY_PASEK = ["/", "/planner", "/logbook", "/sesje"];

export function czyAktywna(sciezka: string, href: string): boolean {
  if (href === "/") return sciezka === "/";
  return sciezka === href || sciezka.startsWith(`${href}/`);
}
