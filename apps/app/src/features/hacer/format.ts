// Textos de "Hagámoslo ahora" sin dependencias: se prueban solos.

/** Lo que dice Brote en cada paso: corto y de ánimo (nunca instrucciones). */
const CHEERS = [
  'Muy bien, sigan así.',
  'Lo están haciendo genial.',
  'Sin apuro: lo importante es estar juntos.',
  'Se nota que lo disfrutan.',
] as const;

export function cheerFor(index: number, total: number): string {
  if (index === 0) return '¡Arrancamos! Sin apuro.';
  if (index === total - 1) return '¡Último paso! Ya casi.';
  return CHEERS[(index - 1) % CHEERS.length] ?? CHEERS[0];
}

/** Minutos y segundos del reloj ("1:05"). */
export function clock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return `${String(min)}:${String(sec).padStart(2, '0')}`;
}
