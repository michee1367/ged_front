"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CheckCircle2,
  Download,
  FileText,
  FolderTree,
  Loader2,
  Plus,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDocument } from "@/components/providers/document-provider";
import { useGED } from "@/components/providers/data-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { ClassificationTree } from "@/components/documents/classification-tree";
import { DocumentFilters } from "@/components/documents/document-filters";
import { DocumentUploadDialog } from "@/components/documents/document-upload-dialog";
import {
  downloadBlob,
  formatDateHeure,
  statutDocumentaireVariant,
} from "@/components/documents/document-utils";
import {
  CONFIDENTIALITE_LABELS,
  ORIGINE_DOCUMENT_LABELS,
  STATUT_DOCUMENTAIRE_LABELS,
  type DocumentModel,
  type DocumentQuery,
  type PagedResult,
} from "@/types/document";

type BadgeVariant = "default" | "secondary" | "success" | "warning" | "danger" | "outline";

const EMPTY_FILTERS: DocumentQuery = { perPage: 20 };

const CONFIDENTIALITE_VARIANTS: Record<keyof typeof CONFIDENTIALITE_LABELS, BadgeVariant> = {
  PUBLIC: "secondary",
  INTERNE: "default",
  RESTREINT: "warning",
  CONFIDENTIEL: "danger",
};

export default function DocumentsContent() {
  const {
    classifications,
    chargerClassifications,
    listerDocuments,
    listerAClasser,
    countAClasser,
    telechargerDocument,
  } = useDocument();
  const { services = [] } = useGED();
  const { user } = useAuth();
  const isAdmin = user?.roles?.includes("ADMINISTRATEUR") ?? false;

  const [activeTab, setActiveTab] = useState<"tous" | "a-classer">("tous");
  const [draftFilters, setDraftFilters] = useState<DocumentQuery>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<DocumentQuery>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PagedResult<DocumentModel> | null>(null);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showUpload, setShowUpload] = useState(false);

  const refreshCount = useCallback(async () => {
    try {
      setCount(await countAClasser());
    } catch {
      setCount(0);
    }
  }, [countAClasser]);

  useEffect(() => {
    void chargerClassifications().catch(() => toast.error("Impossible de charger le plan de classement"));
    void (async () => {
      await refreshCount();
    })();
  }, [chargerClassifications, refreshCount]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = activeTab === "a-classer"
        ? await listerAClasser(page, appliedFilters.perPage ?? 20)
        : await listerDocuments({ ...appliedFilters, page });
      setResult(data);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur de chargement des documents");
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, appliedFilters, listerAClasser, listerDocuments]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const applyFilters = () => {
    setAppliedFilters({ ...draftFilters });
    setActiveTab("tous");
    setPage(1);
  };

  const resetFilters = () => {
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setActiveTab("tous");
    setPage(1);
  };

  const handleDownload = async (document: DocumentModel) => {
    try {
      const blob = await telechargerDocument(document.idDocument);
      downloadBlob(blob, document.nomFichier);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur de téléchargement");
    }
  };

  const documents = result?.content ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <FileText className="h-6 w-6 text-blue-600" /> Gestion documentaire
          </h1>
          <p className="text-sm text-slate-500">Recherche, classement et versement des documents de la GED.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <Link href="/admin/classifications">
              <Button variant="outline" size="sm">
                <FolderTree className="h-4 w-4 mr-1.5" /> Plan de classement
              </Button>
            </Link>
          )}
          <Button size="sm" onClick={() => setShowUpload(true)}>
            <Upload className="h-4 w-4 mr-1.5" /> Ajouter un document
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Documents indexés</p>
              <p className="text-2xl font-bold text-slate-900">{result?.totalElements ?? 0}</p>
            </div>
            <FileText className="h-8 w-8 text-blue-100" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">À classer</p>
              <p className="text-2xl font-bold text-amber-600">{count}</p>
            </div>
            <CheckCircle2 className="h-8 w-8 text-amber-100" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[320px_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Plan de classement</CardTitle>
          </CardHeader>
          <CardContent>
            <ClassificationTree
              nodes={classifications}
              selectedId={appliedFilters.idClassification ?? null}
              onSelect={(node) => {
                const next = { ...draftFilters, idClassification: node.id };
                setDraftFilters(next);
                setAppliedFilters(next);
                setActiveTab("tous");
                setPage(1);
              }}
            />
            {appliedFilters.idClassification && (
              <Button
                size="sm"
                variant="ghost"
                className="mt-3 w-full"
                onClick={() => {
                  setDraftFilters((prev) => ({ ...prev, idClassification: undefined }));
                  setAppliedFilters((prev) => ({ ...prev, idClassification: undefined }));
                  setPage(1);
                }}
              >
                Effacer la sélection
              </Button>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Filtres de recherche</CardTitle>
            </CardHeader>
            <CardContent>
              <DocumentFilters
                value={draftFilters}
                classifications={classifications}
                services={services}
                onChange={setDraftFilters}
                onSubmit={applyFilters}
                onReset={resetFilters}
                loading={loading}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle className="text-base">Documents</CardTitle>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
                <Button
                  size="sm"
                  variant={activeTab === "tous" ? "default" : "ghost"}
                  onClick={() => {
                    setActiveTab("tous");
                    setPage(1);
                  }}
                >
                  Tous
                </Button>
                <Button
                  size="sm"
                  variant={activeTab === "a-classer" ? "default" : "ghost"}
                  onClick={() => {
                    setActiveTab("a-classer");
                    setPage(1);
                  }}
                >
                  À classer ({count})
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin" /> Chargement…
                </div>
              ) : documents.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-12 text-slate-500">
                  <Plus className="h-6 w-6" />
                  <p className="text-sm">Aucun document ne correspond à ces critères.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {documents.map((document) => (
                    <div key={document.idDocument} className="rounded-lg border bg-white p-3 transition-colors hover:bg-slate-50">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <Link href={`/documents/${document.idDocument}`} className="text-sm font-semibold text-blue-700 hover:underline">
                            {document.nomFichier}
                          </Link>
                          <p className="text-xs text-slate-400">
                            Ajouté le {formatDateHeure(document.dateAjout)}
                            {document.classification ? ` · ${document.classification.libelle}` : " · Non classé"}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Badge variant={statutDocumentaireVariant(document.statutDocumentaire)}>
                              {STATUT_DOCUMENTAIRE_LABELS[document.statutDocumentaire]}
                            </Badge>
                            <Badge variant="secondary">{ORIGINE_DOCUMENT_LABELS[document.origine]}</Badge>
                            <Badge variant={CONFIDENTIALITE_VARIANTS[document.confidentialite]}>
                              {CONFIDENTIALITE_LABELS[document.confidentialite]}
                            </Badge>
                            {document.typeDocument && <Badge variant="outline">{document.typeDocument}</Badge>}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDownload(document)}
                          aria-label={`Télécharger ${document.nomFichier}`}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm text-slate-500">
                <span>
                  {result ? `${result.totalElements} résultat(s) · page ${result.page}/${Math.max(result.totalPages, 1)}` : "—"}
                </span>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={page <= 1 || loading} onClick={() => setPage((prev) => prev - 1)}>
                    Précédent
                  </Button>
                  <Button size="sm" variant="outline" disabled={result?.isLast || loading} onClick={() => setPage((prev) => prev + 1)}>
                    Suivant
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <DocumentUploadDialog
        open={showUpload}
        onClose={() => setShowUpload(false)}
        onUploaded={() => {
          load();
          refreshCount();
        }}
      />
    </div>
  );
}
