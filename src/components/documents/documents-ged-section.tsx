"use client";

import { useState } from "react";
import { CheckCircle2, Download, Eye, Loader2, Paperclip, Upload } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCourrier } from "@/components/providers/courrier-provider";
import { VersementGedDialog } from "./versement-ged-dialog";
import { downloadBlob, formatDateHeure, statutDocumentaireVariant } from "./document-utils";
import {
  STATUT_DOCUMENTAIRE_LABELS,
  type StatutDocumentaire,
} from "@/types/document";
import type { DocumentCourrierModel } from "@/types/courrier";

interface DocumentsGedSectionProps {
  courrierId: number;
  documents: DocumentCourrierModel[];
  onRefresh: () => void | Promise<void>;
  onView: (document: DocumentCourrierModel) => void;
}

export function DocumentsGedSection({
  courrierId,
  documents,
  onRefresh,
  onView,
}: DocumentsGedSectionProps) {
  const { joindreDocumentCourrier, telechargerDocumentCourrier } = useCourrier();
  const [titre, setTitre] = useState("");
  const [fichier, setFichier] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [showVersement, setShowVersement] = useState(false);

  const handleUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!fichier) {
      toast.error("Sélectionnez un fichier");
      return;
    }
    setUploadLoading(true);
    try {
      await joindreDocumentCourrier(courrierId, titre.trim() || fichier.name, fichier, "PIECE_JOINTE");
      setTitre("");
      setFichier(null);
      toast.success("Document joint avec succès");
      await onRefresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur d'upload");
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDownload = async (document: DocumentCourrierModel) => {
    try {
      const blob = await telechargerDocumentCourrier(document.idDocument);
      downloadBlob(blob, document.nomFichier);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur de téléchargement");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Joindre une pièce jointe</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`courrier-doc-titre-${courrierId}`}>Titre du document</Label>
                <Input
                  id={`courrier-doc-titre-${courrierId}`}
                  value={titre}
                  onChange={(event) => setTitre(event.target.value)}
                  placeholder="Ex: Note technique signée"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`courrier-doc-fichier-${courrierId}`}>Fichier</Label>
                <Input
                  id={`courrier-doc-fichier-${courrierId}`}
                  type="file"
                  required
                  onChange={(event) => setFichier(event.target.files?.[0] ?? null)}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={uploadLoading}>
                {uploadLoading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Upload className="h-4 w-4 mr-1.5" />}
                Téléverser
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">Pièces jointes attachées</CardTitle>
          <Button size="sm" variant="outline" onClick={() => setShowVersement(true)} disabled={!documents.length}>
            <CheckCircle2 className="h-4 w-4 mr-1.5" /> Verser au GED
          </Button>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-500">Aucune pièce jointe.</p>
          ) : (
            <div className="space-y-2">
              {documents.map((document) => (
                <div key={document.idDocument} className="flex items-center justify-between rounded-lg border bg-white p-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                      <Paperclip className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{document.nomFichier}</span>
                    </p>
                    <p className="text-xs text-slate-400">Ajouté le {formatDateHeure(document.dateAjout)}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {document.statutDocumentaire && (
                        <Badge variant={statutDocumentaireVariant(document.statutDocumentaire as StatutDocumentaire)}>
                          {STATUT_DOCUMENTAIRE_LABELS[document.statutDocumentaire as StatutDocumentaire]}
                        </Badge>
                      )}
                      {document.classification && (
                        <span className="text-xs text-slate-500">{document.classification.libelle}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" variant="outline" onClick={() => onView(document)}>
                      <Eye className="h-4 w-4 mr-1.5" /> Visualiser
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDownload(document)} aria-label="Télécharger">
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <VersementGedDialog
        open={showVersement}
        courrierId={courrierId}
        documents={documents}
        onClose={() => setShowVersement(false)}
        onSuccess={onRefresh}
      />
    </div>
  );
}
