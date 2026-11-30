import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

import { useTheme } from '@/ui';

import { chapterStill, segmentFrame } from './chapters';
import {
  bodyPath,
  motionAt,
  poseAt,
  skeleton,
  type Chapter,
  type FigureElement,
  type Hue,
  type Scene,
  type ShapeElement,
} from './engine';

/** Colores vivos de las figuras y objetos (iguales en modo claro y oscuro). */
const VIVID: Partial<Record<Hue, string>> = {
  coral: '#FF7A59',
  mint: '#2FB58F',
  sun: '#F2B21B',
  sky: '#5B8DEF',
  violet: '#9B7BE0',
  leaf: '#5BAA3A',
  wood: '#B0814F',
  white: '#FFFFFF',
};

/** `night`: oscuro en los dos temas (en el oscuro, más que el fondo, para que se siga viendo). */
const NIGHT = { light: '#2B2D42', dark: '#0F0D13' } as const;

function useHues() {
  const { colors, scheme } = useTheme();
  const color = (hue: Hue | 'none' | undefined): string => {
    if (!hue || hue === 'none') return 'none';
    if (hue === 'ink') return colors.ink;
    if (hue === 'night') return NIGHT[scheme];
    if (hue === 'muted') return colors.inkMuted;
    if (hue === 'cream') return colors.surface;
    return VIVID[hue] ?? colors.ink;
  };
  const background = (hue: Hue): string =>
    ({
      mint: colors.mintSoft,
      sun: colors.sunSoft,
      coral: colors.primarySoft,
      sky: colors.infoSoft,
      leaf: colors.successSoft,
    })[hue as 'mint'] ?? colors.surfaceSunken;
  return { color, background, surface: colors.surface, ground: colors.borderStrong };
}

/** "Reducir movimiento" del sistema: si está activado, las escenas quedan quietas. */
function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (alive) setReduced(value);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return reduced;
}

/**
 * Reloj de la animación: milisegundos desde que arrancó (o desde que cambió `run`, por ejemplo
 * al pasar a otro tramo). `null` si está quieta.
 */
function useElapsed(active: boolean, run: string): number | null {
  const [state, setState] = useState({ run, ms: 0 });

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    let last = 0;
    const start = Date.now();
    const tick = () => {
      const now = Date.now();
      // ~30 cuadros por segundo alcanzan para un dibujo simple y ahorran batería.
      if (now - last > 33) {
        last = now;
        setState({ run, ms: now - start });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [active, run]);

  if (!active) return null;
  return state.run === run ? state.ms : 0;
}

/** Por dónde va el tramo, para dibujar la barra de pasos debajo. */
export interface Playhead {
  /** Avance de la pasada actual (0-1). Quieta, la posición del cuadro fijo dentro del tramo. */
  progress: number;
  /** Pasadas completas del tramo actual. */
  passes: number;
}

function Figure({
  el,
  t,
  color,
  surface,
}: {
  el: FigureElement;
  t: number;
  color: (h: Hue) => string;
  surface: string;
}) {
  const k = el.scale ?? 1;
  const s = skeleton(poseAt(el.frames, t), k);
  const stroke = color(el.color);
  return (
    <G>
      <Path
        d={bodyPath(s)}
        stroke={stroke}
        strokeWidth={4.2 * Math.max(k, 0.7)}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle
        cx={s.head[0]}
        cy={s.head[1]}
        r={s.headR}
        fill={surface}
        stroke={stroke}
        strokeWidth={3.4 * Math.max(k, 0.7)}
      />
    </G>
  );
}

function Shape({
  el,
  t,
  color,
}: {
  el: ShapeElement;
  t: number;
  color: (h: Hue | 'none' | undefined) => string;
}) {
  const m = motionAt(el.frames, t);
  const fill = color(el.fill ?? (el.kind === 'line' ? 'none' : 'ink'));
  const stroke = el.stroke ? color(el.stroke) : 'none';
  const sw = el.sw ?? (el.stroke ? 2.5 : 0);
  const common = {
    fill,
    stroke,
    strokeWidth: sw,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  let node: React.ReactNode = null;
  switch (el.kind) {
    case 'rect':
      node = (
        <Rect
          x={-(el.w ?? 10) / 2}
          y={-(el.h ?? 10) / 2}
          width={el.w ?? 10}
          height={el.h ?? 10}
          rx={el.r ?? 0}
          {...common}
        />
      );
      break;
    case 'circle':
      node = <Circle r={el.r ?? 5} {...common} />;
      break;
    case 'ellipse':
      node = <Ellipse rx={el.rx ?? 8} ry={el.ry ?? 5} {...common} />;
      break;
    case 'line':
      node = (
        <Line
          x1={0}
          y1={0}
          x2={el.x2 ?? 10}
          y2={el.y2 ?? 0}
          {...common}
          stroke={color(el.stroke ?? 'ink')}
          strokeWidth={el.sw ?? 3}
        />
      );
      break;
    case 'path':
      node = <Path d={el.d ?? ''} {...common} />;
      break;
    case 'poly':
      node = <Polygon points={el.points ?? ''} {...common} />;
      break;
    case 'text':
      node = (
        <SvgText
          fontSize={el.size ?? 12}
          fontFamily="Nunito_800ExtraBold"
          fontWeight="800"
          textAnchor="middle"
          fill={fill}
        >
          {el.text ?? ''}
        </SvgText>
      );
      break;
  }
  return (
    <G
      opacity={m.o}
      transform={`translate(${m.x.toFixed(2)} ${m.y.toFixed(2)}) rotate(${m.rot.toFixed(1)}) scale(${m.s.toFixed(3)})`}
    >
      {node}
    </G>
  );
}

/**
 * Dibuja una escena de actividad. Con `playing`, se anima en bucle; si no (o con "reducir
 * movimiento" activado), muestra el cuadro `still`, que sirve de ilustración.
 *
 * Con `segment`, muestra solo ese tramo (el de un paso): lo reproduce en bucle a velocidad real,
 * sostiene el último cuadro, se desvanece y vuelve a empezar; quieta, muestra un cuadro del tramo.
 */
export function ActivityScene({
  scene,
  width = 200,
  playing = false,
  label,
  segment,
  onSegmentEnd,
  footer,
}: {
  scene: Scene;
  width?: number;
  playing?: boolean;
  /** Descripción para lectores de pantalla. */
  label: string;
  /** El tramo a mostrar (ver `chaptersFor`). Sin tramo, la vuelta entera. */
  segment?: Chapter | undefined;
  /**
   * Cada vez que el tramo termina una pasada (ya desvanecido: si el padre cambia de tramo en ese
   * momento, el siguiente aparece sin saltos). Recibe la cantidad de pasadas completas.
   */
  onSegmentEnd?: ((passes: number) => void) | undefined;
  /** Debajo del dibujo y fuera de la imagen accesible (la barra de pasos). */
  footer?: ((playhead: Playhead) => ReactNode) | undefined;
}) {
  const reduced = useReducedMotion();
  const moving = playing && !reduced;
  const run = segment ? `${String(segment.from)}-${String(segment.to)}` : 'vuelta';
  const elapsed = useElapsed(moving, `${run}-${String(scene.duration)}`);

  let t = scene.still;
  let opacity = 1;
  let progress = 0;
  let passes = 0;
  if (segment) {
    if (elapsed === null) {
      t = chapterStill(scene, segment);
      progress = (t - segment.from) / (segment.to - segment.from);
    } else {
      ({ t, opacity, progress, passes } = segmentFrame(scene, segment, elapsed));
    }
  } else if (elapsed !== null) {
    t = (elapsed / scene.duration + scene.still) % 1;
  }

  const segmentEnded = useEffectEvent((count: number) => {
    onSegmentEnd?.(count);
  });
  // Al cambiar de tramo, el reloj vuelve a 0 (y `passes` también), así que avisa una vez por pasada.
  useEffect(() => {
    if (passes > 0) segmentEnded(passes);
  }, [passes]);

  const { color, background, surface, ground } = useHues();
  const height = (width * 150) / 200;
  const image = (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width, height }}>
      <Svg width={width} height={height} viewBox="0 0 200 150">
        <Rect x={0} y={0} width={200} height={150} rx={18} fill={background(scene.bg)} />
        {scene.ground === false ? null : (
          <Line
            x1={10}
            y1={131}
            x2={190}
            y2={131}
            stroke={ground}
            strokeWidth={2.5}
            strokeLinecap="round"
            opacity={0.45}
          />
        )}
        <G opacity={opacity}>
          {scene.elements.map((el, i) =>
            el.kind === 'figure' ? (
              <Figure key={i} el={el} t={t} color={color} surface={surface} />
            ) : (
              <Shape key={i} el={el} t={t} color={color} />
            ),
          )}
        </G>
      </Svg>
    </View>
  );
  if (!footer) return image;
  return (
    <View style={{ width }}>
      {image}
      {footer({ progress, passes })}
    </View>
  );
}
