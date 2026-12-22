"use client";

import { useEffect, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiGetBlob } from "@/lib/api-client";

interface DocumentViewerModalProps {
  idDocument: number;
  nomFichier: string;
  format?: string;
  onClose: () => void;
}

function mimeFromName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".bmp")) return "image/bmp";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "";
}

export function DocumentViewerModal({ idDocument, nomFichier, format, onClose }: DocumentViewerModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [blobMime, setBlobMime] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    (async () => {
      try {
        const blob = await apiGetBlob(`/documents/${idDocument}/download`);
        if (cancelled) return;
        const mime = blob.type || format || mimeFromName(nomFichier) || "";
        //const typedBlob = mime && blob.type !== mime ? new Blob([blob], { type: mime }) : blob;
        
        const serverMime = blob.type && blob.type !== "application/octet-stream" ? blob.type : "";
        const detectedMime = serverMime || mimeFromName(nomFichier) || format || "";

        // Si le nom se termine par .pdf, on force application/pdf
        const finalMime = /\.pdf$/i.test(nomFichier) ? "application/pdf" : detectedMime;

        const typedBlob = finalMime && blob.type !== finalMime 
          ? new Blob([blob], { type: finalMime }) 
          : blob;
        
        objectUrl = URL.createObjectURL(typedBlob);
        setBlobMime(typedBlob.type || mime);
        setBlobUrl(objectUrl);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Erreur de chargement du document");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [idDocument, format, nomFichier]);

  const mime = blobMime || format || mimeFromName(nomFichier) || "";
  const isImage = mime.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(nomFichier);
  const isPdf = mime === "application/pdf" || /\.pdf$/i.test(nomFichier);

  const handleDownload = () => {
    if (!blobUrl) return;
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = nomFichier;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-xl w-full max-w-5xl h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b bg-slate-50 gap-4">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 truncate">{nomFichier}</h3>
            <p className="text-xs text-slate-500">Prévisualisation du document</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {blobUrl && (
              <Button size="sm" variant="outline" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-1.5" /> Télécharger
              </Button>
            )}
            <Button size="icon" variant="ghost" onClick={onClose} title="Fermer">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100 flex items-center justify-center p-4 overflow-auto min-h-0">
          {loading ? (
            <div className="flex items-center gap-2 text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin" /> Chargement du document…
            </div>
          ) : error ? (
            <div className="text-red-600 text-sm bg-white p-4 rounded-xl shadow-xs">{error}</div>
          ) : blobUrl && isPdf ? (
            <iframe src={blobUrl} title={nomFichier} className="w-full h-full rounded-lg border bg-white shadow-xs" />
          ) : blobUrl && isImage ? (
            <img src={blobUrl} alt={nomFichier} className="max-h-full max-w-full object-contain rounded-lg shadow-md bg-white p-2" />
          ) : (
            <div className="text-center space-y-4 bg-white p-8 rounded-xl shadow-xs max-w-md">
              <p className="text-sm text-slate-600">Aperçu non disponible pour ce type de fichier.</p>
              {blobUrl && (
                <Button onClick={handleDownload}>
                  <Download className="h-4 w-4 mr-2" /> Télécharger le fichier
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
