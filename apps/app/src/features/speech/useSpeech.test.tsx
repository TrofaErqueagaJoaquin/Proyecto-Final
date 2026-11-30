import { act, fireEvent, renderHook, screen } from '@testing-library/react-native';
import * as Speech from 'expo-speech';

import { renderWithProviders } from '@/test/render';

import { SpeakButton } from './SpeakButton';
import { chunkText, markdownToSpeech, pickLanguage, speechOf } from './text';
import { stopSpeaking, useSpeech } from './useSpeech';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  getAvailableVoicesAsync: jest.fn(() =>
    Promise.resolve([
      { identifier: 'en', language: 'en-US', name: 'en', quality: 'Default' },
      { identifier: 'ar', language: 'es-AR', name: 'ar', quality: 'Default' },
    ]),
  ),
  maxSpeechInputLength: 4000,
}));

const speak = Speech.speak as jest.Mock;
const stop = Speech.stop as jest.Mock;

/** Espera a que se resuelva la búsqueda del idioma. */
const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

beforeEach(() => {
  speak.mockClear();
  stop.mockClear();
  stopSpeaking();
});

describe('texto para leer', () => {
  it('saca el Markdown y separa en frases', () => {
    expect(markdownToSpeech('## Qué hacer\n\nJugar **mucho**\n\n- Agua\n- Sol.')).toBe(
      'Qué hacer. Jugar mucho. Agua. Sol.',
    );
    expect(speechOf(['Título', null, '¿Cómo?'])).toBe('Título. ¿Cómo?');
  });

  it('elige castellano rioplatense, si no de España, si no cualquier español', () => {
    expect(pickLanguage([{ language: 'es-ES' }, { language: 'es_AR' }])).toBe('es-AR');
    expect(pickLanguage([{ language: 'es-MX' }, { language: 'es-ES' }])).toBe('es-ES');
    expect(pickLanguage([{ language: 'es-MX' }])).toBe('es-MX');
    expect(pickLanguage([{ language: 'en-US' }])).toBe('es');
  });

  it('corta textos largos sin pasarse del máximo', () => {
    const chunks = chunkText('Una frase. Otra frase. Y otra más.', 12);
    expect(chunks.every((c) => c.length <= 12)).toBe(true);
    expect(chunks.join(' ')).toBe('Una frase. Otra frase. Y otra más.');
  });
});

describe('useSpeech', () => {
  it('lee en español y "Parar" corta la lectura', async () => {
    const { result } = await renderHook(() => useSpeech());
    await act(() => {
      result.current.speak('Paso 1. Saltar.');
    });
    await flush();
    expect(result.current.speaking).toBe(true);
    expect(speak).toHaveBeenCalledWith(
      'Paso 1. Saltar.',
      expect.objectContaining({ language: 'es-AR' }),
    );
    await act(() => {
      result.current.stop();
    });
    expect(result.current.speaking).toBe(false);
    expect(stop).toHaveBeenCalled();
  });

  it('al terminar de leer vuelve a "Leer en voz alta"', async () => {
    const { result } = await renderHook(() => useSpeech());
    await act(() => {
      result.current.speak('Hola');
    });
    await flush();
    const options = speak.mock.calls[0]?.[1] as { onDone: () => void };
    await act(() => {
      options.onDone();
    });
    expect(result.current.speaking).toBe(false);
  });

  it('una lectura nueva corta la anterior y al desmontar se calla', async () => {
    const a = await renderHook(() => useSpeech());
    const b = await renderHook(() => useSpeech());
    await act(() => {
      a.result.current.speak('Uno');
    });
    await act(() => {
      b.result.current.speak('Dos');
    });
    await flush();
    expect(a.result.current.speaking).toBe(false);
    expect(b.result.current.speaking).toBe(true);
    stop.mockClear();
    await act(() => {
      b.unmount();
    });
    expect(stop).toHaveBeenCalled();
  });
});

describe('SpeakButton', () => {
  it('cambia entre "Leer en voz alta" y "Parar"', async () => {
    await renderWithProviders(<SpeakButton text="Hola" />);
    await act(() => {
      fireEvent.press(screen.getByRole('button', { name: 'Leer en voz alta' }));
    });
    await flush();
    expect(screen.getByRole('button', { name: 'Parar' })).toBeTruthy();
    await act(() => {
      fireEvent.press(screen.getByRole('button', { name: 'Parar' }));
    });
    expect(screen.getByRole('button', { name: 'Leer en voz alta' })).toBeTruthy();
  });
});
