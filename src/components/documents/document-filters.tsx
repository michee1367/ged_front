"use client";

import { Loader2, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { classificationOptions } from "./document-utils";
import {
  CONFIDENTIALITE_LABELS,
  ORIGINE_DOCUMENT_LABELS,
  STATUT_DOCUMENTAIRE_LABELS,
  type ClassificationNodeModel,
  type Confidentialite,
  type DocumentQuery,
  type OrigineDocument,
  type ServiceBrefModel,
  type StatutDocumentaire,
} from "@/types/document";

interface DocumentFiltersProps {
  value: DocumentQuery;
  classifications: ClassificationNodeModel[];
  services?: ServiceBrefModel[];
  onChange: (value: DocumentQuery) => void;
  onSubmit: () => void;
  onReset: () => void;
  loading?: boolean;
}

export function DocumentFilters({
  value,
  classifications,
  services = [],
  onChange,
  onSubmit,
  onReset,
  loading = false,
}: DocumentFiltersProps) {
  const set = (patch: Partial<DocumentQuery>) => onChange({ ...value, ...patch });

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1.5 xl:col-span-2">
          <Label htmlFor="document-q">Recherche</Label>
          <Input
            id="document-q"
            value={value.q ?? ""}
            onChange={(event) => set({ q: event.target.value })}
            placeholder="Nom, description, mots-clés…"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="document-origine">Origine</Label>
          <Select
            id="document-origine"
            value={value.origine ?? ""}
            onChange={(event) => set({ origine: event.target.value ? event.target.value as OrigineDocument : undefined })}
          >
            <option value="">Toutes</option>
            {Object.entries(ORIGINE_DOCUMENT_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="document-statut">Statut</Label>
          <Select
            id="document-statut"
            value={value.statut ?? ""}
            onChange={(event) => set({ statut: event.target.value ? event.target.value as StatutDocumentaire : undefined })}
          >
            <option value="">Tous</option>
            {Object.entries(STATUT_DOCUMENTAIRE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="document-confidentialite">Confidentialité</Label>
          <Select
            id="document-confidentialite"
            value={value.confidentialite ?? ""}
            onChange={(event) => set({ confidentialite: event.target.value ? event.target.value as Confidentialite : undefined })}
          >
            <option value="">Toutes</option>
            {Object.entries(CONFIDENTIALITE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="document-classification">Classification</Label>
          <Select
            id="document-classification"
            value={value.idClassification ?? ""}
            onChange={(event) => set({ idClassification: event.target.value ? Number(event.target.value) : undefined })}
          >
            <option value="">Toutes les classifications</option>
            {classificationOptions(classifications).map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="document-service">Service propriétaire</Label>
          <Select
            id="document-service"
            value={value.idServiceProprietaire ?? ""}
            onChange={(event) => set({ idServiceProprietaire: event.target.value ? Number(event.target.value) : undefined })}
          >
            <option value="">Tous les services</option>
            {services.map((service) => (
              <option key={service.idService} value={service.idService}>{service.nom ?? `Service ${service.idService}`}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="document-date-debut">Du</Label>
          <Input
            id="document-date-debut"
            type="date"
            value={value.dateDebut ?? ""}
            onChange={(event) => set({ dateDebut: event.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="document-date-fin">Au</Label>
          <Input
            id="document-date-fin"
            type="date"
            value={value.dateFin ?? ""}
            onChange={(event) => set({ dateFin: event.target.value })}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            className="h-4 w-4 accent-blue-600"
            checked={value.nonClasse ?? false}
            onChange={(event) => set({ nonClasse: event.target.checked })}
          />
          Non classés uniquement
        </label>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onReset}>
            <RotateCcw className="h-4 w-4 mr-1.5" /> Réinitialiser
          </Button>
          <Button type="submit" size="sm" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Search className="h-4 w-4 mr-1.5" />}
            Rechercher
          </Button>
        </div>
      </div>
    </form>
  );
}
