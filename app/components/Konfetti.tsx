"use client";

import { useEffect, useRef } from "react";

const KOLORY = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6"];
const LICZBA_CZASTEK = 160;
const CZAS_MAX_MS = 4500;

type Czastka = {
  x: number;
  y: number;
  szerokosc: number;
  wysokosc: number;
  kolor: string;
  predkoscY: number;
  dryf: number;
  faza: number;
  obrot: number;
  predkoscObrotu: number;
};

/**
 * Spadające konfetti jako nagroda za wykonane zadania. Animację uruchamia
 * każda zmiana `wyzwalacz` na wartość większą od zera (zwiększ licznik, żeby odpalić ją ponownie).
 * Przy ustawieniu systemowym „ogranicz ruch" nic się nie wyświetla.
 */
export default function Konfetti({ wyzwalacz }: { wyzwalacz: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const klatkaRef = useRef<number | null>(null);

  useEffect(() => {
    if (wyzwalacz <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const szer = window.innerWidth;
    const wys = window.innerHeight;
    canvas.width = szer * dpr;
    canvas.height = wys * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const czastki: Czastka[] = Array.from({ length: LICZBA_CZASTEK }, () => ({
      x: Math.random() * szer,
      y: -20 - Math.random() * wys * 0.6,
      szerokosc: 6 + Math.random() * 6,
      wysokosc: 8 + Math.random() * 8,
      kolor: KOLORY[Math.floor(Math.random() * KOLORY.length)],
      predkoscY: 2.2 + Math.random() * 2.6,
      dryf: 0.6 + Math.random() * 1.2,
      faza: Math.random() * Math.PI * 2,
      obrot: Math.random() * Math.PI * 2,
      predkoscObrotu: (Math.random() - 0.5) * 0.25,
    }));

    const start = performance.now();

    function klatka(teraz: number) {
      const uplynelo = teraz - start;
      ctx!.clearRect(0, 0, szer, wys);

      let widoczne = 0;
      for (const c of czastki) {
        c.y += c.predkoscY;
        c.x += Math.sin(c.faza + uplynelo / 400) * c.dryf;
        c.obrot += c.predkoscObrotu;
        if (c.y > wys + 20) continue;
        widoczne++;

        ctx!.save();
        ctx!.translate(c.x, c.y);
        ctx!.rotate(c.obrot);
        ctx!.fillStyle = c.kolor;
        ctx!.fillRect(-c.szerokosc / 2, -c.wysokosc / 2, c.szerokosc, c.wysokosc);
        ctx!.restore();
      }

      if (widoczne > 0 && uplynelo < CZAS_MAX_MS) {
        klatkaRef.current = requestAnimationFrame(klatka);
      } else {
        ctx!.clearRect(0, 0, szer, wys);
        klatkaRef.current = null;
      }
    }

    if (klatkaRef.current !== null) cancelAnimationFrame(klatkaRef.current);
    klatkaRef.current = requestAnimationFrame(klatka);

    return () => {
      if (klatkaRef.current !== null) cancelAnimationFrame(klatkaRef.current);
      klatkaRef.current = null;
      ctx.clearRect(0, 0, szer, wys);
    };
  }, [wyzwalacz]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] h-full w-full"
    />
  );
}
