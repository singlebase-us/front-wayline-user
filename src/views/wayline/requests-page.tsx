import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { useDataRefresh } from '@/hooks/use-data-refresh';
import { ArrowRight, ChevronDown, ChevronRight, Folder, FolderOpen, FolderPlus, GitCompareArrows, GripVertical, MoreHorizontal, PencilLine, Plus, Search, Trash2, TriangleAlert } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '@/components/wayline/field';
import { PageHeading } from '@/components/wayline/page-heading';
import { StatusMark } from '@/components/wayline/status-mark';
import { useWorkbench } from '@/context/workbench-context';
import { filterRequests } from '@/context/workbench-helpers';
import { formatDateTime, type DeliveryStatus } from '@/domain/workbench';
import { cn } from '@/lib/utils';
import { userFacingError } from '@/lib/api/user-facing-error';

export default function RequestsPage() {
  const { t, i18n } = useTranslation();
  const { currentOrganization, groups, requests, refreshWorkspace, createRequest, createGroup, renameGroup, deleteGroup, moveRequest, reorderGroups } = useWorkbench();
  useEffect(() => { void refreshWorkspace().catch(() => undefined); }, [refreshWorkspace]);
  const refresh = useDataRefresh<HTMLElement>([groups, requests], currentOrganization?.id ?? '');
  const [params, setParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(params.get('create') === '1');
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [createRequestGroupId, setCreateRequestGroupId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [status, setStatus] = useState<DeliveryStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set(
    groups.filter((item) => item.organizationId === currentOrganization?.id).map((item) => item.id),
  ));
  const [movingRequestIds, setMovingRequestIds] = useState<Set<string>>(() => new Set());
  const [dragged, setDragged] = useState<{ type: 'group' | 'request'; id: string } | null>(null);
  const [dropTarget, setDropTarget] = useState<{ groupId: string; position: 'before' | 'inside' | 'after' } | null>(null);
  const navigate = useNavigate();
  const scopedGroups = useMemo(() => groups.filter((item) => item.organizationId === currentOrganization?.id), [currentOrganization?.id, groups]);
  const visible = useMemo(() => {
    if (!currentOrganization) return [];
    return filterRequests(requests, currentOrganization.id, status, 'all').filter((item) => `${item.title} ${item.description}`.toLowerCase().includes(query.toLowerCase()));
  }, [currentOrganization, query, requests, status]);
  useEffect(() => {
    setExpandedGroups((current) => {
      const next = new Set(current);
      for (const group of scopedGroups) next.add(group.id);
      return next;
    });
  }, [scopedGroups]);

  const closeCreate = (open: boolean) => { setCreateOpen(open); if (!open) { setCreateRequestGroupId(null); params.delete('create'); setParams(params, { replace: true }); } };
  const endDrag = () => { setDragged(null); setDropTarget(null); };
  const dropOnGroup = (event: DragEvent, targetGroupId: string, position: 'before' | 'inside' | 'after') => {
    event.preventDefault();
    event.stopPropagation();
    if (!dragged) return;
    if (dragged.type === 'group' && position !== 'inside') {
      reorderGroups(dragged.id, targetGroupId, position);
      endDrag();
      toast.success(t('requests.groupReorderedLocal'));
      return;
    }
    if (dragged.type === 'request') {
      const request = requests.find((item) => item.id === dragged.id);
      if (request && request.taskGroupId !== targetGroupId) {
        const requestId = request.id;
        setExpandedGroups((current) => new Set(current).add(targetGroupId));
        setMovingRequestIds((current) => new Set(current).add(requestId));
        endDrag();
        void moveRequest(requestId, targetGroupId)
          .then(() => toast.success(t('requests.requestMoved')))
          .catch((error: unknown) => toast.error(userFacingError(error, t)))
          .finally(() => setMovingRequestIds((current) => {
            const next = new Set(current);
            next.delete(requestId);
            return next;
          }));
        return;
      }
    }
    endDrag();
  };

  return (
    <div className="wl-page">
      <PageHeading title={t('requests.title')} description={t('requests.description')} action={<div className="wl-page-heading__actions"><Button variant="outline" onClick={() => setCreateGroupOpen(true)}><FolderPlus />{t('requests.newGroup')}</Button><Button className="wl-primary-button" onClick={() => setCreateOpen(true)}><Plus />{t('requests.create')}</Button></div>} />
      <div className="wl-toolbar">
        <div className="wl-search"><Search /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('requests.search')} /></div>
        <div className="wl-segmented" aria-label={t('requests.filterAria')}>
          {(['all', 'planning', 'developing', 'completed'] as const).map((value) => <button key={value} className={cn(status === value && 'is-active')} onClick={() => setStatus(value)}>{value === 'all' ? t('common.all') : t(`status.${value}`)}</button>)}
        </div>
      </div>
      <section ref={refresh} className="wl-request-tree" role="tree" aria-label={t('requests.listAria')} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTarget(null); }}>
        <div className="wl-request-tree__head"><span>{t('requests.treeTitle')}</span><span>{t('requests.columnStatus')}</span><span>{t('requests.columnUpdated')}</span><span /></div>
        {scopedGroups.map((group) => {
          const expanded = expandedGroups.has(group.id);
          const groupRequests = visible.filter((request) => request.taskGroupId === group.id);
          const totalCount = requests.filter((request) => request.organizationId === currentOrganization?.id && request.taskGroupId === group.id).length;
          const groupName = group.isDefault ? t('common.defaultGroup') : t(`mock.groups.${group.id}`, { defaultValue: group.name ?? '' });
          const before = dropTarget?.groupId === group.id && dropTarget.position === 'before';
          const after = dropTarget?.groupId === group.id && dropTarget.position === 'after';
          const inside = dropTarget?.groupId === group.id && dropTarget.position === 'inside';
          return (
            <article key={group.id} className={cn('wl-tree-group', before && 'is-drop-before', after && 'is-drop-after', inside && 'is-drop-inside', dragged?.type === 'group' && dragged.id === group.id && 'is-dragging')} role="treeitem" aria-expanded={expanded}>
              <div
                className="wl-tree-group__header"
                onDragOver={(event) => {
                  event.preventDefault();
                  if (!dragged) return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  const position = dragged.type === 'group' ? (event.clientY < rect.top + rect.height / 2 ? 'before' : 'after') : 'inside';
                  setDropTarget({ groupId: group.id, position });
                }}
                onDrop={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const position = dragged?.type === 'group' ? (event.clientY < rect.top + rect.height / 2 ? 'before' : 'after') : 'inside';
                  dropOnGroup(event, group.id, position);
                }}
              >
                <span
                  className="wl-tree-drag-handle"
                  role="button"
                  tabIndex={0}
                  draggable
                  aria-label={t('requests.dragGroup', { name: groupName })}
                  title={t('requests.dragGroup', { name: groupName })}
                  onClick={(event) => event.stopPropagation()}
                  onDragStart={(event) => { setDragged({ type: 'group', id: group.id }); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', group.id); }}
                  onDragEnd={endDrag}
                ><GripVertical /></span>
                <button type="button" className="wl-tree-group__toggle" onClick={() => setExpandedGroups((current) => { const next = new Set(current); if (next.has(group.id)) next.delete(group.id); else next.add(group.id); return next; })} aria-label={t(expanded ? 'requests.collapseGroup' : 'requests.expandGroup', { name: groupName })}>
                  {expanded ? <ChevronDown /> : <ChevronRight />}{expanded ? <FolderOpen /> : <Folder />}<strong>{groupName}</strong><span>{query || status !== 'all' ? `${groupRequests.length}/${totalCount}` : totalCount}</span>
                </button>
                <span className="wl-tree-group__hint">{t('requests.dropGroupHint')}</span>
                <Button type="button" className="wl-tree-group__action wl-tree-group__add" variant="ghost" size="icon-sm" onClick={() => { setCreateRequestGroupId(group.id); setCreateOpen(true); }} aria-label={t('requests.addRequestToGroup', { name: groupName })} title={t('requests.addRequestToGroup', { name: groupName })}><Plus /></Button>
                <GroupActions group={group} groupName={groupName} onRename={async (name) => { await renameGroup(group.id, name); toast.success(t('requests.groupRenamed')); }} onRequestDelete={() => setDeleteTargetId(group.id)} />
              </div>
              {expanded && <div
                className="wl-tree-group__children"
                role="group"
                onDragOver={(event) => { if (dragged?.type === 'request') { event.preventDefault(); setDropTarget({ groupId: group.id, position: 'inside' }); } }}
                onDrop={(event) => { dropOnGroup(event, group.id, 'inside'); }}
              >
                {groupRequests.map((request) => {
                  const moving = movingRequestIds.has(request.id);
                  return <Link key={request.id} to={`/requests/${request.id}`} className={cn('wl-tree-request', request.openChange && 'has-open-change', dragged?.type === 'request' && dragged.id === request.id && 'is-dragging')} role="treeitem" draggable={false}>
                  <span
                    className="wl-tree-drag-handle"
                    role="button"
                    tabIndex={0}
                    draggable={!moving}
                    aria-disabled={moving}
                    aria-label={t('requests.dragRequest', { name: t(`mock.requests.${request.id}.title`, { defaultValue: request.title }) })}
                    title={t('requests.dragRequest', { name: t(`mock.requests.${request.id}.title`, { defaultValue: request.title }) })}
                    onClick={(event) => { event.preventDefault(); event.stopPropagation(); }}
                    onDragStart={(event) => { if (moving) { event.preventDefault(); return; } setDragged({ type: 'request', id: request.id }); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', request.id); }}
                    onDragEnd={endDrag}
                  ><GripVertical /></span>
                  <span className="wl-tree-request__branch" aria-hidden="true">└</span>
                  <span className="wl-request-cell">
                    <strong>{t(`mock.requests.${request.id}.title`, { defaultValue: request.title })}</strong>
                    <small>{t(`mock.requests.${request.id}.description`, { defaultValue: request.description })}</small>
                    {request.openChange && <span className="wl-request-open-change"><GitCompareArrows />{t(request.openChange.status === 'waiting_review' ? 'requests.approvalWaiting' : 'requests.approvalChangesRequested')}</span>}
                  </span>
                  <StatusMark status={request.status} />
                  <time>{formatDateTime(request.updatedAt, i18n.resolvedLanguage)}</time><ArrowRight />
                </Link>;})}
                {groupRequests.length === 0 && <div className="wl-tree-group__empty">{t(query || status !== 'all' ? 'requests.noMatchingInGroup' : 'requests.emptyGroup')}</div>}
              </div>}
            </article>
          );
        })}
        {scopedGroups.length === 0 && <div className="wl-empty"><span>&gt; NO_TASK_GROUPS</span><h3>{t('requests.emptyTreeTitle')}</h3><p>{t('requests.emptyTreeDescription')}</p></div>}
        <footer className="wl-request-tree__footer">{t('requests.loaded', { count: visible.length })}</footer>
      </section>

      <CreateRequestDialog open={createOpen} onOpenChange={closeCreate} groups={scopedGroups} initialGroupId={createRequestGroupId} onSubmit={async (input) => { const created = await createRequest(input); toast.success(t('requests.created')); closeCreate(false); navigate(`/requests/${created.id}`); }} />
      <CreateGroupDialog open={createGroupOpen} onOpenChange={setCreateGroupOpen} onCreate={async (name) => { await createGroup(name); toast.success(t('requests.groupCreated')); setCreateGroupOpen(false); }} />
      <DeleteGroupDialog groupName={deleteTargetId ? (() => { const group = scopedGroups.find((item) => item.id === deleteTargetId); return group?.isDefault ? t('common.defaultGroup') : t(`mock.groups.${group?.id}`, { defaultValue: group?.name ?? '' }); })() : ''} open={Boolean(deleteTargetId)} onOpenChange={(open) => { if (!open) setDeleteTargetId(null); }} onConfirm={async () => { if (!deleteTargetId) return; await deleteGroup(deleteTargetId); toast.success(t('requests.groupDeleted')); setDeleteTargetId(null); }} />
    </div>
  );
}

function CreateRequestDialog({ open, onOpenChange, groups, initialGroupId, onSubmit }: {
  open: boolean; onOpenChange: (open: boolean) => void; groups: ReturnType<typeof useWorkbench>['groups'];
  initialGroupId: string | null;
  onSubmit: (input: { title: string; description: string; taskGroupId: string }) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskGroupId, setTaskGroupId] = useState(groups.find((item) => item.isDefault)?.id ?? groups[0]?.id ?? '');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  useEffect(() => {
    if (!open) return;
    setTaskGroupId(initialGroupId && groups.some((group) => group.id === initialGroupId) ? initialGroupId : (groups.find((item) => item.isDefault)?.id ?? groups[0]?.id ?? ''));
  }, [groups, initialGroupId, open]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onSubmit({ title, description, taskGroupId });
      setTitle('');
      setDescription('');
    } catch (error) {
      toast.error(userFacingError(error, t));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="wl-dialog-wide"><DialogHeader><DialogTitle>{t('requests.dialogTitle')}</DialogTitle><DialogDescription>{t('requests.dialogDescription')}</DialogDescription></DialogHeader><form onSubmit={submit} className="wl-form-stack" aria-busy={submitting}><Field label={t('requests.fieldTitle')}><Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={255} placeholder={t('requests.titlePlaceholder')} required /></Field><Field label={t('requests.fieldDescription')} hint={t('requests.descriptionHint')}><Textarea rows={7} value={description} onChange={(event) => setDescription(event.target.value)} maxLength={20000} required /></Field><Field label={t('common.taskGroup')}><select className="wl-select" value={taskGroupId} onChange={(event) => setTaskGroupId(event.target.value)}>{groups.map((group) => <option key={group.id} value={group.id}>{group.isDefault ? t('common.defaultGroup') : t(`mock.groups.${group.id}`, { defaultValue: group.name ?? '' })}</option>)}</select></Field><DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>{t('common.cancel')}</Button><Button className="wl-primary-button" type="submit" disabled={submitting}>{t(submitting ? 'requests.submitting' : 'requests.submit')}</Button></DialogFooter></form></DialogContent></Dialog>
  );
}

function CreateGroupDialog({ open, onOpenChange, onCreate }: {
  open: boolean; onOpenChange: (open: boolean) => void; onCreate: (name: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onCreate(name.trim());
      setName('');
    } catch (error) {
      toast.error(userFacingError(error, t));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{t('requests.createGroupTitle')}</DialogTitle><DialogDescription>{t('requests.createGroupDescription')}</DialogDescription></DialogHeader><form className="wl-form-stack" onSubmit={submit} aria-busy={submitting}><Field label={t('requests.groupName')}><Input value={name} onChange={(event) => setName(event.target.value)} maxLength={128} placeholder={t('requests.newGroupPlaceholder')} required autoFocus /></Field><DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>{t('common.cancel')}</Button><Button type="submit" className="wl-primary-button" disabled={!name.trim() || submitting}><FolderPlus />{t(submitting ? 'requests.addingGroup' : 'requests.addGroup')}</Button></DialogFooter></form></DialogContent></Dialog>
  );
}

function GroupActions({ group, groupName, onRename, onRequestDelete }: {
  group: ReturnType<typeof useWorkbench>['groups'][number]; groupName: string;
  onRename: (name: string) => Promise<void>; onRequestDelete: () => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(groupName);
  useEffect(() => { if (open) setName(groupName); }, [groupName, open]);
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger render={<Button type="button" className="wl-tree-group__action" variant="ghost" size="icon-sm" aria-label={t('requests.manageGroup', { name: groupName })} />}><MoreHorizontal /></PopoverTrigger>
    <PopoverContent align="end" className="wl-group-actions">
      <PopoverHeader><PopoverTitle>{groupName}</PopoverTitle><PopoverDescription>{group.isDefault ? t('requests.defaultGroupProtected') : t('requests.groupActionsDescription')}</PopoverDescription></PopoverHeader>
      {!group.isDefault && <form onSubmit={async (event) => { event.preventDefault(); const next = name.trim(); if (!next) return; try { await onRename(next); setOpen(false); } catch (error) { toast.error(userFacingError(error, t)); } }}><label className="wl-field"><span>{t('requests.groupName')}</span><Input value={name} onChange={(event) => setName(event.target.value)} maxLength={128} required /></label><Button type="submit" variant="outline"><PencilLine />{t('requests.renameGroup')}</Button></form>}
      {!group.isDefault && <Button type="button" variant="destructive" onClick={() => { setOpen(false); onRequestDelete(); }}><Trash2 />{t('requests.deleteGroup')}</Button>}
    </PopoverContent>
  </Popover>;
}

function DeleteGroupDialog({ groupName, open, onOpenChange, onConfirm }: { groupName: string; open: boolean; onOpenChange: (open: boolean) => void; onConfirm: () => Promise<void> }) {
  const { t } = useTranslation();
  return <AlertDialog open={open} onOpenChange={onOpenChange}><AlertDialogContent><AlertDialogHeader><AlertDialogMedia><TriangleAlert /></AlertDialogMedia><AlertDialogTitle>{t('requests.deleteGroupTitle')}</AlertDialogTitle><AlertDialogDescription>{t('requests.deleteGroupDescription', { name: groupName })}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={() => { void onConfirm().catch((error: unknown) => toast.error(userFacingError(error, t))); }}>{t('requests.confirmDeleteGroup')}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>;
}

