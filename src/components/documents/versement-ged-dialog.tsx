"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useDocument } from "@/components/providers/document-provider";
import { ClassificationTree } from "./classification-tree";
import { classificationPath, statutDocumentaireVariant } from "./document-utils";
import {
  STATUT_DOCUMENTAIRE_LABELS,
  type StatutDocumentaire,
} from "@/types/document";
import type { DocumentCourrierModel } from "@/types/courrier";

interface VersementGedDialogProps {
  open: boolean;
  courrierId: number;
  documents: DocumentCourrierModel[];
  onClose: () => void;
  onSuccess?: () => void | Promise<void>;
}

export function VersementGedDialog({
  open,
  courrierId,
  documents,
  onClose,
  onSuccess,
}: VersementGedDialogProps) {
  const {
    classifications,
    chargerClassifications,
    suggestionClassementCourrier,
    verserCourrier,
  } = useDocument();
  const [idClassification, setIdClassification] = useState<number | "">("");
  const [checkedIds, setCheckedIds] = useState<number[]>([]);
  const [inclureReponse, setInclureReponse] = useState(false);
  const [inclureAR, setInclureAR] = useState(false);
  const [inclureAnnexes, setInclureAnnexes] = useState(true);
  const [motifSuggestion, setMotifSuggestion] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    void (async () => {
      setCheckedIds(documents.map((document) => document.idDocument));
      try {
        const [nodes, suggestion] = await Promise.all([
          chargerClassifications(),
          suggestionClassementCourrier(courrierId).catch(() => null),
        ]);
        setMotifSuggestion(suggestion?.motif ?? "");
        setIdClassification(suggestion?.idClassification ?? nodes[0]?.id ?? "");
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : "Erreur de chargement des classifications");
      }
    })();
  }, [open, courrierId, documents, chargerClassifications, suggestionClassementCourrier]);

  if (!open) return null;

  const toggleDocument = (id: number, checked: boolean) => {
    setCheckedIds((prev) => (checked ? [...prev, id] : prev.filter((value) => value !== id)));
  };

  const handleVerser = async () => {
    if (idClassification === "") {
      toast.error("Sélectionnez un nœud de classement");
      return;
    }
    if (checkedIds.length === 0 && !inclureReponse && !inclureAR && !inclureAnnexes) {
      toast.error("Sélectionnez au moins un élément à verser");
      return;
    }
    setLoading(true);
    try {
      const result = await verserCourrier(courrierId, {
        idClassification: Number(idClassification),
        documentIds: checkedIds,
        inclureReponse,
        inclureAR,
        inclureAnnexes,
      });
      toast.success(`${result.nbDocumentsVerses} document(s) versé(s) dans la GED`);
      await onSuccess?.();
      onClose();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur de versement");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col space-y-4 overflow-hidden rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <CheckCircle2 className="h-5 w-5 text-blue-600" /> Verser au GED
          </h3>
          <Button size="icon" variant="ghost" onClick={onClose} aria-label="Fermer">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto md:grid-cols-2">
          <div className="space-y-2">
            <Label>Nœud de classement</Label>
            {motifSuggestion && <p className="rounded-lg bg-blue-50 p-2 text-xs text-blue-700">{motifSuggestion}</p>}
            <div className="max-h-80 overflow-y-auto rounded-lg border p-2">
              <ClassificationTree
                nodes={classifications}
                selectedId={idClassification === "" ? null : Number(idClassification)}
                onSelect={(node) => setIdClassification(node.id)}
              />
            </div>
            {idClassification !== "" && (
              <p className="text-xs text-slate-500">
                {classificationPath(classifications, Number(idClassification))}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div className="space-y-2">
              <Label>Pièces jointes</Label>
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border p-2">
                {documents.length === 0 && <p className="py-4 text-center text-xs text-slate-400">Aucune pièce jointe.</p>}
                {documents.map((document) => (
                  <label key={document.idDocument} className="flex items-center gap-2 rounded-lg border p-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-blue-600"
                      checked={checkedIds.includes(document.idDocument)}
                      onChange={(event) => toggleDocument(document.idDocument, event.target.checked)}
                    />
                    <span className="min-w-0 flex-1 truncate">{document.nomFichier}</span>
                    {document.statutDocumentaire && (
                      <Badge variant={statutDocumentaireVariant(document.statutDocumentaire as StatutDocumentaire)}>
                        {STATUT_DOCUMENTAIRE_LABELS[document.statutDocumentaire as StatutDocumentaire]}
                      </Badge>
                    )}
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <Label>Éléments complémentaires</Label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={inclureAnnexes} onChange={(event) => setInclureAnnexes(event.target.checked)} />
                Annexes de la réponse
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={inclureReponse} onChange={(event) => setInclureReponse(event.target.checked)} />
                Projet de réponse
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={inclureAR} onChange={(event) => setInclureAR(event.target.checked)} />
                Accusés de réception
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button onClick={handleVerser} disabled={loading || idClassification === ""}>
            {loading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-1.5" />}
            Verser
          </Button>
        </div>
      </div>
    </div>
  );
}
