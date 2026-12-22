"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { apiGet, apiPut } from "@/lib/api-client";

type Me = {
  nom?: string; postNom?: string; prenom?: string; phoneNumber?: string; email?: string;
};

export default function ProfilPage() {
  const { user, token } = useAuth();
  const [form, setForm] = useState<Me>({});
  const [motDePasse, setMotDePasse] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    apiGet<Me>("/utilisateurs/me").then((me) => {
      setForm({ nom: me.nom || "", postNom: me.postNom || "", prenom: me.prenom || "", phoneNumber: me.phoneNumber || "", email: me.email || "" });
    }).catch((e) => toast.error(e instanceof Error ? e.message : "Erreur de chargement du profil"));
  }, [token]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await apiPut<Me>("/utilisateurs/me", { ...form, motDePasse: motDePasse || undefined });
      const stored = localStorage.getItem("auth_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        localStorage.setItem("auth_user", JSON.stringify({ ...parsed, ...updated }));
      }
      setMotDePasse("");
      toast.success("Profil mis à jour");
      window.location.reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur de mise à jour");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mon profil</h1>
        <p className="text-slate-500 text-sm mt-1">Modifiez vos informations personnelles et votre mot de passe.</p>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Informations personnelles</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>Prénom</Label><Input value={form.prenom || ""} onChange={(e) => setForm({ ...form, prenom: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Nom</Label><Input value={form.nom || ""} onChange={(e) => setForm({ ...form, nom: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Post-nom</Label><Input value={form.postNom || ""} onChange={(e) => setForm({ ...form, postNom: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Téléphone</Label><Input value={form.phoneNumber || ""} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} /></div>
              <div className="space-y-1.5 md:col-span-2"><Label>Email</Label><Input type="email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="space-y-1.5 md:col-span-2"><Label>Nouveau mot de passe (laisser vide pour ne pas changer)</Label><Input type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} /></div>
            </div>
            <div className="text-xs text-slate-500">Rôle/service: gérés par l&apos;administrateur. {user?.service?.nom ? `Service: ${user.service.nom}.` : ""}</div>
            <Button type="submit" disabled={saving}>{saving ? "Enregistrement..." : "Enregistrer"}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
