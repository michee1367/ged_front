"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, Mail, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCourrier } from "@/components/providers/courrier-provider";
import {
  BANNETTES,
  PRIORITE_LABELS,
  SENS_LABELS,
  STATUT_LABELS,
  type BannetteCompteur,
  type CourrierModel,
  type Priorite,
  type StatutCourrier,
} from "@/types/courrier";

type BadgeVariant = "default" | "secondary" | "success" | "warning" | "danger" | "outline";

const STATUT_VARIANTS: Record<StatutCourrier, BadgeVariant> = {
  BROUILLON: "outline",
  ENREGISTRE: "warning",
  EN_VALIDATION: "warning",
  VALIDE: "default",
  A_TRAITER: "warning",
  EN_TRAITEMENT: "warning",
  A_ENVOYER: "default",
  ENVOYE: "success",
  CLOTURE: "secondary",
  EN_ATTENTE: "danger",
  REJETE: "danger",
};

const PRIORITE_VARIANTS: Record<Priorite, BadgeVariant> = {
  NORMALE: "secondary",
  URGENTE: "warning",
  TRES_URGENTE: "danger",
};

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR");
}

function estEnRetard(courrier: CourrierModel): boolean {
  if (!courrier.echeance) return false;
  if (courrier.statut === "CLOTURE" || courrier.statut === "ENVOYE") return false;
  const echeance = new Date(courrier.echeance);
  return !Number.isNaN(echeance.getTime()) && echeance.getTime() < Date.now();
}

export default function CourriersPage() {
  const router = useRouter();
  const {
    bannettes,
    chargerBannettes,
    listerBannette,
    rechercherCourriers,
  } = useCourrier();

  const [activeBannette, setActiveBannette] = useState("A_VALIDER");
  const [courriers, setCourriers] = useState<CourrierModel[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [inclureSousServices, setInclureSousServices] = useState(false);

  useEffect(() => {
    chargerBannettes(inclureSousServices).catch(() => {
      /* le compteur est secondaire, la liste reste utilisable */
    });
  }, [chargerBannettes, inclureSousServices]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = query
          ? await rechercherCourriers({ q: query, page, perPage: 20, inclureSousServices })
          : await listerBannette(activeBannette, page, 20, inclureSousServices);
        if (cancelled) return;
        setCourriers(data.content ?? []);
        setTotalPages(data.totalPages ?? 0);
        setTotalElements(data.totalElements ?? 0);
      } catch (error) {
        if (cancelled) return;
        toast.error(error instanceof Error ? error.message : "Erreur de chargement des courriers");
        setCourriers([]);
        setTotalPages(0);
        setTotalElements(0);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeBannette, page, query, inclureSousServices, listerBannette, rechercherCourriers]);

  const choisirBannette = (code: string) => {
    setLoading(true);
    setActiveBannette(code);
    setPage(1);
    setSearch("");
    setQuery("");
  };

  const lancerRecherche = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setPage(1);
    setQuery(search.trim());
  };

  const reinitialiserRecherche = () => {
    setLoading(true);
    setSearch("");
    setQuery("");
    setPage(1);
  };

  const changerPage = (cible: number) => {
    setLoading(true);
    setPage(cible);
  };

  const compteurDe = (code: string): number => {
    const found: BannetteCompteur | undefined = bannettes.find((b) => b.code === code);
    return found?.total ?? 0;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Mail className="h-6 w-6 text-blue-600" /> Courriers
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {query ? `${totalElements} résultat(s) pour « ${query} »` : `${totalElements} courrier(s) dans cette bannette`}
          </p>
        </div>
        <Button
          onClick={() => router.push("/courriers/nouveau")}
          className="flex items-center gap-2 self-start bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> Nouveau courrier
        </Button>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
          {BANNETTES.map((bannette) => {
            const active = !query && activeBannette === bannette.code;
            return (
              <button
                key={bannette.code}
                type="button"
                onClick={() => choisirBannette(bannette.code)}
                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                  active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {bannette.label}
                <Badge variant={active ? "default" : "secondary"}>{compteurDe(bannette.code)}</Badge>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full lg:w-auto">
          <label className="flex items-center gap-2 text-sm text-slate-600 select-none">
            <input
              type="checkbox"
              checked={inclureSousServices}
              onChange={(e) => { setLoading(true); setPage(1); setInclureSousServices(e.target.checked); }}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            Afficher les sous-services
          </label>
          <form onSubmit={lancerRecherche} className="flex items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                className="pl-9"
                placeholder="Objet, numéro chrono, référence…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button type="submit" variant="outline">Rechercher</Button>
            {query && (
              <Button type="button" variant="ghost" size="icon" onClick={reinitialiserRecherche} title="Réinitialiser">
                <X className="h-4 w-4" />
              </Button>
            )}
          </form>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {query ? "Résultats de recherche" : BANNETTES.find((b) => b.code === activeBannette)?.label ?? "Courriers"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Chargement…
            </div>
          ) : courriers.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <Mail className="h-10 w-10 mx-auto text-slate-300" />
              <p className="mt-3 text-sm">Aucun courrier à afficher.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-slate-500">
                    <th className="py-2 pr-4 font-medium">Chrono</th>
                    <th className="py-2 pr-4 font-medium">Objet</th>
                    <th className="py-2 pr-4 font-medium">Sens</th>
                    <th className="py-2 pr-4 font-medium">Priorité</th>
                    <th className="py-2 pr-4 font-medium">Date</th>
                    <th className="py-2 pr-4 font-medium">Échéance</th>
                    <th className="py-2 font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {courriers.map((courrier) => (
                    <tr
                      key={courrier.idCourrier}
                      onClick={() => router.push(`/courriers/${courrier.idCourrier}`)}
                      className="border-b border-slate-100 last:border-0 cursor-pointer hover:bg-slate-50"
                    >
                      <td className="py-3 pr-4">
                        <span className="font-mono text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                          {courrier.numeroChrono}
                        </span>
                      </td>
                      <td className="py-3 pr-4 max-w-xs">
                        <span className="line-clamp-1 font-medium text-slate-900">{courrier.objet}</span>
                        <span className="text-xs text-slate-500">{courrier.typeCourrier?.libelle ?? "—"}</span>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{SENS_LABELS[courrier.sens]}</td>
                      <td className="py-3 pr-4">
                        <Badge variant={PRIORITE_VARIANTS[courrier.priorite] ?? "secondary"}>
                          {PRIORITE_LABELS[courrier.priorite] ?? courrier.priorite}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{formatDate(courrier.dateCourrier)}</td>
                      <td className="py-3 pr-4">
                        <span className={estEnRetard(courrier) ? "text-red-600 font-medium flex items-center gap-1" : "text-slate-600"}>
                          {estEnRetard(courrier) && <AlertTriangle className="h-3.5 w-3.5" />}
                          {formatDate(courrier.echeance)}
                        </span>
                      </td>
                      <td className="py-3">
                        <Badge variant={STATUT_VARIANTS[courrier.statut] ?? "outline"}>
                          {STATUT_LABELS[courrier.statut] ?? courrier.statut}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <p className="text-xs text-slate-500">
                Page {page} sur {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => changerPage(Math.max(1, page - 1))}
                >
                  <ChevronLeft className="h-4 w-4" /> Précédent
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => changerPage(Math.min(totalPages, page + 1))}
                >
                  Suivant <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
