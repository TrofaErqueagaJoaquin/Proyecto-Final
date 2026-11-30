import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { ActivityScene, type Playhead } from './ActivityScene';
import type { Scene } from './engine';
import { StepProgress } from './StepProgress';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

describe('StepProgress', () => {
  it('un segmento tocable por paso, con el actual marcado', async () => {
    const onSelect = jest.fn();
    await renderWithProviders(
      <StepProgress total={4} current={1} progress={0.5} onSelect={onSelect} />,
    );
    expect(screen.getByText('Paso 2 de 4')).toBeOnTheScreen();
    expect(screen.getAllByRole('button')).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Paso 2' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Paso 3' })).not.toBeSelected();
    await fireEvent.press(screen.getByRole('button', { name: 'Paso 4' }));
    expect(onSelect).toHaveBeenCalledWith(3);
  });
});

describe('ActivityScene con tramo', () => {
  const scene: Scene = { duration: 4000, still: 0.9, bg: 'mint', elements: [] };

  it('quieta, muestra un cuadro del tramo y la barra debajo', async () => {
    const footer = jest.fn((playhead: Playhead) => (
      <StepProgress total={2} current={0} progress={playhead.progress} onSelect={jest.fn()} />
    ));
    await renderWithProviders(
      <ActivityScene
        scene={scene}
        label="Animación"
        segment={{ from: 0, to: 0.5 }}
        footer={footer}
      />,
    );
    expect(screen.getByRole('image', { name: 'Animación' })).toBeOnTheScreen();
    expect(screen.getByText('Paso 1 de 2')).toBeOnTheScreen();
    // El `still` (0,9) queda fuera del tramo: usa el punto medio, a la mitad de la barra.
    expect(footer).toHaveBeenLastCalledWith({ progress: 0.5, passes: 0 });
  });
});
