import { Square, Volume2 } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { makeStyles, useTheme } from '@/ui';

import { useSpeech } from './useSpeech';

const useStyles = makeStyles((t) => ({
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
  active: { backgroundColor: t.colors.brand, borderColor: t.colors.brand },
  pressed: { opacity: 0.85 },
}));

/**
 * Parlante redondo de 48 px: lee `text` en voz alta y, mientras suena, se vuelve "Parar".
 * `text` puede ser una función para armarlo recién al tocar.
 */
export function SpeakButton({ text }: { text: string | (() => string) }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { speaking, toggle } = useSpeech();
  const Icon = speaking ? Square : Volume2;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={speaking ? 'Parar' : 'Leer en voz alta'}
      accessibilityState={{ selected: speaking }}
      hitSlop={4}
      onPress={() => {
        toggle(typeof text === 'function' ? text() : text);
      }}
      style={({ pressed }) => [styles.button, speaking && styles.active, pressed && styles.pressed]}
    >
      <Icon color={speaking ? colors.onBrand : colors.ink} size={24} aria-hidden />
    </Pressable>
  );
}
