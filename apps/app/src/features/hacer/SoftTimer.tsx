import { Pause, Play, Timer } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { feedback } from '@/features/feedback/feedback';
import { Button, makeStyles, Text, useTheme } from '@/ui';

import { clock } from './format';

const useStyles = makeStyles((t) => ({
  box: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: t.space.sm,
    padding: t.space.md,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surfaceSunken,
  },
  time: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm, flexShrink: 1 },
}));

/**
 * Reloj suave y opcional con la duración de la actividad: se prende si quieren, se pausa y se
 * sigue. Al terminar no suena ninguna alarma: la campanita de la pausa (si el sonido está
 * prendido en Mi cuenta) y un aviso tranquilo. Sin animaciones: el número cambia cada segundo.
 */
export function SoftTimer({ minutes }: { minutes: number }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [remaining, setRemaining] = useState(() => Math.max(1, minutes) * 60_000);
  const [running, setRunning] = useState(false);
  const [started, setStarted] = useState(false);
  // Se cuenta contra el reloj del sistema: si el teléfono se traba un rato, no se atrasa.
  const endAt = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const rest = Math.max(0, endAt.current - Date.now());
      setRemaining(rest);
      if (rest === 0) {
        setRunning(false);
        feedback('bell');
      }
    }, 1000);
    return () => {
      clearInterval(id);
    };
  }, [running]);

  const over = remaining === 0;
  const label = over
    ? '¡Tiempo cumplido! Sigan si tienen ganas.'
    : started
      ? clock(remaining)
      : `Reloj: ${String(minutes)} min`;
  return (
    <View style={styles.box}>
      <View style={styles.time} accessibilityRole="timer">
        <Timer color={colors.ink} size={22} aria-hidden />
        <Text variant="bodyStrong">{label}</Text>
      </View>
      {over ? null : running ? (
        <Button
          label="Pausar"
          variant="secondary"
          icon={Pause}
          onPress={() => {
            setRunning(false);
          }}
        />
      ) : (
        <Button
          label={started ? 'Seguir' : 'Prender reloj'}
          variant="secondary"
          icon={Play}
          onPress={() => {
            endAt.current = Date.now() + remaining;
            setStarted(true);
            setRunning(true);
          }}
        />
      )}
    </View>
  );
}
