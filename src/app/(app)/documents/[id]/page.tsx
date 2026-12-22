"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  History,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDocument } from "@/components/providers/document-provider";
import { DocumentViewerModal } from "@/components/features/courriers/document-viewer-modal";
import { ClassificationTree } from "@/components/documents/classification-tree";
import { DocumentMetadataForm } from "@/components/documents/document-metadata-form";
import {
  classificationPath,
  downloadBlob,
  formatDateHeure,
  statutDocumentaireVariant,
} from "@/components/documents/document-utils";
import {
  CONFIDENTIALITE_LABELS,
  ORIGINE_DOCUMENT_LABELS,
  STATUT_DOCUMENTAIRE_LABELS,
  type DocumentAuditModel,
  type DocumentModel,
} from "@/types/document";

export default function DocumentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const documentId = Number(id);
  const {
    classifications,
    chargerClassifications,
    detailDocument,
    telechargerDocument,
    classerDocument,
    verserDocument,
    archiverDocument,
    auditDocument,
  } = useDocument();

  const [document, setDocument] = useState<DocumentModel | null>(null);
  const [audit, setAudit] = useState<DocumentAuditModel[]>([]);
  const [idClassification, setIdClassification] = useState<number | "">("");
  const [loading, setLoading] = useState(Number.isFinite(documentId));
  const [actionLoading, setActionLoading] = useState(false);
  const [showViewer, setShowViewer] = useState(false);

  const reloadAudit = useCallback(async () => {
    try {
      setAudit(await auditDocument(documentId));
    } catch {
      setAudit([]);
    }
  }, [auditDocument, documentId]);

  useEffect(() => {
    if (!Number.isFinite(documentId)) return;
    (async () => {
      setLoading(true);
      try {
        const [detail] = await Promise.all([
          detailDocument(documentId),
          classifications.length > 0 ? Promise.resolve() : chargerClassifications().catch(() => []),
        ]);
        setDocument(detail);
        setIdClassification(detail.classification?.id ?? "");
      } catch (error: unknown) {
        toast.error(error instanceof Error && error.message ? error.message : "Erreur de chargement du document");
      } finally {
        setLoading(false);
      }
      await reloadAudit();
    })();
  }, [documentId, detailDocument, chargerClassifications, classifications.length, reloadAudit]);

  const handleDownload = async () => {
    if (!document) return;
    try {
      const blob = await telechargerDocument(document.idDocument);
      downloadBlob(blob, document.nomFichier);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur de téléchargement");
    }
  };

  const handleAction = async (action: "classer" | "verser" | "archiver") => {
    if (!document) return;
    if (action === "classer" && idClassification === "") {
      toast.error("Sélectionnez un nœud de classement");
      return;
    }
    setActionLoading(true);
    try {
      const updated = action === "classer"
        ? await classerDocument(document.idDocument, Number(idClassification))
        : action === "verser"
          ? await verserDocument(document.idDocument)
          : await archiverDocument(document.idDocument);
      setDocument(updated);
      toast.success("Action enregistrée");
      await reloadAudit();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de l'action");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-500">
        <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Chargement du document…
      </div>
    );
  }

  if (!document) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-6">
        <Link href="/documents">
          <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-2" /> Retour aux documents</Button>
        </Link>
        <p className="text-sm text-slate-500">Document introuvable.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <Link href="/documents">
            <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-2" /> Retour aux documents</Button>
          </Link>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <FileText className="h-6 w-6 text-blue-600" /> {document.nomFichier}
          </h1>
          <div className="flex flex-wrap gap-2">
            <Badge variant={statutDocumentaireVariant(document.statutDocumentaire)}>
              {STATUT_DOCUMENTAIRE_LABELS[document.statutDocumentaire]}
            </Badge>
            <Badge variant="secondary">{ORIGINE_DOCUMENT_LABELS[document.origine]}</Badge>
            <Badge variant="secondary">{CONFIDENTIALITE_LABELS[document.confidentialite]}</Badge>
            {document.classification && <Badge variant="outline">{document.classification.libelle}</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowViewer(true)}>
            <Eye className="h-4 w-4 mr-1.5" /> Prévisualiser
          </Button>
          <Button size="sm" onClick={handleDownload}>
            <Download className="h-4 w-4 mr-1.5" /> Télécharger
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informations générales</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-400">Ajouté le</dt>
                  <dd className="mt-1 text-slate-700">{formatDateHeure(document.dateAjout)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-400">Format</dt>
                  <dd className="mt-1 text-slate-700">{document.format ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-400">Auteur</dt>
                  <dd className="mt-1 text-slate-700">
                    {document.auteur ? `${document.auteur.prenom ?? ""} ${document.auteur.nom ?? ""}`.trim() || "—" : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-400">Service propriétaire</dt>
                  <dd className="mt-1 text-slate-700">{document.serviceProprietaire?.nom ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-400">Versé le</dt>
                  <dd className="mt-1 text-slate-700">{formatDateHeure(document.dateVersement)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-400">Archivé le</dt>
                  <dd className="mt-1 text-slate-700">{formatDateHeure(document.dateArchivage)}</dd>
                </div>
                {document.description && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs uppercase tracking-wide text-slate-400">Description</dt>
                    <dd className="mt-1 text-slate-700">{document.description}</dd>
                  </div>
                )}
                {document.motsCles && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs uppercase tracking-wide text-slate-400">Mots-clés</dt>
                    <dd className="mt-1 text-slate-700">{document.motsCles}</dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Métadonnées</CardTitle>
            </CardHeader>
            <CardContent>
              <DocumentMetadataForm key={document.idDocument} document={document} onSaved={setDocument} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Classement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="max-h-72 overflow-y-auto rounded-lg border p-2">
                <ClassificationTree
                  nodes={classifications}
                  selectedId={idClassification === "" ? null : Number(idClassification)}
                  onSelect={(node) => setIdClassification(node.id)}
                />
              </div>
              {idClassification !== "" && (
                <p className="text-xs text-slate-500">{classificationPath(classifications, Number(idClassification))}</p>
              )}
              <Button
                size="sm"
                className="w-full"
                disabled={actionLoading || idClassification === ""}
                onClick={() => handleAction("classer")}
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" /> Classer le document
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cycle de vie</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={actionLoading || document.statutDocumentaire === "VERSE"} onClick={() => handleAction("verser")}>
                <CheckCircle2 className="h-4 w-4 mr-1.5" /> Verser
              </Button>
              <Button size="sm" variant="outline" disabled={actionLoading || document.statutDocumentaire === "ARCHIVE"} onClick={() => handleAction("archiver")}>
                <Archive className="h-4 w-4 mr-1.5" /> Archiver
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="h-4 w-4 text-blue-600" /> Historique
              </CardTitle>
            </CardHeader>
            <CardContent>
              {audit.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">Aucune opération enregistrée.</p>
              ) : (
                <div className="space-y-3">
                  {audit.map((entry, index) => (
                    <div key={entry.id ?? `${entry.action}-${entry.dateAction}-${index}`} className="rounded-lg border bg-slate-50 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-blue-700">{entry.action}</span>
                        <span className="text-slate-400">{formatDateHeure(entry.dateAction)}</span>
                      </div>
                      {entry.detail && <p className="mt-1 text-slate-600">{entry.detail}</p>}
                      {entry.acteur && (
                        <p className="mt-1 text-slate-400">
                          Par {`${entry.acteur.prenom ?? ""} ${entry.acteur.nom ?? ""}`.trim() || "utilisateur inconnu"}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {showViewer && (
        <DocumentViewerModal
          idDocument={document.idDocument}
          nomFichier={document.nomFichier}
          format={document.format ?? undefined}
          onClose={() => setShowViewer(false)}
        />
      )}
    </div>
  );
}
