import { Pressable, View } from 'react-native';

import { makeStyles, Text } from '@/ui';
import { minTouchTarget } from '@/ui/tokens';

const GAP = 6;

const useStyles = makeStyles((t) => ({
  // Si los segmentos (de 48 px como mínimo) y el rótulo no entran en una línea, el rótulo baja.
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: t.space.md },
  bars: { flexDirection: 'row', flexGrow: 1 },
  hit: {
    flex: 1,
    minWidth: minTouchTarget,
    minHeight: minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: GAP / 2,
  },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  rail: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: t.colors.borderStrong,
    opacity: 0.35,
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 5,
    backgroundColor: t.colors.accent,
  },
  pressed: { opacity: 0.7 },
}));

/**
 * Barra de pasos estilo "historias", pegada debajo de la animación: un segmento por paso (los
 * hechos llenos, el actual llenándose con su tramo y los que siguen vacíos) y "Paso N de M" al
 * lado. Cada segmento lleva a su paso.
 */
export function StepProgress({
  total,
  current,
  progress,
  onSelect,
}: {
  total: number;
  /** Paso actual, desde 0. */
  current: number;
  /** Cuánto se llenó el segmento actual (0-1). */
  progress: number;
  onSelect: (index: number) => void;
}) {
  const styles = useStyles();
  const fill = Math.min(1, Math.max(0, progress));
  return (
    <View style={styles.row}>
      <View style={[styles.bars, { flexBasis: total * minTouchTarget }]}>
        {Array.from({ length: total }, (_, i) => {
          const active = i === current;
          const width = i < current ? 1 : active ? fill : 0;
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`Paso ${String(i + 1)}`}
              accessibilityState={{ selected: active }}
              aria-current={active ? 'step' : undefined}
              onPress={() => {
                onSelect(i);
              }}
              style={({ pressed }) => [styles.hit, pressed && styles.pressed]}
            >
              <View style={styles.track}>
                <View style={styles.rail} />
                {width > 0 ? (
                  <View style={[styles.fill, { width: `${String(width * 100)}%` }]} />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text variant="bodyStrong">{`Paso ${String(current + 1)} de ${String(total)}`}</Text>
    </View>
  );
}
