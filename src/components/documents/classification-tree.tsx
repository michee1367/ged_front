"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, FolderTree } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ClassificationNodeModel } from "@/types/document";

interface ClassificationTreeProps {
  nodes: ClassificationNodeModel[];
  selectedId?: number | null;
  onSelect?: (node: ClassificationNodeModel) => void;
  checkable?: boolean;
  checkedIds?: number[];
  onCheckedChange?: (id: number, checked: boolean) => void;
  renderActions?: (node: ClassificationNodeModel) => ReactNode;
  className?: string;
}

export function ClassificationTree({
  nodes,
  selectedId,
  onSelect,
  checkable = false,
  checkedIds = [],
  onCheckedChange,
  renderActions,
  className,
}: ClassificationTreeProps) {
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set(
    nodes.filter((node) => node.idParent == null).map((node) => node.id)
  ));

  const childrenByParent = new Map<number | null, ClassificationNodeModel[]>();
  const ids = new Set(nodes.map((node) => node.id));
  nodes.forEach((node) => {
    const parent = node.idParent != null && ids.has(node.idParent) ? node.idParent : null;
    const liste = childrenByParent.get(parent) ?? [];
    liste.push(node);
    childrenByParent.set(parent, liste);
  });

  const toggle = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderNode = (node: ClassificationNodeModel, depth: number): ReactNode => {
    const children = childrenByParent.get(node.id) ?? [];
    const isExpanded = expanded.has(node.id);
    const isSelected = selectedId === node.id;
    return (
      <div key={node.id}>
        <div
          className={cn(
            "group flex items-center gap-1 rounded-lg px-1 py-1 transition-colors",
            isSelected ? "bg-blue-50" : "hover:bg-slate-50"
          )}
          style={{ paddingLeft: `${depth * 16 + 4}px` }}
        >
          {children.length > 0 ? (
            <button
              type="button"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:text-slate-700"
              onClick={() => toggle(node.id)}
              aria-label={isExpanded ? "Replier" : "Déplier"}
            >
              {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          ) : (
            <span className="h-6 w-6 shrink-0" />
          )}

          {checkable && (
            <input
              type="checkbox"
              className="h-4 w-4 shrink-0 accent-blue-600"
              checked={checkedIds.includes(node.id)}
              onChange={(event) => onCheckedChange?.(node.id, event.target.checked)}
              aria-label={`Sélectionner ${node.libelle}`}
            />
          )}

          <button
            type="button"
            className={cn(
              "flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 text-left text-sm",
              isSelected ? "font-semibold text-blue-700" : "text-slate-700",
              node.actif === false && "opacity-50"
            )}
            onClick={() => onSelect?.(node)}
          >
            <FolderTree className={cn("h-4 w-4 shrink-0", isSelected ? "text-blue-600" : "text-slate-400")} />
            <span className="min-w-0 flex-1 truncate">{node.libelle}</span>
            <span className="shrink-0 text-[10px] uppercase tracking-wide text-slate-400">{node.code}</span>
          </button>

          {renderActions?.(node)}
        </div>
        {isExpanded && children.map((child) => renderNode(child, depth + 1))}
      </div>
    );
  };

  return (
    <div className={cn("space-y-0.5", className)}>
      {(childrenByParent.get(null) ?? []).map((node) => renderNode(node, 0))}
      {nodes.length === 0 && <p className="px-2 py-4 text-center text-xs text-slate-400">Aucun nœud de classement.</p>}
    </div>
  );
}
