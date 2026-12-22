"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  History,
  Link2,
  Loader2,
  Mail,
  MessageSquare,
  Paperclip,
  Plus,
  RefreshCw,
  Reply,
  Send,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCourrier } from "@/components/providers/courrier-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { useGED } from "@/components/providers/data-provider";
import { ReponseEditor } from "@/components/features/courriers/reponse-editor";
import { DocumentViewerModal } from "@/components/features/courriers/document-viewer-modal";
import { DocumentsGedSection } from "@/components/documents/documents-ged-section";
import {
  CONFIDENTIALITE_LABELS,
  PRIORITE_LABELS,
  SENS_LABELS,
  STATUT_LABELS,
  STATUT_TRANSFERT_LABELS,
  nomAffichageContact,
  type AccuseReceptionModel,
  type AvisModel,
  type ClassificationNodeModel,
  type CourrierLieModel,
  type CourrierModel,
  type DocumentCourrierModel,
  type JournalAuditModel,
  type Priorite,
  type ProjetReponseModel,
  type StatutCourrier,
  type UtilisateurModel,
  type VersionReponseModel,
  type VisaModel,
  type TransfertCourrierModel,
  type StatutTransfert,
  type Confidentialite,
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

const STATUT_TRANSFERT_VARIANTS: Record<StatutTransfert, BadgeVariant> = {
  EN_COURS: "warning",
  TRAITE: "default",
  A_MODIFIE: "danger",
  CLOTURE: "success",
};

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR");
}

function formatDateHeure(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR");
}

function nomUtilisateur(utilisateur?: UtilisateurModel | null): string {
  if (!utilisateur) return "—";
  return [utilisateur.prenom, utilisateur.nom, utilisateur.postNom].filter(Boolean).join(" ") || "—";
}

export default function CourrierDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const courrierId = Number(id);
  const {
    unCourrier,
    validerCourrier,
    rejeterCourrier,
    traiterCourrier,
    classerCourrier,
    envoyerCourrier,
    cloturerCourrier,
    listerAvis,
    demanderAvis,
    repondreAvis,
    listerVisas,
    demanderVisas,
    viser,
    supprimerVisa,
    getProjetReponse,
    enregistrerProjetReponse,
    validerProjetReponse,
    listerVersionsProjet,
    listerDocumentsCourrier,
    joindreDocumentCourrier,
    telechargerDocumentCourrier,
    listerRelationsCourrier,
    genererCourrierSortant,
    listerJournalCourrier,
    listerClassificationsGed,
    transmettreCourrier,
    listerTransfertsCourrier,
    marquerTransfertTraite,
    demanderModificationTransfert,
    cloreTransfert,
    modifierCourrier,
    chargerReferentiels,
    types,
    contacts,
  } = useCourrier();
  const { utilisateurs = [], services = [] } = useGED();
  const { user } = useAuth();
  const isAdmin = user?.roles?.includes("ADMINISTRATEUR") ?? false;

  const [courrier, setCourrier] = useState<CourrierModel | null>(null);
  const isSecretaireService = (courrier?.serviceTraitant?.idService == user?.service?.idService && user?.roles?.includes("SECRETAIRE_BUREAU")) ?? false;

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "avis" | "visas" | "projet" | "documents" | "journal" | "transferts">("info");

  // Rejet courrier
  const [modeRejet, setModeRejet] = useState(false);
  const [motifRejet, setMotifRejet] = useState("");

  // Classement
  const [idClassificationSelectionnee, setIdClassificationSelectionnee] = useState<number | "">("");
  const [classifications, setClassifications] = useState<ClassificationNodeModel[]>([]);

  const [transferts, setTransferts] = useState<TransfertCourrierModel[]>([]);
  const [showTransfertModal, setShowTransfertModal] = useState(false);
  const [transfertServiceCible, setTransfertServiceCible] = useState<number | "">("");
  const [transfertResponsable, setTransfertResponsable] = useState<number | "">("");
  const [transfertObservation, setTransfertObservation] = useState("");
  const [motifClotureTransfert, setMotifClotureTransfert] = useState("");
  const [commentaireModificationTransfert, setCommentaireModificationTransfert] = useState("");

  const idServiceSourceTransfert = courrier?.serviceTraitant?.idService ?? user?.service?.idService;
  const servicesCiblesTransfert = useMemo(
    () => services.filter((service) => service.idService && service.idParent === idServiceSourceTransfert),
    [services, idServiceSourceTransfert]
  );
  const responsablesCibleTransfert = useMemo(
    () => utilisateurs.filter((u) =>
      u.actif !== false
      && u.service?.idService === Number(transfertServiceCible)
      && !u.roles?.includes("VISIT")
    ),
    [utilisateurs, transfertServiceCible]
  );
  const transfertActif = transferts.find((transfert) => transfert.statut !== "CLOTURE");
  const transfertEntrantCourant = transferts.find((transfert) =>
    transfert.statut !== "CLOTURE"
    && transfert.serviceCible?.idService === courrier?.serviceTraitant?.idService
  );
  const peutInitierTransfert = !transfertEntrantCourant || transfertEntrantCourant.statut === "EN_COURS";
  const estSourceTransfert = (transfert: TransfertCourrierModel) =>
    user?.service?.idService != null && user.service.idService === transfert.serviceSource?.idService;
  const estResponsableCibleTransfert = (transfert: TransfertCourrierModel) =>
    user?.idUtilisateur != null && user.idUtilisateur === transfert.responsableCible?.idUtilisateur;
  const estChefServiceCibleTransfert = (transfert: TransfertCourrierModel) =>
    !!user?.roles?.some((r) => ROLES_VALIDATION.includes(String(r)))
    && user?.service?.idService != null && user.service.idService === transfert.serviceCible?.idService;
  const aTransfertSortantActif = (transfert: TransfertCourrierModel) =>
    transferts.some((t) => t.statut !== "CLOTURE" && t.serviceSource?.idService === transfert.serviceCible?.idService);

  // Avis
  const [avisList, setAvisList] = useState<AvisModel[]>([]);
  const [destinataireAvis, setDestinataireAvis] = useState<number | "">("");
  const [instructionAvis, setInstructionAvis] = useState("");

  // Visas
  const [visaList, setVisaList] = useState<VisaModel[]>([]);
  const [signataireVisa, setSignataireVisa] = useState<number | "">("");
  const [visaRefusModalId, setVisaRefusModalId] = useState<number | null>(null);
  const [motifRefusVisa, setMotifRefusVisa] = useState("");

  // Edition courrier
  const [showEditModal, setShowEditModal] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editObjet, setEditObjet] = useState("");
  const [editTypeId, setEditTypeId] = useState("");
  const [editDateCourrier, setEditDateCourrier] = useState("");
  const [editEcheance, setEditEcheance] = useState("");
  const [editPriorite, setEditPriorite] = useState<Priorite>("NORMALE");
  const [editConfidentialite, setEditConfidentialite] = useState<Confidentialite>("INTERNE");
  const [editReference, setEditReference] = useState("");
  const [editExpediteurId, setEditExpediteurId] = useState("");
  const [editDestinataireId, setEditDestinataireId] = useState("");
  const [editResponsableId, setEditResponsableId] = useState("");

  // Projet de réponse
  const [projet, setProjet] = useState<ProjetReponseModel | null>(null);
  const [versions, setVersions] = useState<VersionReponseModel[]>([]);
  const [contenuHtml, setContenuHtml] = useState("");

  // Modales d'ergonomie pour la rédaction
  const [showAvisModal, setShowAvisModal] = useState(false);
  const [showDocsModal, setShowDocsModal] = useState(false);

  // Visionneuse de document modale
  const [docVisionneuse, setDocVisionneuse] = useState<{ idDocument: number; nomFichier: string; format?: string } | null>(null);

  const handleDownloadDoc = async (idDocument: number, nomFichier: string) => {
    try {
      const blob = await telechargerDocumentCourrier(idDocument);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nomFichier;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Téléchargement réussi");
    } catch (e: any) {
      toast.error(e.message || "Erreur de téléchargement");
    }
  };

  // Documents
  const [documents, setDocuments] = useState<DocumentCourrierModel[]>([]);

  // Annexes du projet de réponse / de la note interne
  const [annexes, setAnnexes] = useState<DocumentCourrierModel[]>([]);
  const [titreAnnexe, setTitreAnnexe] = useState("");
  const [fichierAnnexe, setFichierAnnexe] = useState<File | null>(null);

  // Relations entrant <-> sortant
  const [relations, setRelations] = useState<{ enReponseA: CourrierLieModel[]; reponsesEmises: CourrierLieModel[] }>({
    enReponseA: [],
    reponsesEmises: [],
  });

  // Génération du courrier sortant
  const [showGenererModal, setShowGenererModal] = useState(false);
  const [genTypeId, setGenTypeId] = useState<number | "">("");
  const [genDestinataire, setGenDestinataire] = useState<number | "">("");
  const [genObjet, setGenObjet] = useState("");
  const [genLoading, setGenLoading] = useState(false);

  // Journal
  const [journal, setJournal] = useState<JournalAuditModel[]>([]);

  const chargerDonneesAnnexes = useCallback(async () => {
    if (!Number.isFinite(courrierId)) return;
    try {
      const [avis, visas, proj, docs, annexDocs, rels, jour] = await Promise.all([
        listerAvis(courrierId).catch(() => []),
        listerVisas(courrierId).catch(() => []),
        getProjetReponse(courrierId).catch(() => null),
        listerDocumentsCourrier(courrierId, "PIECE_JOINTE").catch(() => ({ content: [] })),
        listerDocumentsCourrier(courrierId, "ANNEXE_REPONSE").catch(() => ({ content: [] })),
        listerRelationsCourrier(courrierId).catch(() => ({ enReponseA: [], reponsesEmises: [] })),
        listerJournalCourrier(courrierId).catch(() => ({ content: [] })),
      ]);
      setAvisList(avis);
      setVisaList(visas);
      setProjet(proj);
      if (proj) {
        setContenuHtml(proj.contenuHtml ?? "");
        listerVersionsProjet(proj.idProjetReponse).then(setVersions).catch(() => {});
      }
      setDocuments(docs.content ?? []);
      setAnnexes(annexDocs.content ?? []);
      setRelations(rels);
      setJournal(jour.content ?? []);
    } catch {
      // ignore
    }
  }, [courrierId, listerAvis, listerVisas, getProjetReponse, listerVersionsProjet, listerDocumentsCourrier, listerRelationsCourrier, listerJournalCourrier]);

  const charger = useCallback(async () => {
    if (!Number.isFinite(courrierId)) {
      setLoading(false);
      return;
    }
    try {
      const data = await unCourrier(courrierId);
      setCourrier(data);
      if (data.classification?.id) {
        setIdClassificationSelectionnee(data.classification.id);
      }
      const noeuds = await listerClassificationsGed().catch(() => []);
      setClassifications(noeuds ?? []);
      const transfertsData = await listerTransfertsCourrier(courrierId).catch((e) => {
        toast.error(e instanceof Error ? e.message : "Erreur de chargement des transferts");
        return [];
      });
      setTransferts(transfertsData);
      await chargerDonneesAnnexes();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur de chargement du courrier");
    } finally {
      setLoading(false);
    }
  }, [courrierId, unCourrier, chargerDonneesAnnexes, listerClassificationsGed]);

  useEffect(() => {
    charger();
  }, [charger]);

  // Actions Workflow
  const ouvrirEdition = async () => {
    if (!courrier) return;
    try { await chargerReferentiels(); } catch {}
    setEditObjet(courrier.objet || "");
    setEditTypeId(courrier.typeCourrier?.idTypeCourrier ? String(courrier.typeCourrier.idTypeCourrier) : "");
    setEditDateCourrier(courrier.dateCourrier ? courrier.dateCourrier.slice(0,10) : "");
    setEditEcheance(courrier.echeance ? courrier.echeance.slice(0,10) : "");
    setEditPriorite((courrier.priorite as any) || "NORMALE");
    setEditConfidentialite((courrier.confidentialite as any) || "INTERNE");
    setEditReference(courrier.referenceExterne || "");
    setEditExpediteurId(courrier.expediteur?.idContact ? String(courrier.expediteur.idContact) : "");
    setEditDestinataireId(courrier.destinataire?.idContact ? String(courrier.destinataire.idContact) : "");
    setEditResponsableId(courrier.agentResponsable?.idUtilisateur ? String(courrier.agentResponsable.idUtilisateur) : "");
    setShowEditModal(true);
  };

  const handleModifierCourrier = async () => {
    if (!courrier) return;
    setEditSaving(true);
    try {
      const updated = await modifierCourrier(courrier.idCourrier, {
        sens: courrier.sens,
        objet: editObjet.trim(),
        idTypeCourrier: Number(editTypeId),
        idExpediteur: editExpediteurId ? Number(editExpediteurId) : null,
        idDestinataire: editDestinataireId ? Number(editDestinataireId) : null,
        dateCourrier: editDateCourrier || null,
        echeance: editEcheance || null,
        priorite: editPriorite,
        confidentialite: editConfidentialite,
        referenceExterne: editReference || null,
        idAgentResponsable: editResponsableId ? Number(editResponsableId) : null,
      });
      setCourrier(updated);
      setShowEditModal(false);
      toast.success("Courrier modifié");
    } catch (e: any) {
      toast.error(e.message || "Erreur lors de la modification");
    } finally {
      setEditSaving(false);
    }
  };

  const handleValider = async () => {
    if (!courrier) return;
    setActionLoading(true);
    try {
      const updated = await validerCourrier(courrier.idCourrier);
      setCourrier(updated);
      toast.success("Courrier validé");
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejeter = async () => {
    if (!courrier || !motifRejet.trim()) {
      toast.error("Le motif est obligatoire");
      return;
    }
    setActionLoading(true);
    try {
      const updated = await rejeterCourrier(courrier.idCourrier, motifRejet.trim());
      setCourrier(updated);
      setModeRejet(false);
      setMotifRejet("");
      toast.success("Courrier rejeté");
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleTraiter = async () => {
    if (!courrier) return;
    setActionLoading(true);
    try {
      const updated = await traiterCourrier(courrier.idCourrier);
      setCourrier(updated);
      toast.success("Courrier pris en traitement");
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleClasser = async () => {
    if (!courrier || idClassificationSelectionnee === "") {
      toast.error("Selectionnez un noeud de classement");
      return;
    }
    setActionLoading(true);
    try {
      const updated = await classerCourrier(courrier.idCourrier, Number(idClassificationSelectionnee));
      setCourrier(updated);
      toast.success("Courrier et documents classes dans le noeud GED");
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleEnvoyer = async () => {
    if (!courrier) return;
    setActionLoading(true);
    try {
      const updated = await envoyerCourrier(courrier.idCourrier);
      setCourrier(updated);
      toast.success("Courrier marqué comme envoyé");
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCloturer = async () => {
    if (!courrier) return;
    setActionLoading(true);
    try {
      const updated = await cloturerCourrier(courrier.idCourrier);
      setCourrier(updated);
      toast.success("Courrier clôturé");
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleTransmettre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courrier || transfertServiceCible === "" || transfertResponsable === "") return;
    setActionLoading(true);
    try {
      const t = await transmettreCourrier(courrier.idCourrier, {
        idServiceCible: Number(transfertServiceCible),
        idResponsableCible: Number(transfertResponsable),
        observation: transfertObservation || undefined,
      });
      setTransferts((prev) => [t, ...prev]);
      setShowTransfertModal(false);
      setTransfertServiceCible("");
      setTransfertResponsable("");
      setTransfertObservation("");
      const updated = await unCourrier(courrier.idCourrier);
      setCourrier(updated);
      toast.success("Courrier transféré au service cible");
    } catch (e: any) {
      toast.error(e.message || "Erreur lors du transfert");
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarquerTransfertTraite = async (idTransfert: number) => {
    setActionLoading(true);
    try {
      const t = await marquerTransfertTraite(idTransfert);
      setTransferts((prev) => prev.map((x) => (x.id === t.id ? t : x)));
      toast.success("Transfert marqué traité. Le courrier reste dans votre service.");
    } catch (e: any) {
      toast.error(e.message || "Erreur lors du marquage du transfert");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDemanderModificationTransfert = async (idTransfert: number) => {
    const commentaire = commentaireModificationTransfert.trim();
    if (!commentaire) {
      toast.error("Le commentaire de modification est obligatoire");
      return;
    }
    setActionLoading(true);
    try {
      const t = await demanderModificationTransfert(idTransfert, { commentaire });
      setTransferts((prev) => prev.map((x) => (x.id === t.id ? t : x)));
      setCommentaireModificationTransfert("");
      toast.success("Modification demandée au service cible");
    } catch (e: any) {
      toast.error(e.message || "Erreur lors de la demande de modification");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCloreTransfert = async (idTransfert: number) => {
    setActionLoading(true);
    try {
      const t = await cloreTransfert(idTransfert, { motif: motifClotureTransfert || undefined });
      setTransferts((prev) => prev.map((x) => (x.id === t.id ? t : x)));
      setMotifClotureTransfert("");
      const updated = await unCourrier(courrierId);
      setCourrier(updated);
      toast.success("Transfert clôturé, courrier retourné au service émetteur");
    } catch (e: any) {
      toast.error(e.message || "Erreur lors de la clôture du transfert");
    } finally {
      setActionLoading(false);
    }
  };

  // Actions Avis
  const handleDemanderAvis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courrier || destinataireAvis === "" || !instructionAvis.trim()) {
      toast.error("Renseignez le destinataire et l'instruction");
      return;
    }
    try {
      await demanderAvis(courrier.idCourrier, Number(destinataireAvis), instructionAvis.trim());
      setInstructionAvis("");
      setDestinataireAvis("");
      toast.success("Demande d'avis envoyée");
      const list = await listerAvis(courrier.idCourrier);
      setAvisList(list);
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    }
  };

  // Actions Visas
  const handleDemanderVisa = async () => {
    if (!courrier || signataireVisa === "") {
      toast.error("Sélectionnez un signataire");
      return;
    }
    try {
      await demanderVisas(courrier.idCourrier, [Number(signataireVisa)]);
      setSignataireVisa("");
      toast.success("Circuit de visa initié");
      const list = await listerVisas(courrier.idCourrier);
      setVisaList(list);
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    }
  };

  const handleViser = async (idVisa: number, statut: string, commentaire?: string) => {
    try {
      await viser(idVisa, statut, commentaire);
      toast.success(`Visa enregistré (${statut})`);
      if (courrier) {
        const list = await listerVisas(courrier.idCourrier);
        setVisaList(list);
      }
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    }
  };

  const handleSupprimerVisa = async (idVisa: number) => {
    if (!courrier) return;
    if (!confirm("Supprimer ce visa ?")) return;
    try {
      await supprimerVisa(idVisa);
      toast.success("Visa supprimé");
      const list = await listerVisas(courrier.idCourrier);
      setVisaList(list);
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    }
  };

  const handleConfirmerRefusVisa = async () => {
    if (visaRefusModalId === null || !motifRefusVisa.trim()) {
      toast.error("Le motif de refus est obligatoire");
      return;
    }
    try {
      await viser(visaRefusModalId, "REFUSE", motifRefusVisa.trim());
      toast.success("Visa refusé avec motif transmis");
      setVisaRefusModalId(null);
      setMotifRefusVisa("");
      if (courrier) {
        const list = await listerVisas(courrier.idCourrier);
        setVisaList(list);
      }
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    }
  };

  // Projet de réponse
  const handleSauvegarderProjet = async () => {
    if (!courrier) return;
    try {
      const p = await enregistrerProjetReponse(courrier.idCourrier, contenuHtml, contenuHtml);
      setProjet(p);
      toast.success("Projet de réponse enregistré");
      const vers = await listerVersionsProjet(p.idProjetReponse);
      setVersions(vers);
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    }
  };

  const handleValiderProjet = async () => {
    if (!projet) return;
    try {
      const p = await validerProjetReponse(projet.idProjetReponse);
      setProjet(p);
      toast.success("Projet de réponse validé");
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    }
  };

  const handleDownloadDocx = () => {
    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Courrier ${courrier?.numeroChrono ?? ""}</title></head>
      <body style="font-family: Arial, sans-serif; font-size: 12pt; line-height: 1.5;">
        ${contenuHtml}
      </body>
      </html>
    `;
    const blob = new Blob(["\ufeff" + htmlContent], {
      type: "application/msword",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `projet_reponse_${courrier?.numeroChrono ?? "courrier"}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Document DOCX téléchargé");
  };

  // Annexes du projet de réponse
  const handleUploadAnnexe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courrier || !fichierAnnexe) {
      toast.error("Sélectionnez un fichier");
      return;
    }
    try {
      await joindreDocumentCourrier(courrier.idCourrier, titreAnnexe || fichierAnnexe.name, fichierAnnexe, "ANNEXE_REPONSE");
      setTitreAnnexe("");
      setFichierAnnexe(null);
      toast.success("Annexe ajoutée");
      const list = await listerDocumentsCourrier(courrier.idCourrier, "ANNEXE_REPONSE");
      setAnnexes(list.content ?? []);
    } catch (e: any) {
      toast.error(e.message || "Erreur d'upload");
    }
  };

  // Génération du courrier sortant
  const openGenererModal = () => {
    if (!courrier) return;
    setGenObjet(`Réponse à ${courrier.numeroChrono} — ${courrier.objet}`);
    setGenDestinataire(courrier.expediteur?.idContact ?? "");
    setGenTypeId("");
    setShowGenererModal(true);
  };

  const handleGenererSortant = async () => {
    if (!projet) return;
    setGenLoading(true);
    try {
      const sortant = await genererCourrierSortant(projet.idProjetReponse, {
        idTypeCourrier: genTypeId === "" ? undefined : Number(genTypeId),
        idDestinataire: genDestinataire === "" ? undefined : Number(genDestinataire),
        objet: genObjet.trim() || undefined,
      });
      toast.success(`Courrier sortant ${sortant.numeroChrono} généré`);
      setShowGenererModal(false);
      await chargerDonneesAnnexes();
      router.push(`/courriers/${sortant.idCourrier}`);
    } catch (e: any) {
      toast.error(e.message || "Erreur lors de la génération");
    } finally {
      setGenLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Chargement du courrier…
      </div>
    );
  }

  if (!courrier) {
    return (
      <div className="space-y-4 max-w-4xl">
        <Button variant="ghost" size="sm" onClick={() => router.push("/courriers")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Retour aux courriers
        </Button>
        <Card>
          <CardContent className="py-12 text-center text-slate-500">Courrier introuvable.</CardContent>
        </Card>
      </div>
    );
  }

  const ROLES_VALIDATION = ["DIRECTEUR", "CHEF_DIVISION", "CHEF_BUREAU"];
  const ROLES_CHEF_AVAL = ["DIRECTEUR", "CHEF_DIVISION", "CHEF_BUREAU", "SECRETAIRE_GENERAL", "CABINET", "MINISTRE"];
  const estResponsableCourant = user?.idUtilisateur === courrier.agentResponsable?.idUtilisateur;
  const peutValiderRole = !isAdmin && (isSecretaireService || estResponsableCourant || !!user?.roles?.some((r) => ROLES_VALIDATION.includes(r)));
  const acteurEstChefAval = (user?.roles ?? []).some((r) => ROLES_CHEF_AVAL.includes(String(r)));
  const chaineServiceTraitant = (() => {
    const ids = new Set<number>();
    let courant: number | null | undefined = courrier.serviceTraitant?.idService;
    const vus = new Set<number>();
    while (courant != null && !vus.has(courant)) {
      vus.add(courant); ids.add(courant);
      courant = services.find((x) => x.idService === courant)?.idParent ?? null;
    }
    return ids;
  })();
  const signatairesVisaPossibles = utilisateurs.filter((u) => {
    const chef = (u.roles ?? []).some((r) => ROLES_CHEF_AVAL.includes(String(r)));
    const idService = u.service?.idService;
    return chef && idService != null && chaineServiceTraitant.has(idService);
  });
  const visaCircuitValide = visaList.some((v) => {
    const okStatut = v.statut === "VISE" || v.statut === "VALIDE";
    const isChef = (v.signataire?.roles ?? []).some((r) => ROLES_CHEF_AVAL.includes(String(r)));
    const sid = v.signataire?.service?.idService;
    const inChaine = sid != null && (chaineServiceTraitant.size === 0 || chaineServiceTraitant.has(sid));
    return okStatut && isChef && inChaine;
  });
  const validable = ["BROUILLON", "ENREGISTRE", "EN_VALIDATION", "REJETE"].includes(courrier.statut);

  return (
    <div className="space-y-6 max-w-5xl pb-12">
      {isAdmin && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-sm flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0" />
          <span>Mode Administrateur : Vous consultez ce courrier en lecture seule. Les actions de modification et de workflow sont réservées aux services opérationnels et à la hiérarchie.</span>
        </div>
      )}

      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-xl border shadow-xs">
        <div className="flex items-start gap-4">
          <Button variant="outline" size="icon" onClick={() => router.push("/courriers")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
                {courrier.numeroChrono}
              </span>
              <Badge variant={STATUT_VARIANTS[courrier.statut] ?? "outline"}>
                {STATUT_LABELS[courrier.statut] ?? courrier.statut}
              </Badge>
              <Badge variant={PRIORITE_VARIANTS[courrier.priorite] ?? "secondary"}>
                {PRIORITE_LABELS[courrier.priorite] ?? courrier.priorite}
              </Badge>
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-2 flex items-center gap-2">
              <Mail className="h-5 w-5 text-blue-600" /> {courrier.objet}
            </h1>
          </div>
        </div>

        {/* Barre d'actions workflow */}
        <div className="flex flex-wrap items-center gap-2">
          {validable && peutValiderRole && (
            <>
              <Button
                size="sm"
                variant="success"
                onClick={handleValider}
                disabled={actionLoading}
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" /> Valider
              </Button>
              <Button size="sm" variant="destructive" onClick={() => setModeRejet((v) => !v)} disabled={actionLoading}>
                <XCircle className="h-4 w-4 mr-1.5" /> Rejeter
              </Button>
            </>
          )}
          {validable && !peutValiderRole && (
            <span className="text-xs text-slate-400 italic">Validation réservée au responsable et aux chefs de service.</span>
          )}

          {courrier.statut === "VALIDE" && (
            <Button size="sm" onClick={handleTraiter} disabled={actionLoading}>
              Traiter
            </Button>
          )}

          {!isAdmin && peutInitierTransfert && servicesCiblesTransfert.length > 0 && (isSecretaireService || estResponsableCourant || !!user?.roles?.some((r) => ROLES_VALIDATION.includes(r))) && ["VALIDE", "A_TRAITER", "EN_TRAITEMENT", "EN_ATTENTE"].includes(courrier.statut) && (
            <Button size="sm" variant="outline" onClick={() => setShowTransfertModal(true)} disabled={actionLoading}>
              <Reply className="h-4 w-4 mr-1.5" /> Transférer
            </Button>
          )}

          {!transfertActif && ["VALIDE", "A_TRAITER", "EN_TRAITEMENT"].includes(courrier.statut) && (
            <Button size="sm" variant="outline" onClick={handleEnvoyer} disabled={actionLoading || !visaCircuitValide} title={!visaCircuitValide ? "Un visa validé (VISE/VALIDE) d'un chef du service traitant ou d'un service parent est requis." : undefined}>
              <Send className="h-4 w-4 mr-1.5" /> Envoyer
            </Button>
          )}
          {!isAdmin && !["ENVOYE","CLOTURE"].includes(courrier.statut) && (!transfertActif || user?.service?.idService === courrier.serviceTraitant?.idService) && (
            <Button size="sm" variant="outline" onClick={ouvrirEdition} disabled={actionLoading}>
              Modifier
            </Button>
          )}

          {!transfertActif && ["ENVOYE", "A_ENVOYER"].includes(courrier.statut) && (
            <Button size="sm" variant="secondary" onClick={handleCloturer} disabled={actionLoading || !visaCircuitValide} title={!visaCircuitValide ? "Un visa validé (VISE/VALIDE) d'un chef du service traitant ou d'un service parent est requis." : undefined}>
              Clôturer
            </Button>
          )}
          {transfertActif && (
            <span className="text-xs text-amber-700 italic">Transfert en cours ({STATUT_TRANSFERT_LABELS[transfertActif.statut as StatutTransfert] ?? transfertActif.statut}) : envoi et clôture du courrier bloqués.</span>
          )}
          {transfertEntrantCourant && transfertEntrantCourant.statut === "A_MODIFIE" && (
            <span className="text-xs text-amber-700 italic">Modification demandée sur le transfert entrant : corrigez avant tout nouveau transfert.</span>
          )}
          {transfertEntrantCourant && transfertEntrantCourant.statut === "TRAITE" && (
            <span className="text-xs text-amber-700 italic">Transfert entrant déjà marqué traité, en attente de clôture par le service source.</span>
          )}
        </div>
      </div>

      {validable && peutValiderRole && !visaCircuitValide && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-sm">
          Un visa validé (VISE/VALIDE) d&apos;un chef du service traitant ou d&apos;un service parent est requis pour l&apos;envoi/la clôture.
        </div>
      )}

      {modeRejet && validable && (
        <Card className="border-red-200 bg-red-50/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-red-700">Motif du rejet</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              value={motifRejet}
              onChange={(e) => setMotifRejet(e.target.value)}
              placeholder="Expliquez le motif du rejet…"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setModeRejet(false)}>Annuler</Button>
              <Button variant="destructive" size="sm" onClick={handleRejeter} disabled={actionLoading}>Confirmer</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Onglets navigation */}
      <div className="flex border-b border-slate-200 gap-6 text-sm font-medium text-slate-600">
        {[
          { key: "info", label: "Informations", icon: Mail },
          { key: "avis", label: `Avis (${avisList.length})`, icon: UserRound },
          { key: "visas", label: `Visas (${visaList.length})`, icon: ShieldCheck },
          { key: "projet", label: courrier.sens === "SORTANT" ? "Corps du courrier" : courrier.sens === "INTERNE" ? "Note interne" : "Projet de réponse", icon: FileText },
          { key: "documents", label: `Pièces jointes (${documents.length})`, icon: Paperclip },
          { key: "journal", label: "Journal d'audit", icon: History },
          { key: "transferts", label: `Transferts (${transferts.length})`, icon: Send },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
                active ? "border-blue-600 text-blue-600 font-semibold" : "border-transparent hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* Contenu des onglets */}
      {activeTab === "info" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Détails du courrier</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Sens</span><span className="font-medium">{SENS_LABELS[courrier.sens]}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Type</span><span className="font-medium">{courrier.typeCourrier?.libelle ?? "—"}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Confidentialité</span><span className="font-medium">{CONFIDENTIALITE_LABELS[courrier.confidentialite]}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Référence externe</span><span className="font-medium">{courrier.referenceExterne || "—"}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Date du courrier</span><span className="font-medium">{formatDate(courrier.dateCourrier)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Date d'arrivée</span><span className="font-medium">{formatDate(courrier.dateArrivee)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Échéance</span><span className="font-medium">{formatDate(courrier.echeance)}</span></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Classement & Acteurs</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Expéditeur</span><span className="font-medium">{nomAffichageContact(courrier.expediteur)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Destinataire</span><span className="font-medium">{nomAffichageContact(courrier.destinataire)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Service traitant</span><span className="font-medium">{courrier.serviceTraitant?.nom ?? "—"}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Créateur</span><span className="font-medium">{nomUtilisateur(courrier.createur)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Agent responsable</span><span className="font-medium">{nomUtilisateur(courrier.agentResponsable)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Dernier changement de statut</span><span className="font-medium">{formatDateHeure(courrier.dateDernierChangementStatut)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Dernière relance</span><span className="font-medium">{formatDateHeure(courrier.derniereRelanceAt)}</span></div>
              
              <div className="pt-3 border-t space-y-2">
                {courrier.classification && (
                  <div className="text-xs text-slate-600">
                    Noeud actuel : <span className="font-medium">{courrier.classification.code} - {courrier.classification.libelle}</span>
                  </div>
                )}
                <Label className="text-xs font-semibold text-slate-700">Noeud GED</Label>
                <div className="flex gap-2">
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors"
                    value={idClassificationSelectionnee}
                    onChange={(e) => setIdClassificationSelectionnee(e.target.value ? Number(e.target.value) : "")}
                  >
                    <option value="">Selectionner un noeud…</option>
                    {classifications.filter((n) => n.actif !== false).map((n) => (
                      <option key={n.id} value={n.id}>{n.code} - {n.libelle}</option>
                    ))}
                  </select>
                  <Button size="sm" onClick={handleClasser} disabled={actionLoading}>Classer</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {relations.enReponseA.length > 0 && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-blue-600" /> En réponse à
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {relations.enReponseA.map((c) => (
                  <button
                    key={c.idCourrier}
                    onClick={() => router.push(`/courriers/${c.idCourrier}`)}
                    className="w-full flex items-center justify-between p-3 rounded-lg border bg-white hover:bg-slate-50 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded border border-blue-200">{c.numeroChrono}</span>
                      <span className="text-sm text-slate-800">{c.objet}</span>
                    </div>
                    <Badge variant={STATUT_VARIANTS[c.statut] ?? "outline"}>{STATUT_LABELS[c.statut] ?? c.statut}</Badge>
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          {relations.reponsesEmises.length > 0 && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Reply className="h-4 w-4 text-emerald-600" /> Réponses émises ({relations.reponsesEmises.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {relations.reponsesEmises.map((c) => (
                  <button
                    key={c.idCourrier}
                    onClick={() => router.push(`/courriers/${c.idCourrier}`)}
                    className="w-full flex items-center justify-between p-3 rounded-lg border bg-white hover:bg-slate-50 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">{c.numeroChrono}</span>
                      <span className="text-sm text-slate-800">{c.objet}</span>
                    </div>
                    <Badge variant={STATUT_VARIANTS[c.statut] ?? "outline"}>{STATUT_LABELS[c.statut] ?? c.statut}</Badge>
                  </button>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === "avis" && (
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Demander un avis</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleDemanderAvis} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Destinataire (Utilisateur)</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                      value={destinataireAvis}
                      onChange={(e) => setDestinataireAvis(e.target.value ? Number(e.target.value) : "")}
                      required
                    >
                      <option value="">Sélectionner un utilisateur…</option>
                      {utilisateurs.map((u) => (
                        <option key={u.idUtilisateur} value={u.idUtilisateur}>
                          {u.prenom} {u.nom} ({u.service?.nom ?? "Sans service"})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Instruction / Question</Label>
                    <Input
                      value={instructionAvis}
                      onChange={(e) => setInstructionAvis(e.target.value)}
                      placeholder="Ex: Merci de donner votre avis technique…"
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" size="sm">Demander l'avis</Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Historique des avis</CardTitle></CardHeader>
            <CardContent>
              {avisList.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">Aucun avis demandé pour le moment.</p>
              ) : (
                <div className="space-y-4">
                  {avisList.map((a) => {
                    const avisStatut = a.reponse ? "REPONDU" : "DEMANDE";
                    return (
                      <div key={a.idAvis} className="p-4 rounded-lg border bg-slate-50/50 space-y-2">
                        <div className="flex justify-between items-center text-xs text-slate-500">
                          <div className="flex items-center gap-2">
                            <span>Demandé par <strong>{a.demandeur?.prenom} {a.demandeur?.nom}</strong> à <strong>{a.destinataire?.prenom} {a.destinataire?.nom}</strong></span>
                            <Badge className={avisStatut === "REPONDU" ? "bg-emerald-100 text-emerald-800 border-emerald-300" : "bg-amber-100 text-amber-800 border-amber-300"} variant="outline">
                              {avisStatut === "REPONDU" ? "Répondu" : "En attente"}
                            </Badge>
                          </div>
                          <span>{formatDateHeure(a.dateDemande)}</span>
                        </div>
                        <p className="text-sm text-slate-800 font-medium">{a.instruction}</p>
                        {a.reponse ? (
                          <div className="mt-2 p-3 bg-white rounded border text-sm text-slate-700">
                            <span className="font-semibold text-xs text-blue-600 block mb-1">Réponse ({formatDateHeure(a.dateReponse)}) :</span>
                            {a.reponse}
                          </div>
                        ) : (
                          <div className="pt-2">
                            {user?.idUtilisateur && a.destinataire?.idUtilisateur === user.idUtilisateur && !isAdmin ? (
                              <ReponseAvisBox idAvis={a.idAvis} onRespondu={async () => {
                                const list = await listerAvis(courrierId);
                                setAvisList(list);
                              }} />
                            ) : (
                              <p className="text-xs text-slate-400 italic">En attente de la réponse du destinataire désigné.</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "visas" && (
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Circuit de visa</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4 items-end">
                <div className="flex-1 space-y-1.5">
                  <Label>Ajouter un signataire</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                    value={signataireVisa}
                    onChange={(e) => setSignataireVisa(e.target.value ? Number(e.target.value) : "")}
                  >
                    <option value="">Sélectionner un signataire…</option>
                    {signatairesVisaPossibles.map((u) => (
                      <option key={u.idUtilisateur} value={u.idUtilisateur}>
                        {u.prenom} {u.nom} ({u.service?.nom ?? "Sans service"})
                      </option>
                    ))}
                  </select>
                </div>
                <Button onClick={handleDemanderVisa} size="sm"><Plus className="h-4 w-4 mr-1" /> Ajouter au circuit</Button>
              </div>

              <div className="space-y-3 pt-4 border-t">
                {visaList.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">Aucun visa requis pour le moment.</p>
                ) : (
                  visaList.map((v) => {
                    const badgeClass =
                      v.statut === "VISE"
                        ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                        : v.statut === "REFUSE"
                        ? "bg-rose-100 text-rose-800 border-rose-300"
                        : "bg-amber-100 text-amber-800 border-amber-300";

                    return (
                      <div key={v.idVisa} className="p-3.5 rounded-lg border bg-white space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-mono text-xs text-slate-400 mr-2">#{v.ordre}</span>
                            <span className="font-medium text-sm text-slate-900">{v.signataire?.prenom} {v.signataire?.nom}</span>
                            <Badge className={`ml-2 ${badgeClass}`} variant="outline">
                              {v.statut === "VISE" ? "Visé (OK)" : v.statut === "REFUSE" ? "Refusé" : "En attente"}
                            </Badge>
                          </div>
                          <div className="flex gap-2">
                            {user?.idUtilisateur && v.signataire?.idUtilisateur === user.idUtilisateur && !isAdmin && acteurEstChefAval ? (
                              <>
                                {v.statut !== "VISE" && (
                                  <Button size="sm" variant="outline" className="text-green-600 border-green-200 hover:bg-green-50" onClick={() => handleViser(v.idVisa, "VISE")}>Viser</Button>
                                )}
                                {v.statut !== "REFUSE" && (
                                  <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => setVisaRefusModalId(v.idVisa)}>Refuser</Button>
                                )}
                                {v.statut !== "EN_ATTENTE" && (
                                  <Button size="sm" variant="ghost" className="text-slate-600 hover:bg-slate-100" onClick={() => handleViser(v.idVisa, "EN_ATTENTE", "")} title="Remettre en attente (OK)">
                                    <RefreshCw className="h-3.5 w-3.5 mr-1" /> Réinitialiser
                                  </Button>
                                )}
                              </>
                            ) : (
                              <span className="text-xs text-slate-400 italic self-center">Réservé au signataire désigné</span>
                            )}
                            {user?.service?.idService && courrier.createur?.service?.idService === user.service.idService && !isAdmin && courrier.statut !== "ENVOYE" && courrier.statut !== "CLOTURE" && (
                              <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => handleSupprimerVisa(v.idVisa)}>Supprimer</Button>
                            )}
                          </div>
                        </div>
                        {v.commentaire && (
                          <p className="text-xs text-rose-700 bg-rose-50 p-2 rounded border border-rose-200">
                            <strong>Motif / Commentaire :</strong> {v.commentaire}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal Edition courrier */}
      {showEditModal && courrier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-semibold text-slate-900">Modifier le courrier</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium text-slate-600">Objet</label>
                <Input value={editObjet} onChange={(e) => setEditObjet(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Type</label>
                <select className="w-full h-10 rounded-md border border-slate-200 px-3 text-sm" value={editTypeId} onChange={(e)=>setEditTypeId(e.target.value)}>
                  <option value="">Sélectionner</option>
                  {types.map((t)=> <option key={t.idTypeCourrier} value={t.idTypeCourrier}>{t.libelle}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Priorité</label>
                <select className="w-full h-10 rounded-md border border-slate-200 px-3 text-sm" value={editPriorite} onChange={(e)=>setEditPriorite(e.target.value as any)}>
                  {Object.entries(PRIORITE_LABELS).map(([k,v])=> <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Confidentialité</label>
                <select className="w-full h-10 rounded-md border border-slate-200 px-3 text-sm" value={editConfidentialite} onChange={(e)=>setEditConfidentialite(e.target.value as any)}>
                  {Object.entries(CONFIDENTIALITE_LABELS).map(([k,v])=> <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Date courrier</label>
                <Input type="date" value={editDateCourrier} onChange={(e)=>setEditDateCourrier(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Échéance</label>
                <Input type="date" value={editEcheance} onChange={(e)=>setEditEcheance(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Référence externe</label>
                <Input value={editReference} onChange={(e)=>setEditReference(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Responsable (même service)</label>
                <select className="w-full h-10 rounded-md border border-slate-200 px-3 text-sm" value={editResponsableId} onChange={(e)=>setEditResponsableId(e.target.value)}>
                  <option value="">—</option>
                  {utilisateurs.filter((u)=>u.service?.idService && courrier.serviceTraitant?.idService && u.service.idService===courrier.serviceTraitant.idService).map((u)=> (
                    <option key={u.idUtilisateur} value={u.idUtilisateur}>{u.prenom} {u.nom} — {(u.roles?.[0]||"Sans rôle")}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Expéditeur (contact)</label>
                <select className="w-full h-10 rounded-md border border-slate-200 px-3 text-sm" value={editExpediteurId} onChange={(e)=>setEditExpediteurId(e.target.value)}>
                  <option value="">—</option>
                  {contacts.map((c)=> <option key={c.idContact} value={c.idContact}>{c.prenom ? c.prenom+" " : ""}{c.nom}{c.organisation ? " ("+c.organisation+")" : ""}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Destinataire (contact)</label>
                <select className="w-full h-10 rounded-md border border-slate-200 px-3 text-sm" value={editDestinataireId} onChange={(e)=>setEditDestinataireId(e.target.value)}>
                  <option value="">—</option>
                  {contacts.map((c)=> <option key={c.idContact} value={c.idContact}>{c.prenom ? c.prenom+" " : ""}{c.nom}{c.organisation ? " ("+c.organisation+")" : ""}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="ghost" onClick={() => setShowEditModal(false)}>Annuler</Button>
              <Button onClick={handleModifierCourrier} disabled={editSaving || !editObjet.trim() || !editTypeId}>{editSaving ? "Enregistrement..." : "Enregistrer"}</Button>
            </div>
          </div>
        </div>
      )}

      {/* Modale de motif de refus de visa */}
      {visaRefusModalId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Motif du refus de visa</h3>
            <p className="text-sm text-slate-600">Veuillez indiquer la raison du refus. Une notification sera envoyée à l'agent responsable.</p>
            <Textarea
              value={motifRefusVisa}
              onChange={(e) => setMotifRefusVisa(e.target.value)}
              placeholder="Expliquez le motif du refus ici…"
              rows={4}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setVisaRefusModalId(null); setMotifRefusVisa(""); }}>Annuler</Button>
              <Button variant="destructive" onClick={handleConfirmerRefusVisa}>Confirmer le refus</Button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "projet" && (
        <div className="space-y-6">
          {/* Barre d'outils ergonomique pour consulter pièces jointes et avis */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-blue-50 border border-blue-200 p-4 rounded-xl">
            <div className="flex items-center gap-2 text-sm text-blue-900">
              <FileText className="h-4 w-4 text-blue-600" />
              <span>Besoin d'aide à la rédaction ? Consultez les éléments du dossier :</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="bg-white text-blue-700 border-blue-300 hover:bg-blue-100" onClick={() => setShowDocsModal(true)}>
                <Paperclip className="h-4 w-4 mr-1.5" /> Pièces jointes ({documents.length})
              </Button>
              <Button size="sm" variant="outline" className="bg-white text-blue-700 border-blue-300 hover:bg-blue-100" onClick={() => setShowAvisModal(true)}>
                <MessageSquare className="h-4 w-4 mr-1.5" /> Avis ({avisList.length})
              </Button>
            </div>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">
                {courrier.sens === "SORTANT" ? "Corps du courrier & Versioning" : courrier.sens === "INTERNE" ? "Note interne & Versioning" : "Projet de réponse & Versioning"}
              </CardTitle>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={handleDownloadDocx}>
                  <Download className="h-4 w-4 mr-1.5" /> Télécharger DOCX
                </Button>
                <Button size="sm" variant="outline" onClick={handleSauvegarderProjet}>Enregistrer</Button>
                {projet && projet.statut !== "VALIDE" && (
                  <Button size="sm" onClick={handleValiderProjet}>
                    {courrier.sens === "ENTRANT" ? "Valider le projet" : "Valider le contenu"}
                  </Button>
                )}
                {courrier.sens === "ENTRANT" && projet?.statut === "VALIDE" && (
                  <Button size="sm" variant="success" onClick={openGenererModal}>
                    <Reply className="h-4 w-4 mr-1.5" /> Générer le courrier sortant
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>
                  {courrier.sens === "SORTANT" ? "Corps du courrier (Éditeur riche)" : courrier.sens === "INTERNE" ? "Contenu de la note interne (Éditeur riche)" : "Contenu du courrier de réponse (Éditeur riche)"}
                </Label>
                <ReponseEditor content={contenuHtml} onChange={setContenuHtml} />
              </div>

              {versions.length > 0 && (
                <div className="pt-4 border-t space-y-2">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase">Historique des versions ({versions.length})</h4>
                  <div className="space-y-1">
                    {versions.map((ver) => (
                      <div key={ver.idVersion} className="flex justify-between items-center text-xs p-2 bg-slate-50 rounded border">
                        <span>Version {ver.numeroVersion} — par {ver.auteur?.prenom} {ver.auteur?.nom}</span>
                        <span className="text-slate-400">{formatDateHeure(ver.dateVersion)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {courrier.sens !== "SORTANT" && (
                <div className="pt-4 border-t space-y-3">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase">
                    {courrier.sens === "INTERNE" ? "Annexes de la note interne" : "Annexes de la réponse"} ({annexes.length})
                  </h4>
                  <form onSubmit={handleUploadAnnexe} className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                    <div className="space-y-1.5">
                      <Label>Titre de l'annexe</Label>
                      <Input value={titreAnnexe} onChange={(e) => setTitreAnnexe(e.target.value)} placeholder="Ex : Annexe technique" />
                    </div>
                    <div className="flex gap-2 items-end">
                      <div className="space-y-1.5 flex-1">
                        <Label>Fichier</Label>
                        <Input type="file" onChange={(e) => setFichierAnnexe(e.target.files?.[0] ?? null)} required />
                      </div>
                      <Button type="submit" size="sm"><Paperclip className="h-4 w-4 mr-1.5" /> Ajouter</Button>
                    </div>
                  </form>
                  {annexes.length > 0 && (
                    <div className="space-y-2">
                      {annexes.map((doc) => (
                        <div key={doc.idDocument} className="flex items-center justify-between p-2 rounded-lg border bg-slate-50">
                          <div>
                            <p className="text-sm font-medium text-slate-900">{doc.nomFichier}</p>
                            <p className="text-xs text-slate-400">Ajouté le {formatDateHeure(doc.dateAjout)}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="ghost" onClick={() => setDocVisionneuse({ idDocument: doc.idDocument, nomFichier: doc.nomFichier, format: doc.format })}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handleDownloadDoc(doc.idDocument, doc.nomFichier)}>
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-slate-400">Ces annexes seront déplacées vers le courrier sortant lors de la génération.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modale Pièces jointes */}
      {showDocsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full space-y-4 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Paperclip className="h-5 w-5 text-blue-600" /> Pièces jointes ({documents.length})
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setShowDocsModal(false)}>Fermer</Button>
            </div>
            {documents.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">Aucune pièce jointe disponible pour ce courrier.</p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div key={doc.idDocument} className="flex items-center justify-between p-3 rounded-lg border bg-white">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{doc.nomFichier}</p>
                      <p className="text-xs text-slate-400">Ajouté le {formatDateHeure(doc.dateAjout)}</p>
                    </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => setDocVisionneuse({ idDocument: doc.idDocument, nomFichier: doc.nomFichier, format: doc.format })}>
                          <Eye className="h-4 w-4 mr-1" /> Visualiser
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDownloadDoc(doc.idDocument, doc.nomFichier)}>
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modale Avis */}
      {showAvisModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full space-y-4 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-blue-600" /> Consultation des avis ({avisList.length})
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setShowAvisModal(false)}>Fermer</Button>
            </div>
            {avisList.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">Aucun avis demandé pour le moment.</p>
            ) : (
              <div className="space-y-4">
                {avisList.map((a) => (
                  <div key={a.idAvis} className="p-4 rounded-lg border bg-slate-50 space-y-2">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>De <strong>{a.demandeur?.prenom} {a.demandeur?.nom}</strong> vers <strong>{a.destinataire?.prenom} {a.destinataire?.nom}</strong></span>
                      <span>{formatDateHeure(a.dateDemande)}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">{a.instruction}</p>
                    {a.reponse ? (
                      <div className="p-3 bg-white rounded border text-sm text-slate-700">
                        <strong className="text-xs text-blue-600 block mb-1">Réponse :</strong>
                        {a.reponse}
                      </div>
                    ) : (
                      <p className="text-xs text-amber-600 italic">En attente de réponse…</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Visionneuse Modale de Document */}
      {docVisionneuse && (
        <DocumentViewerModal
          idDocument={docVisionneuse.idDocument}
          nomFichier={docVisionneuse.nomFichier}
          format={docVisionneuse.format}
          onClose={() => setDocVisionneuse(null)}
        />
      )}

      {/* Modale génération du courrier sortant */}
      {showGenererModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Reply className="h-5 w-5 text-emerald-600" /> Générer le courrier sortant
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setShowGenererModal(false)}>Fermer</Button>
            </div>
            <p className="text-xs text-slate-500">
              Un courrier sortant sera créé en réponse à <strong>{courrier.numeroChrono}</strong>. Les annexes de la réponse y seront déplacées.
            </p>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Type de courrier</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                  value={genTypeId}
                  onChange={(e) => setGenTypeId(e.target.value ? Number(e.target.value) : "")}
                >
                  <option value="">Courrier sortant (par défaut)</option>
                  {types.filter((t) => t.sens === "SORTANT").map((t) => (
                    <option key={t.idTypeCourrier} value={t.idTypeCourrier}>{t.libelle}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Destinataire</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                  value={genDestinataire}
                  onChange={(e) => setGenDestinataire(e.target.value ? Number(e.target.value) : "")}
                >
                  <option value="">Expéditeur d'origine (par défaut)</option>
                  {contacts.map((c) => (
                    <option key={c.idContact} value={c.idContact}>{nomAffichageContact(c)}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Objet</Label>
                <Input value={genObjet} onChange={(e) => setGenObjet(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setShowGenererModal(false)}>Annuler</Button>
              <Button size="sm" variant="success" onClick={handleGenererSortant} disabled={genLoading}>
                {genLoading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Reply className="h-4 w-4 mr-1.5" />}
                Générer
              </Button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "documents" && (
        <DocumentsGedSection
          courrierId={courrier.idCourrier}
          documents={documents}
          onRefresh={chargerDonneesAnnexes}
          onView={(document) => setDocVisionneuse({
            idDocument: document.idDocument,
            nomFichier: document.nomFichier,
            format: document.format,
          })}
        />
      )}

      {activeTab === "journal" && (
        <Card>
          <CardHeader><CardTitle className="text-base">Journal d'audit & Traçabilité</CardTitle></CardHeader>
          <CardContent>
            {journal.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">Aucun événement enregistré.</p>
            ) : (
              <div className="space-y-3">
                {journal.map((j) => (
                  <div key={j.idJournal} className="p-3 rounded-lg border bg-slate-50 text-sm space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-blue-600">{j.action}</span>
                      <span className="text-slate-400">{formatDateHeure(j.dateAction)}</span>
                    </div>
                    <p className="text-slate-700">{j.details}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "transferts" && (
        <Card>
          <CardHeader><CardTitle className="text-base">Historique des transferts</CardTitle></CardHeader>
          <CardContent>
            {transferts.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">Aucun transfert enregistré.</p>
            ) : (
              <div className="space-y-3">
                {transferts.map((transfert) => (
                  <div key={transfert.id ?? `${transfert.dateTransfert}-${transfert.idCourrier}`} className="p-3 rounded-lg border bg-slate-50 text-sm space-y-2">
                    <div className="flex justify-between gap-2 items-center">
                      <span className="font-medium text-slate-800">
                        {transfert.serviceSource?.nom ?? "—"} → {transfert.serviceCible?.nom ?? "—"}
                      </span>
                      <Badge variant={STATUT_TRANSFERT_VARIANTS[transfert.statut as StatutTransfert] ?? "secondary"}>
                        {STATUT_TRANSFERT_LABELS[transfert.statut as StatutTransfert] ?? transfert.statut}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>Responsable cible : <span className="font-medium text-slate-700">{nomUtilisateur(transfert.responsableCible)}</span></span>
                      <span>Initié par : <span className="font-medium text-slate-700">{nomUtilisateur(transfert.initiateur)}</span></span>
                      <span>Transféré le : {formatDateHeure(transfert.dateTransfert)}</span>
                      <span>Clôturé le : {formatDateHeure(transfert.dateCloture)}</span>
                      <span>Traité le : {formatDateHeure(transfert.dateTraitement)}</span>
                      <span>Modification demandée le : {formatDateHeure(transfert.dateModificationDemandee)}</span>
                    </div>
                    {transfert.observation && <p className="text-slate-600">Observation : {transfert.observation}</p>}
                    {transfert.commentaireModification && <p className="text-slate-600">Commentaire de modification : {transfert.commentaireModification}</p>}
                    {transfert.motifCloture && <p className="text-slate-600">Motif de clôture : {transfert.motifCloture}</p>}
                    {!isAdmin && transfert.id && (transfert.statut === "EN_COURS" || transfert.statut === "A_MODIFIE") && (estResponsableCibleTransfert(transfert) || estChefServiceCibleTransfert(transfert)) && (
                      aTransfertSortantActif(transfert) ? (
                        <p className="text-xs text-amber-700 italic">Clôturez d&apos;abord le transfert sortant de ce service avant de marquer traité.</p>
                      ) : (
                        <div className="pt-1">
                          <Button size="sm" variant="success" onClick={() => handleMarquerTransfertTraite(transfert.id!)} disabled={actionLoading}>
                            Marquer traité
                          </Button>
                        </div>
                      )
                    )}
                    {!isAdmin && transfert.id && transfert.statut === "TRAITE" && estSourceTransfert(transfert) && (
                      courrier.serviceTraitant?.idService === transfert.serviceCible?.idService ? (
                        <div className="space-y-2 pt-1">
                          <Input
                            value={commentaireModificationTransfert}
                            onChange={(e) => setCommentaireModificationTransfert(e.target.value)}
                            placeholder="Commentaire de modification (obligatoire)"
                          />
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={() => handleDemanderModificationTransfert(transfert.id!)} disabled={actionLoading || !commentaireModificationTransfert.trim()}>
                              Demander modification
                            </Button>
                            <Input
                              className="max-w-xs"
                              value={motifClotureTransfert}
                              onChange={(e) => setMotifClotureTransfert(e.target.value)}
                              placeholder="Motif d'approbation (optionnel)"
                            />
                            <Button size="sm" variant="success" onClick={() => handleCloreTransfert(transfert.id!)} disabled={actionLoading}>
                              Approuver et clôturer
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-amber-700 italic">Clôture possible après le retour du courrier chez {transfert.serviceCible?.nom ?? "le service cible"}.</p>
                      )
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {showTransfertModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleTransmettre} className="w-full max-w-lg bg-white rounded-xl shadow-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Transférer le courrier</h2>
            <p className="text-sm text-slate-500">Transfert possible vers un service fils direct du service traitant, y compris pendant qu&apos;un transfert entrant est en cours. Marquez le transfert entrant traité après clôture du transfert sortant.</p>
            <div className="space-y-1.5">
              <Label htmlFor="transfertService">Service cible</Label>
              <Select
                id="transfertService"
                value={transfertServiceCible}
                onChange={(e) => {
                  setTransfertServiceCible(e.target.value ? Number(e.target.value) : "");
                  setTransfertResponsable("");
                }}
                required
              >
                <option value="">— Sélectionner —</option>
                {servicesCiblesTransfert.map((service) => (
                  <option key={service.idService} value={service.idService}>{service.nom}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="transfertResponsable">Responsable cible</Label>
              <Select
                id="transfertResponsable"
                value={transfertResponsable}
                onChange={(e) => setTransfertResponsable(e.target.value ? Number(e.target.value) : "")}
                required
              >
                <option value="">— Sélectionner —</option>
                {responsablesCibleTransfert.map((utilisateur) => (
                  <option key={utilisateur.idUtilisateur} value={utilisateur.idUtilisateur}>
                    {[utilisateur.prenom, utilisateur.nom, utilisateur.postNom].filter(Boolean).join(" ")}
                  </option>
                ))}
              </Select>
              {transfertServiceCible !== "" && responsablesCibleTransfert.length === 0 && (
                <p className="text-xs text-amber-600">Aucun responsable actif dans ce service.</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="transfertObservation">Observation (optionnelle)</Label>
              <Textarea
                id="transfertObservation"
                value={transfertObservation}
                onChange={(e) => setTransfertObservation(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowTransfertModal(false)}>Annuler</Button>
              <Button type="submit" disabled={actionLoading || transfertServiceCible === "" || transfertResponsable === ""}>
                Transférer
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function ReponseAvisBox({ idAvis, onRespondu }: { idAvis: number; onRespondu: () => Promise<void> }) {
  const { repondreAvis } = useCourrier();
  const [reponse, setReponse] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reponse.trim()) return;
    setLoading(true);
    try {
      await repondreAvis(idAvis, reponse.trim());
      toast.success("Réponse enregistrée");
      await onRespondu();
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        value={reponse}
        onChange={(e) => setReponse(e.target.value)}
        placeholder="Rédiger votre réponse à cet avis…"
      />
      <Button type="submit" size="sm" disabled={loading}>Répondre</Button>
    </form>
  );
}
