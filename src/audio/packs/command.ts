import { echo, sweepNoise, tone } from '../synth';
import type { SoundPack } from '../types';

/**
 * Pacote "Command" — sons sintetizados no navegador, no clima do cockpit de mecha: bipes secos,
 * varreduras de ruído filtrado e arpejos de sintetizador. Nenhum arquivo de áudio.
 *
 * Os ganhos são baixos de propósito (o mestre de volume escala tudo): picos em torno de 0,1–0,25.
 */
export const COMMAND_PACK: SoundPack = {
  id: 'command',
  name: 'Command',
  description: 'Cockpit de mecha — bipes secos, varreduras e arpejos sintéticos.',
  sounds: {
    hover: (ctx, out, t) => {
      tone(ctx, out, t, { type: 'sine', from: 1800, to: 2400, dur: 0.035, gain: 0.05 });
      return 0.05;
    },

    click: (ctx, out, t) => {
      tone(ctx, out, t, { type: 'square', from: 920, to: 520, dur: 0.05, gain: 0.07, lowpass: 3200 });
      sweepNoise(ctx, out, t, { dur: 0.03, from: 5200, to: 3000, gain: 0.04, q: 1 });
      return 0.07;
    },

    open: (ctx, out, t) => {
      sweepNoise(ctx, out, t, { dur: 0.24, from: 400, to: 2800, gain: 0.12, q: 3 });
      tone(ctx, out, t, { type: 'sine', from: 480, to: 960, dur: 0.2, gain: 0.07 });
      return 0.28;
    },

    close: (ctx, out, t) => {
      sweepNoise(ctx, out, t, { dur: 0.2, from: 2600, to: 380, gain: 0.1, q: 3 });
      tone(ctx, out, t, { type: 'sine', from: 900, to: 420, dur: 0.16, gain: 0.06 });
      return 0.24;
    },

    success: (ctx, out, t) => {
      const bus = ctx.createGain();
      bus.connect(out);
      [660, 880, 1320].forEach((f, i) =>
        tone(ctx, bus, t, { type: 'triangle', from: f, dur: 0.18, start: i * 0.075, gain: 0.16, lowpass: 5200 })
      );
      echo(ctx, bus, out, 0.11, 0.25, 0.25);
      return 0.55;
    },

    error: (ctx, out, t) => {
      tone(ctx, out, t, { type: 'sawtooth', from: 240, to: 110, dur: 0.22, gain: 0.14, lowpass: 900 });
      tone(ctx, out, t, { type: 'square', from: 120, to: 70, dur: 0.26, start: 0.04, gain: 0.08, lowpass: 400 });
      return 0.32;
    },

    warning: (ctx, out, t) => {
      tone(ctx, out, t, { type: 'square', from: 880, dur: 0.09, gain: 0.1, lowpass: 3000 });
      tone(ctx, out, t, { type: 'square', from: 880, dur: 0.09, start: 0.15, gain: 0.1, lowpass: 3000 });
      return 0.26;
    },

    notify: (ctx, out, t) => {
      const bus = ctx.createGain();
      bus.connect(out);
      tone(ctx, bus, t, { type: 'sine', from: 1320, dur: 0.22, gain: 0.16 });
      tone(ctx, bus, t, { type: 'sine', from: 1980, dur: 0.14, start: 0.09, gain: 0.08 });
      echo(ctx, bus, out, 0.14, 0.3, 0.3);
      return 0.6;
    },

    scan: (ctx, out, t) => {
      tone(ctx, out, t, { type: 'sine', from: 220, to: 1900, dur: 0.55, gain: 0.1, curve: 'exp' });
      tone(ctx, out, t, { type: 'sine', from: 232, to: 2000, dur: 0.55, gain: 0.05, curve: 'exp' });
      sweepNoise(ctx, out, t, { dur: 0.5, from: 600, to: 6000, gain: 0.05, q: 8 });
      return 0.6;
    },

    powerup: (ctx, out, t) => {
      const bus = ctx.createGain();
      bus.connect(out);
      [330, 440, 554, 740, 1108].forEach((f, i) =>
        tone(ctx, bus, t, { type: 'sawtooth', from: f, dur: 0.16, start: i * 0.07, gain: 0.1, lowpass: 4200 })
      );
      tone(ctx, bus, t, { type: 'sine', from: 1480, to: 2960, dur: 0.5, start: 0.3, gain: 0.07 });
      sweepNoise(ctx, bus, t, { dur: 0.5, from: 1000, to: 7000, gain: 0.05, q: 6, start: 0.25 });
      echo(ctx, bus, out, 0.15, 0.35, 0.35);
      return 1.1;
    },

    coin: (ctx, out, t) => {
      tone(ctx, out, t, { type: 'square', from: 1318, dur: 0.07, gain: 0.09, lowpass: 5000 });
      tone(ctx, out, t, { type: 'square', from: 1976, dur: 0.2, start: 0.07, gain: 0.09, lowpass: 5000 });
      return 0.3;
    },

    type: (ctx, out, t) => {
      // Tecla futurista: bipe curto e seco, com leve variação de tom a cada toque (nunca o mesmo
      // som duas vezes seguidas) pra não cansar numa digitação longa.
      const freq = 2600 + Math.random() * 900;
      tone(ctx, out, t, { type: 'square', from: freq, to: freq * 0.82, dur: 0.028, gain: 0.045, lowpass: 6000 });
      sweepNoise(ctx, out, t, { dur: 0.015, from: 7000, to: 4000, gain: 0.02, q: 2 });
      return 0.03;
    },

    boot: (ctx, out, t) => {
      const bus = ctx.createGain();
      bus.connect(out);
      tone(ctx, bus, t, { type: 'sawtooth', from: 70, to: 420, dur: 0.45, gain: 0.12, lowpass: 1400 });
      [660, 880, 1320].forEach((f, i) =>
        tone(ctx, bus, t, { type: 'square', from: f, dur: 0.09, start: 0.5 + i * 0.12, gain: 0.08, lowpass: 3500 })
      );
      sweepNoise(ctx, bus, t, { dur: 0.4, from: 300, to: 3000, gain: 0.06, q: 2 });
      echo(ctx, bus, out, 0.16, 0.3, 0.3);
      return 1.3;
    },
  },
};
