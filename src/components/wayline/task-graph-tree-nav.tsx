import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaskGraphVisualChanges } from '@/domain/task-graph-approval-preview';
import { buildTaskGraphTree, type TaskGraphTreeItem } from '@/domain/task-graph-tree';
import type { TaskGraphVersionPayload } from '@/domain/workbench';
import { cn } from '@/lib/utils';

interface TreeNavProps {
  payload: TaskGraphVersionPayload;
  /** Diff markers for the approval preview; omitted elsewhere. */
  changes?: TaskGraphVisualChanges;
  /** `null` = whole plan. */
  selectedRef: string | null;
  onSelect: (ref: string | null) => void;
}

/**
 * Navigator for a guided task graph: "Whole plan", then every task as a tree rooted
 * at the final goal. Selecting a row zooms the graph (see `TaskGraphViewerCanvas` `guided`).
 */
export function TaskGraphTreeNav({ payload, changes, selectedRef, onSelect }: TreeNavProps) {
  const { t } = useTranslation();
  const tree = useMemo(() => buildTaskGraphTree(payload), [payload]);

  return (
    <nav className="wl-graph-tree" aria-label={t('taskTree.label')}>
      <button type="button" className={cn('wl-graph-tree__row wl-graph-tree__overview', selectedRef === null && 'is-selected')}
        aria-pressed={selectedRef === null} onClick={() => onSelect(null)}>
        <span className="wl-graph-tree__title">{t('taskTree.wholePlan')}</span>
      </button>
      <ul role="tree">
        {tree.map((item) => <TreeRow key={item.node.ref} item={item} depth={0} changes={changes} selectedRef={selectedRef} onSelect={onSelect} />)}
      </ul>
    </nav>
  );
}

function TreeRow({ item, depth, changes, selectedRef, onSelect }: Omit<TreeNavProps, 'payload'> & { item: TaskGraphTreeItem; depth: number }) {
  const { t } = useTranslation();
  const kind = changes?.nodes[item.node.ref]?.kind;
  const selected = item.node.ref === selectedRef;
  return (
    <li role="treeitem" aria-selected={selected} aria-expanded={item.children.length ? true : undefined}>
      <button type="button" className={cn('wl-graph-tree__row', selected && 'is-selected', kind && `is-${kind}`)}
        style={{ paddingLeft: 12 + depth * 16 }} onClick={() => onSelect(item.node.ref)}>
        <span className="wl-graph-tree__title">
          {item.node.type === 'summary' ? `${t('taskTree.finalGoal')}: ` : ''}{item.node.attributes.title || t('taskTree.untitled')}
        </span>
        {kind && <span className="wl-graph-tree__kind">{t(`taskTree.kind.${kind}`)}</span>}
      </button>
      {item.children.length > 0 && (
        <ul role="group">
          {item.children.map((child) => <TreeRow key={child.node.ref} item={child} depth={depth + 1} changes={changes} selectedRef={selectedRef} onSelect={onSelect} />)}
        </ul>
      )}
    </li>
  );
}
