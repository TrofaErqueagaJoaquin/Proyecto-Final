import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { useCallback, useEffect, useId, useSyncExternalStore } from 'react';

import { chunkText, pickLanguage } from './text';

/**
 * Brote lee en voz alta (expo-speech). Hay una sola lectura a la vez en toda la app: empezar otra
 * corta la anterior, y cada botón sabe si la que suena es la suya.
 */

interface Reading {
  owner: string;
  token: number;
}

let current: Reading | null = null;
let counter = 0;
const listeners = new Set<() => void>();
let language: Promise<string> | null = null;

function setCurrent(next: Reading | null) {
  current = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** En web, algunos navegadores no traen voz (sin `speechSynthesis`): ahí el botón no hace nada. */
function supported(): boolean {
  if (Platform.OS !== 'web') return true;
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * El idioma se averigua una sola vez (las voces no cambian mientras la app está abierta). En web
 * la lista puede no llegar nunca (navegador sin voces): a los 2 s se sigue con castellano.
 */
function spanish(): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  language ??= Promise.race([
    Speech.getAvailableVoicesAsync().then(pickLanguage),
    new Promise<string>((resolve) => {
      timer = setTimeout(() => {
        resolve('es-ES');
      }, 2000);
    }),
  ])
    .catch(() => 'es-ES')
    .finally(() => {
      clearTimeout(timer);
    });
  return language;
}

/** Corta cualquier lectura (al cambiar de paso, cerrar una ventana o salir). */
export function stopSpeaking() {
  if (current === null) return;
  setCurrent(null);
  void Speech.stop().catch(() => undefined);
}

async function speak(owner: string, text: string) {
  if (!supported()) return;
  counter += 1;
  const reading = { owner, token: counter };
  // Corta la anterior sin avisar a su botón todavía: este ya pasa a "Parar".
  if (current !== null) void Speech.stop().catch(() => undefined);
  setCurrent(reading);
  const lang = await spanish();
  if (current?.token !== reading.token) return;
  const chunks = chunkText(text, Math.min(Speech.maxSpeechInputLength, 3900));
  const finish = () => {
    if (current?.token === reading.token) setCurrent(null);
  };
  chunks.forEach((chunk, i) => {
    const last = i === chunks.length - 1;
    Speech.speak(chunk, {
      language: lang,
      rate: 0.95,
      onDone: last ? finish : undefined,
      onStopped: finish,
      onError: finish,
    });
  });
  if (chunks.length === 0) finish();
}

/** `speaking`: si lo que suena es de este componente. Al desmontarse, corta su lectura. */
export function useSpeech() {
  const owner = useId();
  const speaking = useSyncExternalStore(
    subscribe,
    () => current?.owner === owner,
    () => false,
  );

  useEffect(
    () => () => {
      if (current?.owner === owner) stopSpeaking();
    },
    [owner],
  );

  const start = useCallback(
    (text: string) => {
      void speak(owner, text);
    },
    [owner],
  );
  const stop = useCallback(() => {
    if (current?.owner === owner) stopSpeaking();
  }, [owner]);
  const toggle = useCallback(
    (text: string) => {
      if (current?.owner === owner) stopSpeaking();
      else void speak(owner, text);
    },
    [owner],
  );

  return { speaking, speak: start, stop, toggle };
}
