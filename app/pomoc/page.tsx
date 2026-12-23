"use client";

import { Card } from "@/components/ui/card";
import { ChevronDown } from "lucide-react";

type Punkt = { nazwa: string; opis: string };
type Sekcja = { id: string; tytul: string; wstep?: string; punkty: Punkt[] };

const SZYBKI_START: string[] = [
  "Na Home określ swój poziom wspinaczkowy i ustaw Mega Cel (ołówek w karcie celu). Dzięki temu pasek postępu ma punkt startowy.",
  "W Planner → Harmonogram tygodniowy ułóż tydzień: przeciągnij po siatce, nazwij blok, wybierz kategorię. Kliknij „Zapisz szablon”, żeby kolejne tygodnie powstawały z Twojego planu.",
  "Codziennie odhaczaj aktywności na Home (Dzisiejsze aktywności) albo w Planner → Realizacja.",
  "Po wspinaniu dodaj sesję (Home → + Dodaj nową sesję), wejdź w jej szczegóły i wpisz drogi, RPE albo dane z zegarka.",
  "Postępy oglądaj w Statystykach (progresja, aktywność, skład ciała, historia sesji).",
];

const SEKCJE: Sekcja[] = [
  {
    id: "home",
    tytul: "Home",
    wstep: "Panel dnia: cel, najbliższe terminy, statystyki i to, co masz dziś do zrobienia.",
    punkty: [
      {
        nazwa: "Mega Cel",
        opis: "Twój główny cel: konkretna trudność w stylu OS albo RP, albo opis własnymi słowami (np. przejście wybranej drogi). Dla celu z trudnością pasek pokazuje drogę od Twojego poziomu wspinaczkowego do celu. Dopóki nie określisz poziomu, punktem startowym są Twoje pierwsze drogi w stylu celu (po trzech wpisanych drogach). Aktualny poziom to wyższa z wartości: poziom startowy albo najtrudniejsza ukończona droga w stylu celu. Edytujesz go ołówkiem (również w Planner → Cele).",
      },
      {
        nazwa: "Zbliżające się cele",
        opis: "Dla każdej kategorii (Fizyczne, Techniczne, Mentalne, Inne) widać najbliższy niewykonany cel z terminem. Termin po czasie jest czerwony. Cele długoterminowe nie mają kategorii, więc tu się nie pojawiają.",
      },
      {
        nazwa: "Statystyki przejść",
        opis: "Najtrudniejsza OS, RP i Wędka liczą się tylko z dróg ukończonych w całości i bez bloku. „Łącznie przejść Wędka” to wszystkie przejścia na wędkę, „z dołem” to OS + RP + Projekt, a „Łączna liczba przejść” to wszystkie próby.",
      },
      {
        nazwa: "Określ swój poziom wspinaczkowy",
        opis: "Pytanie na Home, dopóki nie wybierzesz poziomu na podstawie własnego doświadczenia. Poziom jest punktem startowym Mega Celu. Zmienisz go później w Ustawieniach.",
      },
      {
        nazwa: "Dzisiejsze aktywności",
        opis: "Bloki z planu bieżącego tygodnia przypadające na dziś (oprócz oznaczonych „Nie uwzględniaj w Realizacji”) oraz aktywności jednodniowe dodane w Planner → Cele. Odhaczenie bloku zapisuje się też w Realizacji. Jeśli blok ma zestaw ćwiczeń, obok jest przycisk prowadzący do zestawu. Gdy odhaczysz ostatnią z dzisiejszych aktywności, na ekranie spadnie konfetti. To samo dzieje się po wykonaniu celu w Planner → Cele (system z ustawieniem ograniczenia ruchu go nie pokaże).",
      },
      {
        nazwa: "Ostatnia sesja",
        opis: "Skrót do ostatnio dodanej sesji oraz przycisk „+ Dodaj nową sesję”.",
      },
    ],
  },
  {
    id: "sesje",
    tytul: "Sesje",
    wstep: "Tu zapisujesz treningi, które się odbyły. Szczegóły sesji otwierasz przyciskiem „Szczegóły”.",
    punkty: [
      {
        nazwa: "Dodawanie sesji",
        opis: "Podajesz datę, miejsce, czas (w minutach) i opcjonalnie notatkę. Sesję z datą w przyszłości możesz w ten sposób zaplanować z wyprzedzeniem.",
      },
      {
        nazwa: "Lista sesji",
        opis: "Każda sesja ma plakietkę typu (Wspinaczka, Bouldering lub 50:50), czas oraz, jeśli je wpisałeś, kalorie, średnie tętno i RPE. Strzałka rozwija listę dróg, kosz usuwa sesję razem z jej drogami i celami.",
      },
      {
        nazwa: "Edycja w szczegółach",
        opis: "Ołówkiem zmienisz miejsce, notatkę, czas trwania (format GG:MM, np. 01:24) i dane z zegarka (kalorie, średnie BPM).",
      },
      {
        nazwa: "Typ sesji",
        opis: "Wspinaczka sportowa pokazuje formularz dróg i podsumowanie, Bouldering pokazuje RPE, a 50:50 oba naraz (dla treningów mieszanych).",
      },
      {
        nazwa: "RPE",
        opis: "Subiektywna intensywność całej sesji w skali 1–10 (1–2 bardzo lekko, 5–6 umiarkowanie, 9 bardzo ciężko, 10 maksymalny wysiłek). Pod spodem liczy się session-RPE = czas × RPE, czyli obciążenie sesji. Pozwala porównywać treningi bez zegarka.",
      },
      {
        nazwa: "Cele sesji",
        opis: "Własne cele na tę sesję (np. „3x lot”) albo cel wybrany z listy zdefiniowanych w Planner → Cele (krótko-, średnio- i długoterminowy). Przy takim celu widać kategorię, filar i notatkę, więc łatwo przełożyć definicję na ćwiczenia. Odhaczenie oznacza tylko pracę nad celem w tej sesji – nie zamyka celu w Planerze.",
      },
      {
        nazwa: "Drogi",
        opis: "Dodajesz wiele naraz: nazwa, trudność wg skali Kurtyki i styl: OS, RP, Flash, Projekt/Próba albo Wędka. Pole „Ile razy” przy drodze zapisuje ją tyle razy naraz (np. 3), co przydaje się przy treningu wytrzymałości, gdy robisz tę samą drogę wiele razy; każde powtórzenie jest osobnym przejściem. Każdą drogę da się edytować i usunąć. Podsumowanie sesji pokazuje liczbę dróg, najtrudniejszą i rozkład stylów.",
      },
      {
        nazwa: "Stopień ukończenia i blok",
        opis: "Droga może być ukończona częściowo (1/4, 1/2, 3/4) albo oznaczona jako zrobiona z przerwami („blok”). Do progresji i „najtrudniejszej” liczą się tylko drogi ukończone w całości i bez bloku, a do liczników objętości i kompetencji wszystkie próby.",
      },
    ],
  },
  {
    id: "logbook",
    tytul: "Statystyki",
    wstep: "Wykresy i liczby Twojej wspinaczki. Listę sesji znajdziesz w zakładce Sesje.",
    punkty: [
      {
        nazwa: "Progresja w czasie",
        opis: "Wykres najtrudniejszej drogi w każdej sesji, z osobną linią dla OS (razem z Flash), RP, Projektu i Wędki (legenda pod wykresem). Liczą się drogi ukończone w całości (także z blokiem). Projekt przejęty tylko w części (1/4, 1/2, 3/4) ma osobną, przerywaną linię „Projekt – część drogi”.",
      },
      {
        nazwa: "Obciążenie treningowe sesji",
        opis: "Dla każdej sesji z ustawionym RPE: czas trwania (min) × RPE (1-10). Kolor słupka pokazuje typ sesji (wspinaczka, bouldering, 50:50). Sesje bez RPE są pomijane, a ich liczbę widać pod wykresem.",
      },
      {
        nazwa: "Wolumen treningowy",
        opis: "Łączny czas wspinania (słupki, godziny) i liczba treningów (linia) w ostatnich 12 tygodniach albo miesiącach. Przełącznik Tygodnie / Miesiące.",
      },
      {
        nazwa: "Piramida trudności",
        opis: "Ile przejść ukończonych w całości zrobiłeś w każdej trudności, od najtrudniejszych u góry. Kolory rozbijają je na OS (z Flash), RP, Projekt i Wędkę.",
      },
      {
        nazwa: "Porównanie sesji",
        opis: "Tabela ostatnich 8 sesji: czas, liczba dróg, najtrudniejsza droga, RPE, obciążenie (czas × RPE), kalorie i tętno. W każdej kolumnie najwyższa wartość ma zielone tło, na dole jest średnia.",
      },
      {
        nazwa: "Skład ciała",
        opis: "Każde ważenie to osobny wpis z Profilu. Wykres pokazuje zmiany wybranego parametru w czasie (przełącznik parametrów).",
      },
      {
        nazwa: "Aktywność",
        opis: "Przełącznik Wspinaczka sportowa / Bouldering / Razem. Pierwszy widok pokazuje liczbę dróg w sesji, drugi obciążenie sesji (czas × RPE). „Razem” łączy oba na jednym wykresie, z drogami na lewej osi i boulderingiem na prawej, dzięki czemu sesje 50:50 nie wyglądają na krótsze. Sesje 50:50 liczą się w obu widokach.",
      },
      {
        nazwa: "Statystyki",
        opis: "Te same sześć liczników co na Home.",
      },
      {
        nazwa: "Progresja na skali Kurtyki",
        opis: "Dla każdego poziomu trudności liczba przejść na wędkę i „z dołem” (OS + RP + Projekt).",
      },
    ],
  },
  {
    id: "planner-harmonogram",
    tytul: "Planner → Harmonogram tygodniowy",
    wstep: "Twój plan treningowy na tydzień, osobny dla każdego tygodnia.",
    punkty: [
      {
        nazwa: "Tygodnie",
        opis: "Każdy tydzień ma własny plan. Wybierasz go z listy (np. T43) albo strzałkami. Zmiana w jednym tygodniu nie rusza pozostałych, także tych minionych, więc historia Realizacji się nie przepisuje.",
      },
      {
        nazwa: "Nowy tydzień",
        opis: "Jeśli zapisałeś szablon, nowy tydzień powstaje z szablonu. Bez szablonu jest kopią poprzedniego tygodnia. Tygodnie utworzone wcześniej same się nie zmieniają.",
      },
      {
        nazwa: "Szablon",
        opis: "„Zapisz szablon” otwiera panel z dniami tygodnia. Zaznaczasz dni z oglądanego tygodnia, które mają trafić do szablonu albo nadpisać w nim swoją wersję, a pozostałe dni szablonu zostają bez zmian. Pomarańczowa kropka oznacza dzień różniący się od szablonu. „Zastosuj szablon” zastępuje plan bieżącego lub przyszłego tygodnia szablonem (o ile nie ma w nim odhaczonych aktywności).",
      },
      {
        nazwa: "Dodawanie bloków",
        opis: "Przeciągnij myszką po siatce, żeby zaznaczyć dzień i godziny. Otworzy się formularz: nazwa, kategoria (kolor), zestaw ćwiczeń, notatka oraz opcja „Nie uwzględniaj w Realizacji” (np. dla odpoczynku).",
      },
      {
        nazwa: "Edycja bloków",
        opis: "Blok przeniesiesz, chwytając środek, a rozciągniesz, chwytając górną lub dolną krawędź. Ołówek na bloku otwiera edycję, krzyżyk go usuwa. Ikonki na bloku oznaczają zestaw ćwiczeń i notatkę.",
      },
      {
        nazwa: "Kategorie",
        opis: "Na górze strony zarządzasz kategoriami i ich kolorami.",
      },
    ],
  },
  {
    id: "planner-realizacja",
    tytul: "Planner → Realizacja",
    wstep: "Sprawdzanie, co z planu faktycznie zrobiłeś.",
    punkty: [
      {
        nazwa: "Tabela",
        opis: "Wiersze to bloki z Twojego planu, kolumny to tygodnie (bieżący, nadchodzące z już utworzonym planem oraz wcześniejsze po kliknięciu „Pokaż historię”). Klikasz pole, żeby odhaczyć wykonanie.",
      },
      {
        nazwa: "Stany pól",
        opis: "Zielony ptaszek to wykonane. Czerwony krzyżyk pojawia się, gdy od dnia bloku minęło ponad 7 dni, a nie został odhaczony (nadal możesz go kliknąć). Kreska oznacza, że bloku nie było w planie tego tygodnia.",
      },
      {
        nazwa: "Postęp zestawów ćwiczeń",
        opis: "Pod tabelą wybierasz zestaw i widzisz wykres wyników każdego jego ćwiczenia w czasie, z przełącznikiem parametrów. Wpisy dodajesz w zakładce Zestawy.",
      },
    ],
  },
  {
    id: "planner-cele",
    tytul: "Planner → Cele",
    wstep: "Cele od głównego po dzienne.",
    punkty: [
      {
        nazwa: "Cel główny",
        opis: "Ten sam, który widzisz na Home: konkretna trudność albo opis własnymi słowami.",
      },
      {
        nazwa: "Cele długo-, średnio- i krótkoterminowe",
        opis: "Długoterminowe to lista (np. rok, sezon). Średnio- i krótkoterminowe układasz w czterech kolumnach: Fizyczne, Techniczne, Mentalne i Inne. Cele są ułożone alfabetycznie po nazwie (z numerami po kolei, np. „01”, „02”, „10”), a wykonane lądują na dole listy, więc numeruj nazwy, jeśli zależy Ci na kolejności. Każdy cel może mieć termin (po terminie robi się czerwony) oraz notatkę, np. opis i kryteria sukcesu. Notatka jest domyślnie zwinięta – kliknij „Pokaż notatkę”, żeby ją rozwinąć. Ołówek edytuje, krzyżyk usuwa.",
      },
      {
        nazwa: "Zrealizowane cele",
        opis: "Odhaczony cel trafia na listę zrealizowanych z datą zamknięcia i pucharem.",
      },
      {
        nazwa: "Aktywność jednodniowa",
        opis: "Coś poza harmonogramem (np. obejrzeć filmik albo poczytać artykuł). Wybierasz nazwę i dzień, a w tym dniu zobaczysz ją na Home w Dzisiejszych aktywnościach i odhaczysz.",
      },
    ],
  },
  {
    id: "planner-projekty",
    tytul: "Planner → Projekty",
    punkty: [
      {
        nazwa: "Projekty",
        opis: "Drogi, nad którymi aktualnie pracujesz: nazwa, trudność i liczba wpinek. Przy dodawaniu dróg do sesji możesz wybrać projekt z listy podpowiedzi, żeby nie wpisywać go od nowa. Zrobiony projekt możesz zamknąć, wtedy trafia na listę ukończonych.",
      },
    ],
  },
  {
    id: "planner-fizjoterapia",
    tytul: "Planner → Fizjoterapia",
    wstep: "Urazy, dziennik bólu i plan rehabilitacji.",
    punkty: [
      {
        nazwa: "Uraz",
        opis: "Dodajesz uraz z nazwą, datą i notatkami. Przyciskiem oznaczasz go jako wyleczony (wraca do aktywnych przez „Wznów leczenie”). Wyleczone urazy są zwinięte.",
      },
      {
        nazwa: "Dziennik bólu",
        opis: "Suwakiem ustawiasz ból 0-10, datę i notatkę. Ołówek przy wpisie pozwala zmienić poziom, datę i notatkę. Wykres pokazuje przebieg w czasie, a przy urazie widzisz ostatni zapisany poziom.",
      },
      {
        nazwa: "Plan rehabilitacji",
        opis: "Zestawy ćwiczeń przypięte do urazu, zbudowane tak samo jak w zakładce Zestawy (ćwiczenia, śledzone pola, linki, historia wpisów). Zestawy rehabilitacyjne nie mieszają się ze zwykłymi.",
      },
      {
        nazwa: "Fizjoterapia w Realizacji",
        opis: "Zadania fizjoterapii mają w tabeli delikatne zielone tło i ikonę serca. W Realizacji wystarczy je odhaczyć. Wyniki ćwiczeń i poziom bólu zapisujesz w zakładce Fizjoterapia.",
      },
      {
        nazwa: "Postęp rehabilitacji",
        opis: "Na dole zakładki Fizjoterapia wybierasz zestaw rehabilitacyjny i widzisz wykresy wyników jego ćwiczeń w czasie, tak jak w Postępie zestawów ćwiczeń. Zwykły wykres w Realizacji pokazuje już tylko zestawy treningowe.",
      },
      {
        nazwa: "Fizjoterapia w Harmonogramie",
        opis: "Przy dodawaniu bloku wybierasz zestaw w zielonej sekcji „Fizjoterapia”. Taki blok jest w siatce zielony (z jasnym zielonym tłem) i z ikoną serca, tak samo na Home. Możesz go od razu powtórzyć na wybrane dni tygodnia i na 2, 4 lub 8 kolejnych tygodni.",
      },
    ],
  },
  {
    id: "planner-zestawy",
    tytul: "Planner → Zestawy",
    wstep: "Własna biblioteka zestawów ćwiczeń ze śledzeniem postępu.",
    punkty: [
      {
        nazwa: "Zestaw",
        opis: "Ma nazwę, opis i linki (YouTube, artykuły). Zestaw możesz edytować ołówkiem albo usunąć koszem (razem z ćwiczeniami i historią).",
      },
      {
        nazwa: "Ćwiczenie i „co śledzić”",
        opis: "Do zestawu dodajesz ćwiczenia i dla każdego zaznaczasz pola do śledzenia: serie, powtórzenia, czas (s), dodatkowy ciężar (kg), krawędź (mm), notatka. Ćwiczenie może mieć własne linki oraz opis / notatkę (jak wykonywać, na co uważać), widoczną pod nazwą ćwiczenia.",
      },
      {
        nazwa: "Wpisy wykonania",
        opis: "„+ Zapisz wykonanie” otwiera formularz z wartościami z ostatniego razu, które tylko korygujesz. „Historia wpisów” pokazuje kolejne wykonania: kliknij wpis, żeby go zaznaczyć, a potem kosz, żeby usunąć.",
      },
      {
        nazwa: "Zestaw w planie",
        opis: "W Harmonogramie możesz przypisać zestaw do bloku. Na Home taki blok ma przycisk prowadzący do zestawu, a postęp ćwiczeń zobaczysz na wykresach w Planner → Realizacja.",
      },
    ],
  },
  {
    id: "profil",
    tytul: "Profil",
    punkty: [
      {
        nazwa: "Rola",
        opis: "Wspinacz jest zawsze włączony: to Twój własny trening w całej aplikacji. Dodatkowo możesz zaznaczyć rolę Trener, która dodaje do menu pozycję „Trener” z panelem budowania grupy i śledzenia jej postępów (w budowie). Role się łączą, a włączanie i wyłączanie roli trenera niczego nie usuwa z Twoich danych treningowych.",
      },
      {
        nazwa: "Kod użytkownika",
        opis: "Każde konto ma własny, unikalny kod (np. K7M2-9QXA), który się nie zmienia. Skopiuj go przyciskiem i podaj trenerowi albo organizatorowi wyjazdu, gdy dołączanie do grup i wspólnych wyjazdów trafi do aplikacji.",
      },
      {
        nazwa: "Logowanie hasłem",
        opis: "Możesz ustawić hasło do konta, żeby logować się nim zamiast linkiem z maila.",
      },
      {
        nazwa: "Dane profilu",
        opis: "Wiek i wzrost wpisujesz raz, edytujesz ołówkiem.",
      },
      {
        nazwa: "Pomiary z wagi",
        opis: "Każde ważenie to osobny wpis z datą: waga, BMI, tkanka tłuszczowa, masa mięśniowa, procent mięśni, woda, białko, minerały kości, masa mięśni szkieletowych, tłuszcz trzewny, BMR, waga bez tkanki tłuszczowej oraz impedancja 50 i 250 kHz. Wypełniasz tylko to, co pokazuje Twoja waga. Na liście widać od razu ostatni pomiar, a starsze są w zwiniętej „Historii pomiarów” (każdy z nich ma zwinięte szczegóły). Wpisy da się edytować i usuwać, a zmiany w czasie zobaczysz w Statystykach.",
      },
    ],
  },
   {
    id: "trener",
    tytul: "Trener",
    wstep: "Dostępne po włączeniu roli Trener w Profilu. Twój własny trening zostaje osobno.",
    punkty: [
      {
        nazwa: "Grupy",
        opis: "Dodajesz grupy lub sekcje z nazwą, opisem i kolorem. Ołówek edytuje grupę, kosz usuwa ją razem z jej blokami w harmonogramie trenera. Pod każdą grupą jest rozwinięta lista członków (można ją zwinąć): dodajesz osobę, wpisując jej kod ClimbOS (z Profilu tej osoby, np. K7M2-9QXA), i możesz dopisać własny podpis, np. imię. Kod działa z myślnikiem i bez, wielkość liter nie ma znaczenia. Osobę, która nie używa ClimbOS, dodasz przełącznikiem „Bez konta”: wpisujesz samo imię i nazwisko (taka osoba ma etykietę „bez konta”). Na razie widzisz tylko kod i podpis, a dostęp do danych treningowych członków dopiero powstanie.",
      },
      {
        nazwa: "Harmonogram tygodniowy",
        opis: "Działa jak w Planerze (przeciąganie po siatce, osobny plan na każdy tydzień, szablon), ale każdy blok jest przypisany do grupy i ma jej kolor. Nad siatką możesz pokazać jedną grupę albo wszystkie. Siatka ma krok pół godziny (np. 18:30–20:00), a bloki nie mają zestawów ćwiczeń. To osobny plan, więc nie miesza się z Twoim planem treningowym.",
      },
    ],
  },
  {
    id: "ustawienia",
    tytul: "Ustawienia",
    wstep: "Preferencje działania aplikacji (menu → Ustawienia).",
    punkty: [
      {
        nazwa: "Poziom wspinaczkowy",
        opis: "Twój poziom na podstawie własnego doświadczenia. To punkt startowy Mega Celu na Home. Możesz go zmienić albo wyczyścić (wtedy start paska wyliczy się z Twoich pierwszych dróg).",
      },
      {
        nazwa: "Planner",
        opis: "Wybierasz zakładkę, którą Planner otwiera domyślnie. Linki z innych stron nadal otwierają wskazaną zakładkę.",
      },
      {
        nazwa: "Realizacja",
        opis: "Liczba dni od dnia bloku, po których niewykonana aktywność dostaje czerwony krzyżyk (domyślnie 7, zakres 1–60).",
      },
    ],
  },
  {
    id: "wskazowki",
    tytul: "Wskazówki",
    punkty: [
      {
        nazwa: "Ikony",
        opis: "Ołówek edytuje, kosz albo krzyżyk usuwa, a „+” dodaje. Strzałka obok pozycji rozwija szczegóły.",
      },
      {
        nazwa: "Dane",
        opis: "Wszystko zapisuje się w chmurze, więc po zalogowaniu masz te same dane na każdym urządzeniu.",
      },
      {
        nazwa: "Instalacja",
        opis: "ClimbOS możesz zainstalować jak zwykłą aplikację (menu przeglądarki → Zainstaluj aplikację albo Dodaj do ekranu głównego). Działa online, bez trybu offline.",
      },
      {
        nazwa: "Bezpośrednie linki",
        opis: "Adres /planner?tab=cele otwiera od razu wybraną zakładkę Plannera (harmonogram, realizacja, cele, projekty, zestawy).",
      },
  
    ],
  },
];

export default function Pomoc() {
  return (
    <main className="p-4 md:p-10 font-sans">
      <h1 className="text-3xl font-bold">Pomoc</h1>
      <p className="text-gray-500">Jak działa ClimbOS</p>

      <Card className="p-5 mt-5">
        <div className="font-bold text-lg">Szybki start</div>
        <ol className="mt-3 flex flex-col gap-2 list-decimal pl-5 text-sm text-gray-700">
          {SZYBKI_START.map((krok) => (
            <li key={krok}>{krok}</li>
          ))}
        </ol>
      </Card>

      <div className="flex flex-col gap-3 mt-5">
        {SEKCJE.map((sekcja) => (
          <Card key={sekcja.id} className="p-0 gap-0">
            <details className="group">
              <summary className="flex items-center justify-between cursor-pointer list-none p-4 font-bold [&::-webkit-details-marker]:hidden">
                {sekcja.tytul}
                <ChevronDown
                  size={18}
                  className="text-gray-400 transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="px-4 pb-4 flex flex-col gap-3">
                {sekcja.wstep && <p className="text-sm text-gray-500">{sekcja.wstep}</p>}
                {sekcja.punkty.map((punkt) => (
                  <div key={punkt.nazwa}>
                    <div className="text-sm font-medium">{punkt.nazwa}</div>
                    <p className="text-sm text-gray-600 mt-0.5">{punkt.opis}</p>
                  </div>
                ))}
              </div>
            </details>
          </Card>
        ))}
      </div>
    </main>
  );
}