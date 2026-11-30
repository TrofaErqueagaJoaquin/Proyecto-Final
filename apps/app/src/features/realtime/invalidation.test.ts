import {
  CATALOG_KINDS,
  FAMILY_TABLES,
  createInvalidationBatcher,
  isCatalogKind,
  keysForCatalogEvent,
  keysForTable,
  mergeKeys,
} from './invalidation';

const FAM = 'fam-1';

describe('keysForCatalogEvent', () => {
  it('una actividad invalida la lista, el detalle, el plan y el panel', () => {
    expect(keysForCatalogEvent('activity', null)).toEqual([
      ['activities'],
      ['plans'],
      ['admin', 'content'],
    ]);
  });

  it('con familia activa, también su lista "Para hacer"', () => {
    expect(keysForCatalogEvent('activity', FAM)).toEqual([
      ['activities'],
      ['plans'],
      ['admin', 'content'],
      ['family', FAM, 'saved'],
    ]);
  });

  it('una ficha invalida la biblioteca y el panel', () => {
    expect(keysForCatalogEvent('content', FAM)).toEqual([['library'], ['admin', 'content']]);
  });

  it('una fuente invalida solo las listas de fuentes', () => {
    expect(keysForCatalogEvent('source', FAM)).toEqual([
      ['library', 'sources'],
      ['admin', 'sources'],
    ]);
  });

  it('sin tipo (o al reconectarse) invalida todo el catálogo, sin repetidos', () => {
    expect(keysForCatalogEvent(null, null)).toEqual([
      ['activities'],
      ['plans'],
      ['library'],
      ['admin', 'content'],
      ['admin', 'sources'],
    ]);
  });

  it('reconoce solo los tipos de señal conocidos', () => {
    for (const kind of CATALOG_KINDS) expect(isCatalogKind(kind)).toBe(true);
    expect(isCatalogKind('activities')).toBe(false);
    expect(isCatalogKind(undefined)).toBe(false);
    expect(isCatalogKind(3)).toBe(false);
  });
});

describe('keysForTable', () => {
  it('las tablas de familia apuntan solo a la familia activa', () => {
    expect(keysForTable('plan_items', FAM)).toEqual([['plans', FAM]]);
    expect(keysForTable('family_plans', FAM)).toEqual([['plans', FAM]]);
    expect(keysForTable('activity_logs', FAM)).toEqual([
      ['family', FAM, 'logs'],
      ['family', FAM, 'progress'],
      ['plans', FAM],
    ]);
    expect(keysForTable('saved_activities', FAM)).toEqual([['family', FAM, 'saved']]);
    expect(keysForTable('family_members', FAM)).toEqual([['family', FAM, 'members']]);
    expect(keysForTable('follow_up_goals', FAM)).toEqual([['goals', FAM]]);
    expect(keysForTable('goal_progress_entries', FAM)).toEqual([['goals', FAM]]);
  });

  it('sin familia activa, los cambios de familia no invalidan nada', () => {
    for (const table of FAMILY_TABLES) expect(keysForTable(table, null)).toEqual([]);
  });

  it('toda tabla y toda señal escuchada invalida algo', () => {
    for (const table of FAMILY_TABLES) {
      expect(keysForTable(table, FAM).length).toBeGreaterThan(0);
    }
    for (const kind of CATALOG_KINDS) {
      expect(keysForCatalogEvent(kind, null).length).toBeGreaterThan(0);
    }
  });
});

describe('mergeKeys', () => {
  it('saca repetidos y lo que ya cubre un prefijo', () => {
    expect(
      mergeKeys([['plans', FAM], ['family', FAM, 'logs'], ['plans'], ['family', FAM, 'logs']]),
    ).toEqual([['plans'], ['family', FAM, 'logs']]);
  });
});

describe('createInvalidationBatcher', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('agrupa los cambios cercanos en una sola tanda', () => {
    const invalidate = jest.fn();
    const batcher = createInvalidationBatcher(invalidate, 300);
    batcher.push(keysForTable('activity_logs', FAM));
    jest.advanceTimersByTime(200);
    batcher.push(keysForTable('plan_items', FAM));
    jest.advanceTimersByTime(299);
    expect(invalidate).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(invalidate.mock.calls.map(([key]) => key as unknown)).toEqual([
      ['plans', FAM],
      ['family', FAM, 'logs'],
      ['family', FAM, 'progress'],
    ]);
  });

  it('varias señales del catálogo seguidas se juntan en una sola tanda', () => {
    const invalidate = jest.fn();
    const batcher = createInvalidationBatcher(invalidate, 300);
    batcher.push(keysForCatalogEvent('activity', null));
    batcher.push(keysForCatalogEvent('activity', null));
    batcher.push(keysForCatalogEvent('content', null));
    jest.advanceTimersByTime(300);
    expect(invalidate.mock.calls.map(([key]) => key as unknown)).toEqual([
      ['activities'],
      ['plans'],
      ['library'],
      ['admin', 'content'],
    ]);
  });

  it('cancel descarta lo pendiente', () => {
    const invalidate = jest.fn();
    const batcher = createInvalidationBatcher(invalidate, 300);
    batcher.push([['library']]);
    batcher.cancel();
    jest.advanceTimersByTime(1000);
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('no programa nada sin claves', () => {
    const invalidate = jest.fn();
    const batcher = createInvalidationBatcher(invalidate, 300);
    batcher.push([]);
    jest.advanceTimersByTime(1000);
    expect(invalidate).not.toHaveBeenCalled();
  });
});
