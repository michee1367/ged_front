"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Mail, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/components/providers/auth-provider";
import { useCourrier } from "@/components/providers/courrier-provider";
import { useGED } from "@/components/providers/data-provider";
import type { ClassificationNodeModel } from "@/types/courrier";
import {
  CONFIDENTIALITE_LABELS,
  PRIORITE_LABELS,
  SENS_LABELS,
  TYPE_CONTACT_LABELS,
  nomAffichageContact,
  type Confidentialite,
  type Priorite,
  type SensCourrier,
  type TypeContact,
} from "@/types/courrier";

export default function NouveauCourrierPage() {
  const router = useRouter();
  const { types, contacts, chargerReferentiels, creerCourrier, creerContact, listerClassificationsGed } = useCourrier();
  const { utilisateurs } = useGED();
  const { user } = useAuth();

  const today = new Date().toISOString().split("T")[0];

  const [sens, setSens] = useState<SensCourrier>("ENTRANT");
  const [objet, setObjet] = useState("");
  const [idType, setIdType] = useState("");
  const [idExpediteur, setIdExpediteur] = useState("");
  const [idDestinataire, setIdDestinataire] = useState("");
  const [dateCourrier, setDateCourrier] = useState(today);
  const [echeance, setEcheance] = useState("");
  const [priorite, setPriorite] = useState<Priorite>("NORMALE");
  const [confidentialite, setConfidentialite] = useState<Confidentialite>("INTERNE");
  const [referenceExterne, setReferenceExterne] = useState("");
  const [idVisiteurExterne, setIdVisiteurExterne] = useState("");
  const [idAgentResponsable, setIdAgentResponsable] = useState("");
  const [idClassification, setIdClassification] = useState("");
  const [classifications, setClassifications] = useState<ClassificationNodeModel[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [contactNom, setContactNom] = useState("");
  const [contactOrganisation, setContactOrganisation] = useState("");
  const [contactTelephone, setContactTelephone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactType, setContactType] = useState<TypeContact>("PERSONNE_PHYSIQUE");
  const [creatingContact, setCreatingContact] = useState(false);

  function autoClassification(nodes: ClassificationNodeModel[], value: SensCourrier): string | undefined {
    const codeSens = value === "SORTANT" ? "COURRIERS_SORTANTS" : value === "INTERNE" ? "INTERNES" : "COURRIERS_ENTRANTS";
    const prefix = value === "SORTANT" ? "SORTANTS_" : value === "INTERNE" ? "INTERNES_" : "ENTRANTS_";
    const noeudSens = nodes.find((n) => n.actif !== false && n.code === codeSens);
    if (!noeudSens?.id) return undefined;
    const annee = String(new Date().getFullYear());
    const noeudAnnee = nodes.find((n) =>
      n.actif !== false
      && n.type === "ANNEE"
      && n.idParent === noeudSens.id
      && (n.code === annee || n.code === prefix + annee)
    );
    return String((noeudAnnee ?? noeudSens).id);
  }

  useEffect(() => {
    chargerReferentiels().catch((error) => {
      toast.error(error instanceof Error ? error.message : "Erreur de chargement des référentiels");
    });
    listerClassificationsGed().then((nodes) => {
      setClassifications(nodes ?? []);
      const auto = autoClassification(nodes ?? [], sens);
      if (auto) setIdClassification(auto);
    }).catch(() => {});
  }, [chargerReferentiels, listerClassificationsGed, sens]);

  const typesDuSens = useMemo(
    () => types.filter((type) => !type.sens || type.sens === sens),
    [types, sens]
  );

  const visiteurs = useMemo(
    () => utilisateurs.filter((u) => u.actif !== false && u.roles?.includes("VISIT")),
    [utilisateurs]
  );

  const responsables = useMemo(
    () => utilisateurs.filter((u) =>
      u.actif !== false
      && u.service?.idService === user?.service?.idService
      && !u.roles?.includes("VISIT")
    ),
    [utilisateurs, user]
  );

  useEffect(() => {
    if (!idAgentResponsable && user?.idUtilisateur && responsables.some((u) => u.idUtilisateur === user.idUtilisateur)) {
      setIdAgentResponsable(String(user.idUtilisateur));
    }
  }, [idAgentResponsable, responsables, user]);

  const changerSens = (value: SensCourrier) => {
    setSens(value);
    setIdType("");
    if (value !== "ENTRANT") setIdVisiteurExterne("");
    setIdClassification(autoClassification(classifications, value) ?? "");
  };

  const ajouterContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactNom.trim()) {
      toast.error("Le nom du contact est obligatoire");
      return;
    }
    setCreatingContact(true);
    try {
      const contact = await creerContact({
        nom: contactNom.trim(),
        organisation: contactOrganisation.trim() || null,
        email: contactEmail.trim() || null,
        telephone: contactTelephone.trim() || null,
        typeContact: contactType,
        actif: true,
      });
      if (sens === "SORTANT") {
        setIdDestinataire(String(contact.idContact));
      } else {
        setIdExpediteur(String(contact.idContact));
      }
      setContactNom("");
      setContactOrganisation("");
      setContactTelephone("");
      setContactEmail("");
      toast.success("Contact ajouté et sélectionné");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de la création du contact");
    } finally {
      setCreatingContact(false);
    }
  };

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!objet.trim()) {
      toast.error("L'objet du courrier est obligatoire");
      return;
    }
    if (!idType) {
      toast.error("Veuillez sélectionner un type de courrier");
      return;
    }
    if (!idAgentResponsable) {
      toast.error("Sélectionnez l'agent responsable du courrier");
      return;
    }
    setSubmitting(true);
    try {
      const saved = await creerCourrier({
        sens,
        objet: objet.trim(),
        idTypeCourrier: Number(idType),
        idExpediteur: idExpediteur ? Number(idExpediteur) : null,
        idDestinataire: idDestinataire ? Number(idDestinataire) : null,
        dateCourrier: dateCourrier || null,
        echeance: echeance || null,
        priorite,
        confidentialite,
        referenceExterne: referenceExterne.trim() || null,
        idVisiteurExterne: sens === "ENTRANT" && idVisiteurExterne ? Number(idVisiteurExterne) : null,
        idClassification: idClassification ? Number(idClassification) : null,
        idAgentResponsable: Number(idAgentResponsable),
      });
      toast.success(`Courrier ${saved.numeroChrono} enregistré`);
      router.push(`/courriers/${saved.idCourrier}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de l'enregistrement");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" title="Retour" onClick={() => router.push("/courriers")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Mail className="h-6 w-6 text-blue-600" /> Nouveau courrier
          </h1>
          <p className="text-slate-500 text-sm mt-1">Indexez un courrier entrant, sortant ou interne.</p>
        </div>
      </div>

      <form onSubmit={soumettre} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Informations du courrier</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="sens">Sens</Label>
              <Select
                id="sens"
                value={sens}
                onChange={(e) => changerSens(e.target.value as SensCourrier)}
              >
                {(Object.keys(SENS_LABELS) as SensCourrier[]).map((key) => (
                  <option key={key} value={key}>{SENS_LABELS[key]}</option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="type">Type de courrier</Label>
              <Select id="type" value={idType} onChange={(e) => setIdType(e.target.value)}>
                <option value="">— Sélectionner —</option>
                {typesDuSens.map((type) => (
                  <option key={type.idTypeCourrier} value={type.idTypeCourrier}>
                    {type.libelle}
                  </option>
                ))}
              </Select>
              {typesDuSens.length === 0 && (
                <p className="text-xs text-amber-600">Aucun type actif pour ce sens.</p>
              )}
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="objet">Objet</Label>
              <Textarea
                id="objet"
                placeholder="Objet du courrier…"
                value={objet}
                onChange={(e) => setObjet(e.target.value)}
                maxLength={500}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dateCourrier">Date du courrier</Label>
              <Input
                id="dateCourrier"
                type="date"
                value={dateCourrier}
                onChange={(e) => setDateCourrier(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="echeance">Échéance (optionnelle)</Label>
              <Input
                id="echeance"
                type="date"
                value={echeance}
                onChange={(e) => setEcheance(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="priorite">Priorité</Label>
              <Select
                id="priorite"
                value={priorite}
                onChange={(e) => setPriorite(e.target.value as Priorite)}
              >
                {(Object.keys(PRIORITE_LABELS) as Priorite[]).map((key) => (
                  <option key={key} value={key}>{PRIORITE_LABELS[key]}</option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confidentialite">Confidentialité</Label>
              <Select
                id="confidentialite"
                value={confidentialite}
                onChange={(e) => setConfidentialite(e.target.value as Confidentialite)}
              >
                {(Object.keys(CONFIDENTIALITE_LABELS) as Confidentialite[]).map((key) => (
                  <option key={key} value={key}>{CONFIDENTIALITE_LABELS[key]}</option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reference">Référence externe (optionnelle)</Label>
              <Input
                id="reference"
                placeholder="Référence du document d'origine…"
                value={referenceExterne}
                onChange={(e) => setReferenceExterne(e.target.value)}
                maxLength={255}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="classification">Noeud GED (auto-selectionne)</Label>
              <Select id="classification" value={idClassification} onChange={(e) => setIdClassification(e.target.value)}>
                <option value="">— Auto / Aucun —</option>
                {classifications.filter((n) => n.actif !== false).map((n) => (
                  <option key={n.id} value={n.id}>{n.code} - {n.libelle}</option>
                ))}
              </Select>
              <p className="text-xs text-slate-500">Les documents du courrier seront ranges dans ce noeud.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Responsable du traitement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <Label htmlFor="responsable">Agent responsable</Label>
            <Select
              id="responsable"
              value={idAgentResponsable}
              onChange={(e) => setIdAgentResponsable(e.target.value)}
              required
            >
              <option value="">— Sélectionner —</option>
              {responsables.map((utilisateur) => (
                <option key={utilisateur.idUtilisateur} value={utilisateur.idUtilisateur}>
                  {[utilisateur.prenom, utilisateur.nom, utilisateur.postNom].filter(Boolean).join(" ")}
                </option>
              ))}
            </Select>
            {responsables.length === 0 && (
              <p className="text-xs text-amber-600">Aucun agent actif dans votre service.</p>
            )}
            <p className="text-xs text-slate-500">Le créateur du courrier est l'utilisateur connecté ; le responsable peut être un autre agent du même service.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Expéditeur / Destinataire</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="expediteur">Expéditeur</Label>
              <Select
                id="expediteur"
                value={idExpediteur}
                onChange={(e) => setIdExpediteur(e.target.value)}
              >
                <option value="">— Aucun —</option>
                {contacts.map((contact) => (
                  <option key={contact.idContact} value={contact.idContact}>
                    {nomAffichageContact(contact)}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="destinataire">Destinataire</Label>
              <Select
                id="destinataire"
                value={idDestinataire}
                onChange={(e) => setIdDestinataire(e.target.value)}
              >
                <option value="">— Aucun —</option>
                {contacts.map((contact) => (
                  <option key={contact.idContact} value={contact.idContact}>
                    {nomAffichageContact(contact)}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>

        {sens === "ENTRANT" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Visiteur externe</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1.5">
                <Label htmlFor="visiteur">Compte visiteur (optionnel)</Label>
                <Select
                  id="visiteur"
                  value={idVisiteurExterne}
                  onChange={(e) => setIdVisiteurExterne(e.target.value)}
                >
                  <option value="">— Aucun —</option>
                  {visiteurs.map((visiteur) => (
                    <option key={visiteur.idUtilisateur} value={visiteur.idUtilisateur}>
                      {[visiteur.prenom, visiteur.nom, visiteur.postNom].filter(Boolean).join(" ")}
                    </option>
                  ))}
                </Select>
                {visiteurs.length === 0 && (
                  <p className="text-xs text-amber-600">
                    Aucun compte visiteur actif.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-blue-600" /> Ajouter un contact
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="contactNom">Nom / Raison sociale</Label>
                <Input
                  id="contactNom"
                  value={contactNom}
                  onChange={(e) => setContactNom(e.target.value)}
                  placeholder="Ministère, société, personne…"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contactOrganisation">Organisation (optionnelle)</Label>
                <Input
                  id="contactOrganisation"
                  value={contactOrganisation}
                  onChange={(e) => setContactOrganisation(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contactTelephone">Téléphone</Label>
                <Input
                  id="contactTelephone"
                  value={contactTelephone}
                  onChange={(e) => setContactTelephone(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contactEmail">Email</Label>
                <Input
                  id="contactEmail"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contactType">Type de contact</Label>
                <Select
                  id="contactType"
                  value={contactType}
                  onChange={(e) => setContactType(e.target.value as TypeContact)}
                >
                  {(Object.keys(TYPE_CONTACT_LABELS) as TypeContact[]).map((key) => (
                    <option key={key} value={key}>{TYPE_CONTACT_LABELS[key]}</option>
                  ))}
                </Select>
              </div>
              <div className="flex items-end">
                <Button type="button" variant="outline" onClick={ajouterContact} disabled={creatingContact}>
                  {creatingContact ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                  Ajouter le contact
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => router.push("/courriers")}>
            Annuler
          </Button>
          <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Enregistrer le courrier
          </Button>
        </div>
      </form>
    </div>
  );
}
