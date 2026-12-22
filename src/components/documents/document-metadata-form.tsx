"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useDocument } from "@/components/providers/document-provider";
import {
  CONFIDENTIALITE_LABELS,
  type Confidentialite,
  type DocumentModel,
} from "@/types/document";

interface DocumentMetadataFormProps {
  document: DocumentModel;
  onSaved?: (document: DocumentModel) => void;
}

export function DocumentMetadataForm({ document, onSaved }: DocumentMetadataFormProps) {
  const { modifierMetadonnees } = useDocument();
  const [titre, setTitre] = useState(document.nomFichier ?? "");
  const [description, setDescription] = useState(document.description ?? "");
  const [motsCles, setMotsCles] = useState(document.motsCles ?? "");
  const [confidentialite, setConfidentialite] = useState<Confidentialite>(document.confidentialite ?? "INTERNE");
  const [typeDocument, setTypeDocument] = useState(document.typeDocument ?? "");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!titre.trim()) {
      toast.error("Le titre est obligatoire");
      return;
    }
    setLoading(true);
    try {
      const updated = await modifierMetadonnees(document.idDocument, {
        titre: titre.trim(),
        description: description.trim() || undefined,
        motsCles: motsCles.trim() || undefined,
        confidentialite,
        typeDocument: typeDocument.trim() || undefined,
      });
      toast.success("Métadonnées mises à jour");
      onSaved?.(updated);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur de mise à jour");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="metadata-titre">Titre</Label>
          <Input id="metadata-titre" value={titre} onChange={(event) => setTitre(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="metadata-type">Type de document</Label>
          <Input id="metadata-type" value={typeDocument} onChange={(event) => setTypeDocument(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="metadata-confidentialite">Confidentialité</Label>
          <Select
            id="metadata-confidentialite"
            value={confidentialite}
            onChange={(event) => setConfidentialite(event.target.value as Confidentialite)}
          >
            {Object.entries(CONFIDENTIALITE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="metadata-mots-cles">Mots-clés</Label>
          <Input id="metadata-mots-cles" value={motsCles} onChange={(event) => setMotsCles(event.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="metadata-description">Description</Label>
        <Textarea
          id="metadata-description"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
          Enregistrer
        </Button>
      </div>
    </form>
  );
}
