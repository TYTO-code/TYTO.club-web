import { Zap } from 'lucide-react';
import './XpIcon.css';

/*
 * Ícone de XP: o raio de sempre, e no Tema Medieval a runa Jera (ᛃ), do Futhark antigo, que fala de colheita
 * e do esforço que rende com o tempo, ou seja, experiência (XpIcon.css troca um pelo outro).
 */
export default function XpIcon({ className = 'w-3 h-3 text-cyan-400' }: { className?: string }) {
  return (
    <>
      <Zap className={`xp-icon-bolt ${className}`} aria-hidden="true" />
      <span className="xp-icon-rune" aria-hidden="true">ᛃ</span>
    </>
  );
}
