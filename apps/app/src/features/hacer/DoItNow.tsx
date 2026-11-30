import { useKeepAwake } from 'expo-keep-awake';
import { router, usePreventRemove, type Href } from 'expo-router';
import { CircleCheck, LogOut, Play, UserPlus, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { ActivityScene, chaptersFor, sceneFor, StepProgress } from '@/features/animations';
import { useAuth } from '@/features/auth/AuthProvider';
import { Brote, BroteEmptyState, BroteSays } from '@/features/brote/Brote';
import { Confetti } from '@/features/chequeo/Confetti';
import { useActiveFamily } from '@/features/families/queries';
import { useActivityFlow } from '@/features/library/ActivityFlow';
import { DoneForm } from '@/features/library/FamilyActivityActions';
import { useActivity } from '@/features/library/queries';
import { SpeakButton } from '@/features/speech/SpeakButton';
import { stopSpeaking } from '@/features/speech/useSpeech';
import {
  Button,
  ErrorState,
  LoadingScreen,
  makeStyles,
  Screen,
  Sheet,
  StepNav,
  Text,
  useOverlayTurn,
  useTheme,
} from '@/ui';

import { cheerFor } from './format';
import { SoftTimer } from './SoftTimer';

const useStyles = makeStyles((t) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
  close: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
  pressed: { opacity: 0.85 },
  title: { flex: 1 },
  stepText: { fontSize: 26, lineHeight: 36 },
  scene: { alignItems: 'center' },
  center: { alignItems: 'center', gap: t.space.md },
  actions: { gap: t.space.sm },
}));

function CloseButton({ onPress }: { onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Salir"
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.close, pressed && styles.pressed]}
    >
      <X color={colors.ink} size={26} strokeWidth={2.5} aria-hidden />
    </Pressable>
  );
}

/**
 * "Hagámoslo ahora": la actividad a pantalla completa, un paso por vez y en grande, con la
 * animación arriba, Brote dando ánimo, un reloj opcional y la lectura en voz alta. La pantalla
 * no se apaga mientras está abierta. Funciona sin sesión (las actividades son públicas); con
 * sesión y familia, al final se marca como realizada (y si vino del plan, completa ese ítem).
 */
export function DoItNow({ slug, planItemId }: { slug: string; planItemId?: string }) {
  // En web, si el navegador no deja mantener la pantalla prendida, al salir no avisa error.
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const styles = useStyles();
  const activity = useActivity(slug);
  const auth = useAuth();
  const { family } = useActiveFamily();
  const flow = useActivityFlow();
  const { width } = useWindowDimensions();
  const [step, setStep] = useState(0);
  const [logging, setLogging] = useState(false);
  const [pending, setPending] = useState<(() => void) | null>(null);
  const signedIn = auth.status === 'signedIn';

  const a = activity.data;
  const steps = a
    ? a.activity_steps.length > 0
      ? a.activity_steps.map((s) => s.body)
      : [a.summary]
    : [];
  const finished = steps.length > 0 && step >= steps.length;
  // "Van por la mitad": pasaron del primer paso y no terminaron. Solo ahí se pregunta al salir
  // (con la X, el gesto o el botón atrás del sistema).
  const midway = step > 0 && !finished;

  const disablePrevention = usePreventRemove(midway, ({ repeat }) => {
    setPending(() => repeat);
  });
  const disableRef = useRef(disablePrevention);
  useEffect(() => {
    disableRef.current = disablePrevention;
  }, [disablePrevention]);
  const askVisible = useOverlayTurn('hacer-salir', pending !== null);

  const leave = () => {
    stopSpeaking();
    disableRef.current();
    if (router.canGoBack()) router.back();
    else router.replace((signedIn ? '/hoy' : `/actividades/${slug}`) as Href);
  };
  const requestLeave = () => {
    if (midway) setPending(() => leave);
    else leave();
  };
  const go = (next: number) => {
    stopSpeaking();
    setStep(next);
  };

  if (activity.isPending) {
    return (
      <LoadingScreen message="Preparando la actividad" illustration={<Brote mood="pensando" />} />
    );
  }
  if (activity.isError) {
    return (
      <Screen>
        <CloseButton onPress={leave} />
        <ErrorState error={activity.error} onRetry={() => void activity.refetch()} />
      </Screen>
    );
  }
  if (!a) {
    return (
      <Screen>
        <BroteEmptyState
          title="Esta actividad ya no está disponible"
          action={<Button label="Salir" icon={LogOut} onPress={leave} />}
        />
      </Screen>
    );
  }

  const categories = a.activity_category_links.flatMap((link) =>
    link.activity_categories ? [link.activity_categories.code] : [],
  );
  const sceneWidth = Math.min(width - 48, 440);
  const total = steps.length;

  const header = (
    <View style={styles.top}>
      <CloseButton onPress={requestLeave} />
      <Text variant="subheading" style={styles.title} numberOfLines={2}>
        {a.title}
      </Text>
      {finished ? null : <SpeakButton text={`Paso ${String(step + 1)}. ${steps[step] ?? ''}`} />}
    </View>
  );

  if (finished) {
    return (
      <Screen scrollKey="fin">
        {header}
        <Confetti trigger={1} />
        <View style={styles.center}>
          <Brote mood="feliz" size={140} celebrate={1} />
          <Text variant="display" center>
            ¡Lo hicieron!
          </Text>
        </View>
        {signedIn && family ? (
          logging ? (
            <DoneForm
              activityId={a.id}
              planItemId={planItemId}
              onDone={() => {
                // El festejo ("¿Seguimos con otra?") vive en la raíz: queda a la vista al salir.
                flow.celebrate({ id: a.id, slug: a.slug, title: a.title });
                leave();
              }}
              onCancel={() => {
                setLogging(false);
              }}
            />
          ) : (
            <View style={styles.actions}>
              <Button
                label="Marcar como realizada"
                icon={CircleCheck}
                fullWidth
                onPress={() => {
                  setLogging(true);
                }}
              />
              <Button label="Salir" variant="secondary" icon={LogOut} fullWidth onPress={leave} />
            </View>
          )
        ) : (
          <View style={styles.actions}>
            {signedIn ? null : (
              <>
                <BroteSays mood="feliz" size={72}>
                  Con una cuenta, guardo lo que van haciendo.
                </BroteSays>
                <Button
                  label="Crear cuenta gratis"
                  icon={UserPlus}
                  fullWidth
                  onPress={() => {
                    router.replace('/registrarse');
                  }}
                />
              </>
            )}
            <Button label="Salir" variant="secondary" icon={LogOut} fullWidth onPress={leave} />
          </View>
        )}
      </Screen>
    );
  }

  const last = step === total - 1;
  const scene = sceneFor(a.slug, categories);
  return (
    <Screen scrollKey={step}>
      {header}
      {/* La animación muestra solo el tramo del paso actual; debajo, la barra de pasos. */}
      <View style={styles.scene}>
        <ActivityScene
          scene={scene}
          width={sceneWidth}
          playing
          label={`Animación: ${a.title}`}
          segment={chaptersFor(scene, total)[step]}
          footer={({ progress }) => (
            <StepProgress total={total} current={step} progress={progress} onSelect={go} />
          )}
        />
      </View>
      <Text style={styles.stepText} accessibilityLiveRegion="polite">
        {steps[step]}
      </Text>
      <BroteSays mood="feliz" size={80}>
        {cheerFor(step, total)}
      </BroteSays>
      <SoftTimer minutes={a.duration_min} />
      <StepNav
        onBack={
          step > 0
            ? () => {
                go(step - 1);
              }
            : undefined
        }
        onNext={() => {
          go(step + 1);
        }}
        nextLabel={last ? '¡Terminamos!' : 'Siguiente'}
        nextIcon={last ? CircleCheck : Play}
      />

      <Sheet
        visible={askVisible}
        title="¿Salir de la actividad?"
        onClose={() => {
          setPending(null);
        }}
      >
        <Text>{`Van por el paso ${String(step + 1)} de ${String(total)}.`}</Text>
        <View style={styles.actions}>
          <Button
            label="Seguir"
            icon={Play}
            fullWidth
            onPress={() => {
              setPending(null);
            }}
          />
          <Button
            label="Salir"
            variant="secondary"
            icon={LogOut}
            fullWidth
            onPress={() => {
              const proceed = pending;
              setPending(null);
              stopSpeaking();
              disableRef.current();
              proceed?.();
            }}
          />
        </View>
      </Sheet>
    </Screen>
  );
}
