"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/components/providers/auth-provider";
import { apiGet, apiPut } from "@/lib/api-client";

type Role = string;
type Permission = string;
type RoleRow = { role: Role; permissions: Permission[] };
type MatriceDto = { roles: Role[]; permissions: Permission[]; matrice: RoleRow[] };

const ROLE_LABELS: Record<string, string> = {
  MINISTRE: "Ministre", CABINET: "Cabinet", SECRETAIRE_GENERAL: "Secrétaire général",
  DIRECTEUR: "Directeur", CHEF_DIVISION: "Chef de division", CHEF_BUREAU: "Chef de bureau",
  SECRETAIRE_BUREAU: "Secrétaire de bureau", AGENT: "Agent", ADMINISTRATEUR: "Administrateur", VISIT: "Visiteur",
};

const GROUPS: { label: string; match: (p: string) => boolean }[] = [
  { label: "Courrier", match: (p) => p.startsWith("COURRIER_") },
  { label: "Avis", match: (p) => p.startsWith("AVIS_") },
  { label: "Visa", match: (p) => p.startsWith("VISA_") },
  { label: "Projet réponse", match: (p) => p.startsWith("PROJET_") },
  { label: "Document / GED", match: (p) => p.startsWith("DOCUMENT_") || p === "CLASSIFICATION_GERER" || p.startsWith("AR_") || p === "JOURNAL_LIRE" },
  { label: "Administration", match: (p) => p.startsWith("UTILISATEUR_") || p.startsWith("SERVICE_") || p === "REFERENTIEL_GERER" || p === "DASHBOARD_LIRE" },
];

function labelPerm(p: string) {
  return p.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

export default function PermissionsPage() {
  const { user } = useAuth();
  const isAdmin = user?.roles?.includes("ADMINISTRATEUR") ?? false;
  const [data, setData] = useState<MatriceDto | null>(null);
  const [draft, setDraft] = useState<Record<string, Set<string>>>({});
  const [savingRole, setSavingRole] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("SECRETAIRE_BUREAU");

  const load = async () => {
    try {
      const m = await apiGet<MatriceDto>("/admin/permissions");
      setData(m);
      const d: Record<string, Set<string>> = {};
      for (const row of m.matrice) d[row.role] = new Set(row.permissions);
      setDraft(d);
      if (!m.roles.includes(selectedRole) && m.roles.length) setSelectedRole(m.roles[0]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur de chargement");
    }
  };

  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  const toggle = (role: string, perm: string) => {
    setDraft((prev) => {
      const next = new Set(prev[role] || []);
      if (next.has(perm)) next.delete(perm); else next.add(perm);
      return { ...prev, [role]: next };
    });
  };

  const save = async (role: string) => {
    setSavingRole(role);
    try {
      const perms = Array.from(draft[role] || []);
      const updated = await apiPut<RoleRow>(`/admin/permissions/${role}`, { permissions: perms });
      setDraft((prev) => ({ ...prev, [role]: new Set(updated.permissions) }));
      toast.success(`Permissions mises à jour pour ${ROLE_LABELS[role] || role}. Reconnexion requise pour les utilisateurs concernés.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur de sauvegarde");
    } finally {
      setSavingRole(null);
    }
  };

  const grouped = useMemo(() => {
    if (!data) return [];
    return GROUPS.map((g) => ({ label: g.label, perms: data.permissions.filter(g.match) })).filter((g) => g.perms.length > 0);
  }, [data]);

  if (!isAdmin) {
    return <div className="max-w-3xl mx-auto py-10"><Card><CardContent className="py-10 text-center text-slate-500">Accès réservé à l&apos;administrateur.</CardContent></Card></div>;
  }
  if (!data) return <div className="p-8 text-slate-500">Chargement...</div>;

  const current = draft[selectedRole] || new Set<string>();

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><ShieldCheck className="h-6 w-6 text-blue-600" /> Matrice Rôle / Permissions</h1>
        <p className="text-slate-500 text-sm mt-1">Cochez les permissions par rôle. Les règles métier (responsable/chef, profils lecture seule, confidentialité) restent appliquées. Les utilisateurs doivent se reconnecter pour prendre en compte les changements.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {data.roles.map((r) => (
          <button key={r} onClick={() => setSelectedRole(r)}
            className={`px-3 py-1.5 rounded-lg text-sm border ${selectedRole === r ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}>
            {ROLE_LABELS[r] || r}
            <span className="ml-2 text-xs opacity-75">{(draft[r] || new Set()).size}</span>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">{ROLE_LABELS[selectedRole] || selectedRole}</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Rôle : <Badge variant="secondary">{selectedRole}</Badge></p>
          </div>
          <Button onClick={() => save(selectedRole)} disabled={savingRole === selectedRole} className="gap-2">
            <Save className="h-4 w-4" /> {savingRole === selectedRole ? "Enregistrement..." : "Enregistrer ce rôle"}
          </Button>
        </CardHeader>
        <CardContent className="space-y-5">
          {grouped.map((g) => (
            <div key={g.label}>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{g.label}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {g.perms.map((p) => (
                  <label key={p} className="flex items-center gap-2 text-sm p-2 rounded border border-slate-100 hover:bg-slate-50 cursor-pointer">
                    <input type="checkbox" checked={current.has(p)} onChange={() => toggle(selectedRole, p)} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
                    <span className="text-slate-700">{labelPerm(p)}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
          {selectedRole === "ADMINISTRATEUR" && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">Note : l&apos;administrateur conserve l&apos;accès admin critique (gestion utilisateurs/référentiels) et les écritures métier sont bloquées par règle serveur.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
