import type { BadgeProps } from "@/components/ui/badge";
import type { ClassificationNodeModel, StatutDocumentaire } from "@/types/document";

type BadgeVariant = NonNullable<BadgeProps["variant"]>;

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR");
}

export function formatDateHeure(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR");
}

export function downloadBlob(blob: Blob, nomFichier: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomFichier;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function classificationPath(nodes: ClassificationNodeModel[], id?: number | null): string {
  if (!id) return "";
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const parties: string[] = [];
  let courant = byId.get(id);
  let garde = 0;
  while (courant && garde++ < 30) {
    parties.unshift(courant.libelle);
    courant = courant.idParent ? byId.get(courant.idParent) : undefined;
  }
  return parties.join(" / ");
}

export function classificationOptions(nodes: ClassificationNodeModel[]): { value: number; label: string }[] {
  return nodes
    .filter((node) => node.actif !== false)
    .map((node) => ({ value: node.id, label: classificationPath(nodes, node.id) || node.libelle }))
    .sort((a, b) => a.label.localeCompare(b.label, "fr"));
}

export function statutDocumentaireVariant(statut: StatutDocumentaire): BadgeVariant {
  if (statut === "VERSE") return "success";
  if (statut === "ARCHIVE") return "secondary";
  return "warning";
}
