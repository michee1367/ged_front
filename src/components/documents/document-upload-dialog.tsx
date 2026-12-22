"use client";

import { useEffect, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useDocument } from "@/components/providers/document-provider";
import { classificationOptions } from "./document-utils";
import {
  CONFIDENTIALITE_LABELS,
  type Confidentialite,
  type DocumentModel,
} from "@/types/document";

interface DocumentUploadDialogProps {
  open: boolean;
  onClose: () => void;
  onUploaded?: (document: DocumentModel) => void;
}

export function DocumentUploadDialog({ open, onClose, onUploaded }: DocumentUploadDialogProps) {
  const { classifications, chargerClassifications, ajouterDocument } = useDocument();
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [motsCles, setMotsCles] = useState("");
  const [confidentialite, setConfidentialite] = useState<Confidentialite>("INTERNE");
  const [idClassification, setIdClassification] = useState<number | "">("");
  const [typeDocument, setTypeDocument] = useState("");
  const [fichier, setFichier] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || classifications.length > 0) return;
    chargerClassifications().catch(() => toast.error("Impossible de charger les classifications"));
  }, [open, classifications.length, chargerClassifications]);

  if (!open) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!fichier) {
      toast.error("Sélectionnez un fichier");
      return;
    }
    setLoading(true);
    try {
      const document = await ajouterDocument({
        titre: titre.trim() || fichier.name,
        fichier,
        description: description.trim() || undefined,
        motsCles: motsCles.trim() || undefined,
        confidentialite,
        idClassification: idClassification === "" ? undefined : Number(idClassification),
        typeDocument: typeDocument.trim() || undefined,
      });
      toast.success("Document ajouté à la GED");
      setTitre("");
      setDescription("");
      setMotsCles("");
      setTypeDocument("");
      setFichier(null);
      setIdClassification("");
      onUploaded?.(document);
      onClose();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de l'ajout du document");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Upload className="h-5 w-5 text-blue-600" /> Ajouter un document
          </h3>
          <Button size="icon" variant="ghost" onClick={onClose} aria-label="Fermer">
            <X className="h-5 w-5" />
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="upload-titre">Titre</Label>
              <Input
                id="upload-titre"
                value={titre}
                onChange={(event) => setTitre(event.target.value)}
                placeholder="Ex: Note de service 2026"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-fichier">Fichier</Label>
              <Input
                id="upload-fichier"
                type="file"
                required
                onChange={(event) => setFichier(event.target.files?.[0] ?? null)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-confidentialite">Confidentialité</Label>
              <Select
                id="upload-confidentialite"
                value={confidentialite}
                onChange={(event) => setConfidentialite(event.target.value as Confidentialite)}
              >
                {Object.entries(CONFIDENTIALITE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-classification">Classification</Label>
              <Select
                id="upload-classification"
                value={idClassification}
                onChange={(event) => setIdClassification(event.target.value ? Number(event.target.value) : "")}
              >
                <option value="">— Non classé —</option>
                {classificationOptions(classifications).map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-type">Type de document</Label>
              <Input
                id="upload-type"
                value={typeDocument}
                onChange={(event) => setTypeDocument(event.target.value)}
                placeholder="Ex: ARRETE, NOTE…"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-mots-cles">Mots-clés</Label>
              <Input
                id="upload-mots-cles"
                value={motsCles}
                onChange={(event) => setMotsCles(event.target.value)}
                placeholder="budget, recrutement…"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="upload-description">Description</Label>
            <Textarea
              id="upload-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Upload className="h-4 w-4 mr-1.5" />}
              Ajouter
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
