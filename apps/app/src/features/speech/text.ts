import { parseMarkdown, type Inline } from '@/features/library/parse-markdown';

/** El texto de una ficha sin Markdown: títulos, párrafos y listas, cada uno como una frase. */
export function markdownToSpeech(source: string): string {
  const join = (inlines: Inline[]) => inlines.map((i) => i.text).join('');
  return parseMarkdown(source)
    .flatMap((block) => (block.type === 'list' ? block.items.map(join) : [join(block.content)]))
    .map(sentence)
    .filter((s) => s !== '')
    .join(' ');
}

/** Termina en punto (o en el signo que ya tenía) para que la voz haga la pausa. */
export function sentence(text: string): string {
  const trimmed = text.trim();
  if (trimmed === '') return '';
  return /[.!?¡¿:;…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/** Junta partes (título, resumen, pasos) en un solo texto para leer. */
export function speechOf(parts: (string | null | undefined)[]): string {
  return parts
    .map((p) => sentence(p ?? ''))
    .filter((p) => p !== '')
    .join(' ');
}

/** Corta un texto largo en pedazos de hasta `max` caracteres, sin partir frases si se puede. */
export function chunkText(text: string, max: number): string[] {
  if (text.length <= max) return text === '' ? [] : [text];
  const chunks: string[] = [];
  let current = '';
  for (const piece of text.split(/(?<=[.!?…])\s+/)) {
    const parts =
      piece.length > max ? (piece.match(new RegExp(`.{1,${String(max)}}`, 'gs')) ?? []) : [piece];
    for (const part of parts) {
      if (current !== '' && current.length + 1 + part.length > max) {
        chunks.push(current);
        current = part;
      } else {
        current = current === '' ? part : `${current} ${part}`;
      }
    }
  }
  if (current !== '') chunks.push(current);
  return chunks;
}

/** El idioma de la voz: castellano rioplatense si está, si no de España, si no cualquier español. */
export function pickLanguage(voices: readonly { language: string }[]): string {
  const langs = voices.map((v) => v.language.replace('_', '-').toLowerCase());
  if (langs.includes('es-ar')) return 'es-AR';
  if (langs.includes('es-es')) return 'es-ES';
  const anySpanish = voices.find((v) => /^es([-_]|$)/i.test(v.language));
  return anySpanish ? anySpanish.language.replace('_', '-') : 'es';
}
