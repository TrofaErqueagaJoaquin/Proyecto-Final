import { useEffect, useRef, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewInstance,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BrandMark } from './BrandMark';
import { Text } from './Text';
import { makeStyles, useTheme } from './theme';

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.colors.bg },
  scroll: { flexGrow: 1 },
  fill: { flex: 1, minHeight: 0 },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: t.space.lg,
    paddingVertical: t.space.xl,
    gap: t.space.lg,
  },
  card: {
    backgroundColor: t.colors.surface,
    borderColor: t.colors.border,
    borderWidth: 1,
    borderRadius: t.radius.lg,
    padding: t.space.xl,
    gap: t.space.md,
    // Sombra cálida y suave: las tarjetas "flotan" sobre el crema.
    shadowColor: '#B8452A',
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  logo: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
}));

/** Contenedor de pantalla: área segura, desplazamiento y ancho de lectura cómodo. */
export function Screen({
  children,
  maxWidth = 720,
  scroll = true,
  edges = ['top', 'bottom'],
  scrollKey,
  refresh,
}: {
  children: ReactNode;
  maxWidth?: number;
  scroll?: boolean;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  /**
   * Al cambiar (el número de paso o de página), la pantalla vuelve arriba: así el paso nuevo se
   * ve desde el principio y no desde donde estaba el botón "Siguiente".
   */
  scrollKey?: string | number;
  /** "Deslizar para actualizar" (en el celular): tirar hacia abajo desde arriba de todo. */
  refresh?: { refreshing: boolean; onRefresh: () => void };
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const firstKey = useRef(scrollKey);
  useEffect(() => {
    if (scrollKey === firstKey.current) return;
    firstKey.current = scrollKey;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [scrollKey]);
  // Sin desplazamiento propio (chat), el contenido ocupa el alto disponible y su ScrollView interno
  // es el que se desplaza; si no, crece con los mensajes y lo de abajo queda fuera de la pantalla.
  const content = (
    <View style={[styles.content, { maxWidth }, !scroll && styles.fill]}>{children}</View>
  );
  // Teclado: en iOS el ScrollView corre el contenido para que el campo activo quede a la vista; en
  // Android (y en las pantallas sin desplazamiento, como el chat) la pantalla se achica.
  const ios = Platform.OS === 'ios';
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={ios ? (scroll ? undefined : 'padding') : 'height'}
        enabled={Platform.OS !== 'web'}
      >
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={ios ? 'interactive' : 'on-drag'}
            automaticallyAdjustKeyboardInsets={ios}
            refreshControl={
              refresh ? (
                <RefreshControl
                  refreshing={refresh.refreshing}
                  onRefresh={refresh.onRefresh}
                  tintColor={colors.primary}
                  colors={[colors.primary]}
                  progressBackgroundColor={colors.surface}
                />
              ) : undefined
            }
          >
            {content}
          </ScrollView>
        ) : (
          content
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Logotipo: isotipo (casa con brote) + "Crecer en Casa". `lg` para la entrada a la app. */
export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const large = size === 'lg';
  return (
    <View style={styles.logo} accessibilityRole="image" accessibilityLabel="Crecer en Casa">
      <BrandMark size={large ? 64 : 32} />
      <Text
        // Marca, no encabezado: usa la tipografía de títulos sin rol de heading.
        variant="bodyStrong"
        style={{
          fontFamily: 'Nunito_800ExtraBold',
          fontSize: large ? 30 : 20,
          lineHeight: large ? 34 : 26,
        }}
      >
        {large ? 'Crecer\n' : 'Crecer '}
        <Text
          variant="bodyStrong"
          style={{
            fontFamily: 'Nunito_800ExtraBold',
            fontSize: large ? 30 : 20,
            lineHeight: large ? 34 : 26,
            color: colors.primary,
          }}
        >
          en Casa
        </Text>
      </Text>
    </View>
  );
}

/**
 * "Línea de crecimiento": trazo orgánico propio de la identidad visual. Decorativa como
 * divisor; con `progress` (0–1) se usa como barra de avance accesible.
 */
export function GrowthLine({ progress, label }: { progress?: number; label?: string }) {
  const { colors } = useTheme();
  const path = 'M2 12 C 40 2, 80 22, 120 12 S 200 2, 240 12 S 320 22, 358 12';
  const value = progress === undefined ? undefined : Math.min(1, Math.max(0, progress));
  return (
    <View
      aria-hidden={value === undefined}
      accessibilityRole={value === undefined ? undefined : 'progressbar'}
      accessibilityLabel={label}
      accessibilityValue={
        value === undefined ? undefined : { min: 0, max: 100, now: Math.round(value * 100) }
      }
    >
      <Svg width="100%" height={24} viewBox="0 0 360 24" preserveAspectRatio="none">
        <Path d={path} stroke={colors.border} strokeWidth={3} fill="none" strokeLinecap="round" />
        <Path
          d={path}
          stroke={colors.accent}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={value === undefined ? undefined : [value * 380, 400]}
        />
      </Svg>
    </View>
  );
}
