import { Link } from 'expo-router';
import {
  BookPlus,
  CircleCheck,
  Clock,
  Eye,
  EyeOff,
  FilePlus,
  ListPlus,
  Pencil,
  Send,
  Trash2,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import {
  useAdminContent,
  useAdminSources,
  useDeleteContent,
  usePermissions,
  usePublishQuestionnaire,
  useSetContentStatus,
  type DeleteResult,
} from '@/features/admin/queries';
import { ActivityScene, sceneFor } from '@/features/animations';
import { useMfaStatus } from '@/features/auth/mfa';
import { BroteEmptyState } from '@/features/brote/Brote';
import { IconBadge } from '@/features/library/IconTile';
import { situationVisual } from '@/features/library/libraryVisuals';
import {
  Badge,
  Banner,
  Button,
  Card,
  ChipGroup,
  ConfirmAction,
  ErrorBanner,
  ErrorScreen,
  ErrorState,
  LoadingScreen,
  Screen,
  Skeleton,
  Text,
  TextField,
} from '@/ui';

const STATUS: Record<string, { label: string; icon: LucideIcon; published?: boolean }> = {
  draft: { label: 'Sin publicar', icon: Pencil },
  in_review: { label: 'Para revisar', icon: Clock },
  published: { label: 'Publicada', icon: CircleCheck, published: true },
  archived: { label: 'Oculta', icon: EyeOff },
  retired: { label: 'Oculta', icon: EyeOff },
};
const TABS = [
  { value: 'activity', label: 'Actividades' },
  { value: 'content', label: 'Fichas' },
  { value: 'source', label: 'Fuentes' },
  { value: 'questionnaire', label: 'Cuestionarios' },
] as const;

const DATE = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long' });
const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Dónde la ven las familias (null si ese tipo no tiene pantalla propia). */
function contentHref(type: string, slug: string): string | null {
  if (type === 'situation_card') return `/situaciones/${slug}`;
  if (type === 'age_stage') return `/etapas/${slug}`;
  return null;
}

type Kind = 'activity' | 'content' | 'source';
type Status = 'published' | 'archived' | 'in_review';

/** Cuánto queda a la vista "Quedó oculta · Deshacer". */
const UNDO_MS = 5000;

interface Row {
  id: string;
  title: string;
  status: string;
  updatedAt: string;
  href: string | null;
  visual: ReactNode;
  /** En la demo sin segundo factor solo se cambia lo cargado desde el panel. */
  canChange: boolean;
  /** Cargada desde el panel: se puede eliminar (lo del repositorio, no). */
  fromPanel: boolean;
  /** Se acaba de eliminar: queda en su lugar con el aviso hasta salir de la pantalla. */
  removed?: boolean;
}

/** Qué pasó al eliminar, dicho en el lugar de la fila (y recordado para mostrar la eliminada). */
interface Outcome {
  result: DeleteResult;
  kind: Kind;
  id: string;
  title: string;
  /** La fila como estaba (actividades y fichas), para dejarla en su lugar si se eliminó. */
  row: Row | null;
}

interface SourceRow {
  id: string;
  citation: string;
  verified: boolean;
  fromPanel: boolean;
  removed: boolean;
}

const OUTCOME_TEXT: Record<DeleteResult, string> = {
  deleted: 'Eliminada. Ya no está en la app.',
  archived:
    'Ya la usó una familia: quedó oculta. No se borra para no romper su historial; las familias ya no la ven.',
  in_use: 'Está citada en una actividad o una ficha: no se puede eliminar.',
};

const DELETE_HELP: Record<Kind, string> = {
  activity:
    'Se borra para siempre. Si una familia ya la usó (la hizo, está en su plan o se la recomendamos), no se borra: queda oculta.',
  content:
    'Se borra para siempre. Si ya se la recomendamos a una familia, no se borra: queda oculta.',
  source: 'Se borra para siempre. Si la cita una actividad o una ficha, no se puede eliminar.',
};

/** "Eliminar" con la pregunta en el mismo lugar. Solo para lo cargado desde el panel. */
function DeleteAction({
  kind,
  busy,
  onDelete,
}: {
  kind: Kind;
  busy: boolean;
  onDelete: () => void;
}) {
  return (
    <ConfirmAction
      inline
      label="Eliminar"
      confirmLabel="Sí, eliminar"
      icon={Trash2}
      description={DELETE_HELP[kind]}
      loading={busy}
      onConfirm={onDelete}
    />
  );
}

/** Una actividad o ficha: dibujo, nombre, estado y sus acciones a la vista. */
function ContentRow({
  row,
  kind,
  canPublish,
  pending,
  deleting,
  outcome,
  justHidden,
  onStatus,
  onDelete,
}: {
  row: Row;
  kind: Kind;
  canPublish: boolean;
  /** El estado que se está guardando para esta fila, si hay uno. */
  pending: string | null;
  deleting: boolean;
  outcome: DeleteResult | undefined;
  /** Se acaba de ocultar: muestra "Quedó oculta" con "Deshacer" unos segundos. */
  justHidden: boolean;
  onStatus: (status: Status) => void;
  onDelete: () => void;
}) {
  const busy = pending !== null;
  const status = row.removed
    ? { label: 'Eliminada', icon: Trash2, published: false }
    : (STATUS[row.status] ?? { label: row.status, icon: Pencil });
  const published = status.published === true;
  const viewHref = published ? row.href : null;

  const header = (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      {row.visual}
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="subheading">{row.title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <Badge tone={published ? 'primary' : 'neutral'} icon={status.icon}>
            {status.label}
          </Badge>
          <Text variant="small" tone="muted">
            {`Actualizada el ${DATE.format(new Date(row.updatedAt))}`}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <Card>
      {viewHref ? (
        <Link href={viewHref as never} asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${row.title}. ${status.label}. Ver en la app`}
            style={{ minHeight: 48 }}
          >
            {header}
          </Pressable>
        </Link>
      ) : (
        header
      )}
      {justHidden ? (
        <Banner
          tone="success"
          icon={EyeOff}
          action={{
            label: 'Deshacer',
            loading: pending === 'published',
            onPress: () => {
              onStatus('published');
            },
          }}
        >
          Quedó oculta. Las familias ya no la ven.
        </Banner>
      ) : null}
      {outcome ? (
        <Banner
          tone={outcome === 'deleted' ? 'success' : 'info'}
          icon={outcome === 'deleted' ? CircleCheck : EyeOff}
        >
          {OUTCOME_TEXT[outcome]}
        </Banner>
      ) : null}
      {row.removed ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {row.canChange && canPublish && !published && !justHidden ? (
            <Button
              label="Publicar"
              variant="secondary"
              icon={Send}
              loading={busy}
              onPress={() => {
                onStatus('published');
              }}
            />
          ) : null}
          {row.canChange && !canPublish && row.status === 'draft' ? (
            <Button
              label="Pedir que la publiquen"
              variant="secondary"
              icon={Send}
              loading={busy}
              onPress={() => {
                onStatus('in_review');
              }}
            />
          ) : null}
          {viewHref ? (
            <Link href={viewHref as never} asChild>
              <Button label="Ver en la app" variant="secondary" icon={Eye} />
            </Link>
          ) : null}
          {row.canChange && canPublish && published ? (
            // Sin pregunta: se oculta en el momento y "Deshacer" la vuelve a publicar.
            <Button
              label="Ocultar"
              variant="secondary"
              icon={EyeOff}
              loading={pending === 'archived'}
              accessibilityHint="Las familias dejan de verla en el momento. Se puede deshacer."
              onPress={() => {
                onStatus('archived');
              }}
            />
          ) : null}
          {row.canChange && canPublish && row.fromPanel ? (
            <DeleteAction kind={kind} busy={deleting} onDelete={onDelete} />
          ) : null}
        </View>
      )}
    </Card>
  );
}

/**
 * Contenidos: cargar actividades, fichas y fuentes nuevas (ADR-036) y publicarlas u ocultarlas.
 * Lo del repositorio lo carga `pnpm content:sync` y no toca lo cargado acá (origin = 'panel').
 */
export default function ContentAdminScreen() {
  const permissions = usePermissions();
  const content = useAdminContent();
  const sources = useAdminSources();
  const mfa = useMfaStatus();
  const setStatus = useSetContentStatus();
  const deleteContent = useDeleteContent();
  const publishVersion = usePublishQuestionnaire();
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('activity');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  // Qué pasó con cada "Eliminar" de esta visita, por id: se muestra en la misma fila.
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  // La fila recién ocultada muestra "Deshacer" unos segundos (después queda "Publicar").
  const [justHiddenId, setJustHiddenId] = useState<string | null>(null);
  useEffect(() => {
    if (justHiddenId === null) return;
    const timer = setTimeout(() => {
      setJustHiddenId(null);
    }, UNDO_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [justHiddenId]);
  const canPublish = permissions.has('content.publish');
  // Sin segundo factor (solo pasa en la demo) se toca únicamente lo cargado en el panel.
  const withoutMfa = mfa.data !== undefined && mfa.data.level !== 'aal2';
  // Cuestionarios y base de conocimiento vienen con el rol de contenidos: no cuentan como "otras
  // secciones" que pidan activar la verificación.
  const otherAdmin = [...permissions].some(
    (p) => !p.startsWith('content.') && p !== 'questionnaires.manage' && p !== 'kb.manage',
  );

  if (content.isPending) return <LoadingScreen />;
  if (content.isError) {
    return <ErrorScreen error={content.error} onRetry={() => void content.refetch()} />;
  }

  const q = normalize(query.trim());
  const matches = (text: string) => q === '' || normalize(text).includes(q);
  const newestFirst = (a: Row, b: Row) => b.updatedAt.localeCompare(a.updatedAt);

  const rows: Row[] =
    tab === 'content'
      ? content.data.content.map((c) => ({
          id: c.id,
          title: c.title,
          status: c.status,
          updatedAt: c.updated_at,
          href: contentHref(c.type, c.slug),
          visual: <IconBadge visual={situationVisual(c.slug, c.title)} size={56} />,
          canChange: !withoutMfa || c.origin === 'panel',
          fromPanel: c.origin === 'panel',
        }))
      : tab === 'activity'
        ? content.data.activities.map((a) => ({
            id: a.id,
            title: a.title,
            status: a.status,
            updatedAt: a.updated_at,
            href: `/actividades/${a.slug}`,
            visual: (
              <View importantForAccessibility="no-hide-descendants" aria-hidden>
                <ActivityScene scene={sceneFor(a.slug)} width={72} label="" />
              </View>
            ),
            canChange: !withoutMfa || a.origin === 'panel',
            fromPanel: a.origin === 'panel',
          }))
        : [];
  const kind: Kind = tab === 'content' ? 'content' : tab === 'source' ? 'source' : 'activity';
  // Lo recién eliminado ya no viene en la lista: queda en su lugar con el aviso "Eliminada".
  const removed = Object.values(outcomes).filter((o) => o.kind === kind && o.result === 'deleted');
  const removedRows: Row[] = removed.flatMap((o) =>
    o.row && !rows.some((r) => r.id === o.row?.id) ? [{ ...o.row, removed: true }] : [],
  );
  const shownRows = [...rows, ...removedRows].filter((r) => matches(r.title)).sort(newestFirst);
  const sourceRows: SourceRow[] = [
    ...(sources.data ?? []).map((s) => ({
      id: s.id,
      citation: s.citation,
      verified: s.verification_status === 'verified',
      fromPanel: s.origin === 'panel',
      removed: false,
    })),
    ...removed
      .filter((o) => !(sources.data ?? []).some((s) => s.id === o.id))
      .map((o) => ({
        id: o.id,
        citation: o.title,
        verified: false,
        fromPanel: true,
        removed: true,
      })),
  ].sort((a, b) => a.citation.localeCompare(b.citation, 'es'));
  const shownSources = sourceRows.filter((s) => matches(s.citation));
  const shownVersions = content.data.versions.filter((v) => matches(v.questionnaires.title));
  const shownCount =
    tab === 'source'
      ? shownSources.length
      : tab === 'questionnaire'
        ? shownVersions.length
        : shownRows.length;

  const changeStatus = (row: Row, status: Status) => {
    setNotice(null);
    // Ocultar no pregunta: la fila cambia en el momento y ofrece "Deshacer" (ADR-040).
    if (status === 'archived') setJustHiddenId(row.id);
    setStatus.mutate(
      { kind: tab === 'activity' ? 'activity' : 'content', id: row.id, status },
      {
        onSuccess: () => {
          // Un aviso viejo de "Eliminar" (por ejemplo, "quedó oculta") ya no vale.
          setOutcomes(({ [row.id]: _old, ...rest }) => rest);
          if (status === 'archived') return;
          setJustHiddenId((current) => (current === row.id ? null : current));
          setNotice(
            status === 'published'
              ? `"${row.title}" ya la ven las familias.`
              : `"${row.title}" quedó para revisar.`,
          );
        },
        onError: () => {
          if (status === 'archived') {
            setJustHiddenId((current) => (current === row.id ? null : current));
          }
        },
      },
    );
  };

  const remove = (target: { id: string; title: string; row: Row | null }) => {
    setNotice(null);
    deleteContent.mutate(
      { kind, id: target.id },
      {
        onSuccess: (result) => {
          setOutcomes((current) => ({ ...current, [target.id]: { ...target, result, kind } }));
        },
      },
    );
  };
  const deletingId = deleteContent.isPending ? deleteContent.variables.id : null;

  return (
    <Screen maxWidth={1000}>
      <Text variant="title">Contenidos</Text>
      {withoutMfa ? (
        <Banner tone="info" title="Demo">
          Lo que publiques acá lo ven las familias.
        </Banner>
      ) : null}
      {withoutMfa && otherAdmin ? (
        <Link href="/perfil" asChild>
          <Button label="Activar la verificación en dos pasos" variant="secondary" />
        </Link>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Link href="/admin/contenidos/nueva-actividad" asChild>
          <Button label="Nueva actividad" icon={ListPlus} />
        </Link>
        <Link href="/admin/contenidos/nueva-ficha" asChild>
          <Button label="Nueva ficha" icon={FilePlus} variant="secondary" />
        </Link>
        <Link href="/admin/contenidos/nueva-fuente" asChild>
          <Button label="Nueva fuente" icon={BookPlus} variant="secondary" />
        </Link>
      </View>
      <ChipGroup
        label="Sección"
        options={TABS}
        value={tab}
        onChange={(next) => {
          setTab(next);
          setNotice(null);
        }}
      />
      <TextField
        label="Buscar"
        value={query}
        onChangeText={setQuery}
        placeholder="Escribí parte del nombre"
        returnKeyType="search"
        accessibilityHint="Filtra la lista mientras escribís"
      />
      {notice ? (
        <Banner tone="success" icon={CircleCheck}>
          {notice}
        </Banner>
      ) : null}
      <ErrorBanner error={setStatus.error ?? deleteContent.error ?? publishVersion.error} />

      {tab === 'source' && sources.isPending ? <Skeleton height={200} /> : null}
      {tab === 'source' && sources.isError ? (
        <ErrorState error={sources.error} onRetry={() => void sources.refetch()} />
      ) : null}
      {tab === 'source' && !sources.isSuccess
        ? null
        : shownCount === 0 &&
          (q === '' ? (
            <BroteEmptyState title="Todavía no hay nada acá" />
          ) : (
            <Text tone="muted">No hay coincidencias.</Text>
          ))}

      {tab === 'source'
        ? shownSources.map((source) => {
            const outcome = outcomes[source.id]?.result;
            return (
              <Card key={source.id}>
                <Text>{source.citation}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {source.removed ? (
                    <Badge icon={Trash2}>Eliminada</Badge>
                  ) : (
                    <Badge
                      tone={source.verified ? 'primary' : 'neutral'}
                      icon={source.verified ? CircleCheck : Clock}
                    >
                      {source.verified ? 'Verificada' : 'Sin verificar'}
                    </Badge>
                  )}
                </View>
                {outcome ? (
                  <Banner
                    tone={outcome === 'deleted' ? 'success' : 'info'}
                    icon={outcome === 'deleted' ? CircleCheck : undefined}
                  >
                    {OUTCOME_TEXT[outcome]}
                  </Banner>
                ) : null}
                {!source.removed && source.fromPanel && canPublish ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    <DeleteAction
                      kind="source"
                      busy={deletingId === source.id}
                      onDelete={() => {
                        remove({ id: source.id, title: source.citation, row: null });
                      }}
                    />
                  </View>
                ) : null}
              </Card>
            );
          })
        : null}
      {tab === 'questionnaire'
        ? shownVersions.map((v) => {
            const status = STATUS[v.status] ?? { label: v.status, icon: Pencil };
            return (
              <Card key={v.id}>
                <Text variant="subheading">{`${v.questionnaires.title} (versión ${String(v.version)})`}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Badge tone={v.status === 'published' ? 'primary' : 'neutral'} icon={status.icon}>
                    {status.label}
                  </Badge>
                </View>
                {v.status === 'draft' && canPublish && !withoutMfa ? (
                  <ConfirmAction
                    label="Publicar esta versión"
                    confirmLabel="Sí, publicar"
                    description="Las familias van a empezar a responder esta versión."
                    loading={publishVersion.isPending}
                    onConfirm={() => {
                      setNotice(null);
                      publishVersion.mutate(v.id, {
                        onSuccess: () => {
                          setNotice(`"${v.questionnaires.title}" quedó publicado.`);
                        },
                      });
                    }}
                  />
                ) : null}
              </Card>
            );
          })
        : null}
      {tab === 'activity' || tab === 'content'
        ? shownRows.map((row) => (
            <ContentRow
              key={row.id}
              row={row}
              kind={kind}
              canPublish={canPublish}
              pending={
                setStatus.isPending && setStatus.variables.id === row.id
                  ? setStatus.variables.status
                  : null
              }
              deleting={deletingId === row.id}
              outcome={outcomes[row.id]?.result}
              justHidden={justHiddenId === row.id && !row.removed}
              onStatus={(status) => {
                changeStatus(row, status);
              }}
              onDelete={() => {
                remove({ id: row.id, title: row.title, row });
              }}
            />
          ))
        : null}
    </Screen>
  );
}
