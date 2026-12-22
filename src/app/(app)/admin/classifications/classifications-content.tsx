"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  FolderTree,
  Loader2,
  MoveRight,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useAuth } from "@/components/providers/auth-provider";
import { useDocument } from "@/components/providers/document-provider";
import { useGED } from "@/components/providers/data-provider";
import { ClassificationTree } from "@/components/documents/classification-tree";
import { classificationOptions, classificationPath } from "@/components/documents/document-utils";
import {
  TYPE_CLASSIFICATION_LABELS,
  type ClassificationNodeModel,
  type TypeClassification,
} from "@/types/document";

interface FormState {
  code: string;
  libelle: string;
  type: TypeClassification;
  idService: number | "";
  ordre: number | "";
  actif: boolean;
}

const EMPTY_FORM: FormState = {
  code: "",
  libelle: "",
  type: "SERVICE",
  idService: "",
  ordre: "",
  actif: true,
};

export default function ClassificationsContent() {
  const { user } = useAuth();
  const isAdmin = user?.roles?.includes("ADMINISTRATEUR") ?? false;
  const { classifications, chargerClassifications, creerClassification, modifierClassification, deplacerClassification, desactiverClassification } = useDocument();
  const { services = [] } = useGED();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mode, setMode] = useState<"create" | "edit">("edit");
  const [parentId, setParentId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [moveParentId, setMoveParentId] = useState<number | "">("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    chargerClassifications().catch(() => toast.error("Impossible de charger le plan de classement"));
  }, [isAdmin, chargerClassifications]);

  const selected = classifications.find((node) => node.id === selectedId) ?? null;

  const fillFromNode = useCallback((node: ClassificationNodeModel) => {
    setForm({
      code: node.code ?? "",
      libelle: node.libelle ?? "",
      type: node.type ?? "SERVICE",
      idService: node.idService ?? "",
      ordre: node.ordre ?? "",
      actif: node.actif !== false,
    });
    setMoveParentId(node.idParent ?? "");
  }, []);

  const selectNode = (node: ClassificationNodeModel) => {
    setSelectedId(node.id);
    setMode("edit");
    fillFromNode(node);
  };

  const startCreate = (parent: number | null) => {
    setMode("create");
    setParentId(parent);
    setSelectedId(null);
    setForm(EMPTY_FORM);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.code.trim() || !form.libelle.trim()) {
      toast.error("Le code et le libellé sont obligatoires");
      return;
    }
    setLoading(true);
    try {
      const base = {
        code: form.code.trim(),
        libelle: form.libelle.trim(),
        type: form.type,
        idService: form.idService === "" ? null : Number(form.idService),
        ordre: form.ordre === "" ? undefined : Number(form.ordre),
      };
      if (mode === "create") {
        const node = await creerClassification({ ...base, idParent: parentId });
        setSelectedId(node.id);
        setMode("edit");
        fillFromNode(node);
        toast.success("Nœud créé");
      } else if (selected) {
        await modifierClassification(selected.id, { ...base, actif: form.actif });
        toast.success("Nœud mis à jour");
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur d'enregistrement");
    } finally {
      setLoading(false);
    }
  };

  const handleMove = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      await deplacerClassification(selected.id, { idParent: moveParentId === "" ? null : Number(moveParentId) });
      toast.success("Nœud déplacé");
      setSelectedId(null);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur de déplacement");
    } finally {
      setLoading(false);
    }
  };

  const handleDesactiver = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      await desactiverClassification(selected.id);
      toast.success("Nœud désactivé");
      setSelectedId(null);
      setMode("edit");
      setForm(EMPTY_FORM);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erreur de désactivation");
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <ShieldAlert className="h-8 w-8 text-amber-500" />
            <h1 className="text-lg font-bold text-slate-900">Accès réservé aux administrateurs</h1>
            <p className="text-sm text-slate-500">La gestion du plan de classement nécessite le rôle ADMINISTRATEUR.</p>
            <Link href="/documents">
              <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-1.5" /> Retour aux documents</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const excludedIds = new Set<number>();
  if (selected) {
    excludedIds.add(selected.id);
    let changed = true;
    while (changed) {
      changed = false;
      classifications.forEach((node) => {
        if (node.idParent != null && excludedIds.has(node.idParent) && !excludedIds.has(node.id)) {
          excludedIds.add(node.id);
          changed = true;
        }
      });
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <FolderTree className="h-6 w-6 text-blue-600" /> Plan de classement
          </h1>
          <p className="text-sm text-slate-500">Créez et organisez l&apos;arborescence documentaire de la GED.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => startCreate(null)}>
            <Plus className="h-4 w-4 mr-1.5" /> Nœud racine
          </Button>
          <Button size="sm" onClick={() => startCreate(selected?.id ?? null)}>
            <Plus className="h-4 w-4 mr-1.5" /> Sous-nœud
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[380px_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Arborescence</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-[65vh] overflow-y-auto rounded-lg border p-2">
              <ClassificationTree
                nodes={classifications}
                selectedId={selectedId}
                onSelect={selectNode}
                renderActions={(node) => (
                  <Badge variant={node.actif === false ? "secondary" : "success"}>
                    {node.actif === false ? "Inactif" : "Actif"}
                  </Badge>
                )}
              />
            </div>
            {selected && (
              <p className="mt-3 break-words text-xs text-slate-500">
                {classificationPath(classifications, selected.id)}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {mode === "create" ? "Nouveau nœud" : selected ? `Modifier ${selected.libelle}` : "Modifier un nœud"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                {mode === "create" && (
                  <div className="rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
                    Parent : {parentId ? classificationPath(classifications, parentId) : "Racine"}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="classification-code">Code</Label>
                    <Input
                      id="classification-code"
                      value={form.code}
                      onChange={(event) => setForm((prev) => ({ ...prev, code: event.target.value }))}
                      placeholder="Ex: DIR-RH"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="classification-libelle">Libellé</Label>
                    <Input
                      id="classification-libelle"
                      value={form.libelle}
                      onChange={(event) => setForm((prev) => ({ ...prev, libelle: event.target.value }))}
                      placeholder="Ex: Ressources humaines"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="classification-type">Type</Label>
                    <Select
                      id="classification-type"
                      value={form.type}
                      onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value as TypeClassification }))}
                    >
                      {Object.entries(TYPE_CLASSIFICATION_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="classification-service">Service associé</Label>
                    <Select
                      id="classification-service"
                      value={form.idService}
                      onChange={(event) => setForm((prev) => ({ ...prev, idService: event.target.value ? Number(event.target.value) : "" }))}
                    >
                      <option value="">Aucun</option>
                      {services.map((service) => (
                        <option key={service.idService} value={service.idService}>{service.nom ?? `Service ${service.idService}`}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="classification-ordre">Ordre</Label>
                    <Input
                      id="classification-ordre"
                      type="number"
                      min={0}
                      value={form.ordre}
                      onChange={(event) => setForm((prev) => ({ ...prev, ordre: event.target.value === "" ? "" : Number(event.target.value) }))}
                    />
                  </div>
                  {mode === "edit" && (
                    <label className="flex items-end gap-2 pb-2 text-sm text-slate-600">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-blue-600"
                        checked={form.actif}
                        onChange={(event) => setForm((prev) => ({ ...prev, actif: event.target.checked }))}
                      />
                      Nœud actif
                    </label>
                  )}
                </div>
                <div className="flex justify-end gap-2 border-t pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => (selected ? selectNode(selected) : startCreate(parentId))}
                  >
                    Annuler
                  </Button>
                  <Button type="submit" disabled={loading || (mode === "edit" && !selected)}>
                    {loading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
                    Enregistrer
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Déplacer un nœud</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="classification-deplacement">Nouveau parent</Label>
                <Select
                  id="classification-deplacement"
                  value={moveParentId}
                  disabled={!selected}
                  onChange={(event) => setMoveParentId(event.target.value ? Number(event.target.value) : "")}
                >
                  <option value="">Racine</option>
                  {classificationOptions(classifications)
                    .filter((option) => !excludedIds.has(option.value))
                    .map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                </Select>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!selected || loading} onClick={handleMove}>
                  <MoveRight className="h-4 w-4 mr-1.5" /> Déplacer
                </Button>
                <Button size="sm" variant="destructive" disabled={!selected || loading} onClick={handleDesactiver}>
                  <Trash2 className="h-4 w-4 mr-1.5" /> Désactiver
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
