import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

/**
 * Red de seguridad de los cambios en vivo (ADR-040) para una lista: se vuelve a pedir al volver a
 * la pantalla (la primera vez no, porque ya la pide la consulta) y con "deslizar para actualizar".
 * Devuelve lo que espera `<Screen refresh>`. `refetch` es el de `useQuery` (no cambia entre
 * renders).
 */
export function useListRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const firstFocus = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void refetch();
    }, [refetch]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refetch().finally(() => {
      setRefreshing(false);
    });
  }, [refetch]);

  return { refreshing, onRefresh };
}
