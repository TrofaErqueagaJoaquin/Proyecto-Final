import { useLocalSearchParams } from 'expo-router';

import { DoItNow } from '@/features/hacer/DoItNow';

/**
 * "Hagámoslo ahora": fuera de los grupos (sin encabezado ni barra) para que ocupe toda la
 * pantalla, y sin pedir sesión porque las actividades son públicas. `?item=` es el ítem del plan.
 */
export default function DoItNowScreen() {
  const { slug, item } = useLocalSearchParams<{ slug: string; item?: string }>();
  return <DoItNow key={slug} slug={slug} planItemId={item} />;
}
