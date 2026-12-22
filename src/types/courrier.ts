export type SensCourrier = "ENTRANT" | "SORTANT" | "INTERNE";

export type StatutCourrier =
  | "BROUILLON"
  | "ENREGISTRE"
  | "EN_VALIDATION"
  | "VALIDE"
  | "A_TRAITER"
  | "EN_TRAITEMENT"
  | "A_ENVOYER"
  | "ENVOYE"
  | "CLOTURE"
  | "EN_ATTENTE"
  | "REJETE";

export type Priorite = "NORMALE" | "URGENTE" | "TRES_URGENTE";

export type Confidentialite = "PUBLIC" | "INTERNE" | "RESTREINT" | "CONFIDENTIEL";

export type TypeContact = "PERSONNE_PHYSIQUE" | "PERSONNE_MORALE";

export interface ServiceModel {
  idService?: number;
  nom?: string;
  code?: string;
  typeService?: "DIRECTION" | "DIVISION" | "BUREAU" | "SERVICE" | "ETABLISSEMENT";
  idParent?: number | null;
}

export interface UtilisateurModel {
  idUtilisateur?: number;
  nom?: string;
  postNom?: string;
  prenom?: string;
  phoneNumber?: string;
  email?: string;
  roles?: string[];
  service?: ServiceModel | null;
}

export interface ContactModel {
  idContact: number;
  nom: string;
  prenom?: string | null;
  organisation?: string | null;
  email?: string | null;
  telephone?: string | null;
  adresse?: string | null;
  typeContact: TypeContact;
  actif?: boolean;
}

export interface TypeCourrierModel {
  idTypeCourrier: number;
  libelle: string;
  code: string;
  sens?: SensCourrier | null;
  delaiTraitementJours?: number | null;
  actif?: boolean;
}

export interface CourrierModel {
  idCourrier: number;
  numeroChrono: string;
  sens: SensCourrier;
  objet: string;
  typeCourrier?: TypeCourrierModel | null;
  expediteur?: ContactModel | null;
  destinataire?: ContactModel | null;
  dateCourrier?: string | null;
  dateArrivee?: string | null;
  echeance?: string | null;
  priorite: Priorite;
  confidentialite: Confidentialite;
  statut: StatutCourrier;
  serviceTraitant?: ServiceModel | null;
  agentResponsable?: UtilisateurModel | null;
  createur?: UtilisateurModel | null;
  classification?: ClassificationNodeModel | null;
  referenceExterne?: string | null;
  dateCreation?: string | null;
  dateModification?: string | null;
  dateDernierChangementStatut?: string | null;
  derniereRelanceAt?: string | null;
  visiteurExterne?: UtilisateurModel | null;
}

export interface PagedResult<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  isLast: boolean;
}

export interface BannetteCompteur {
  code: string;
  total: number;
}

export interface EnregistrerCourrierCommand {
  sens: SensCourrier;
  objet: string;
  idTypeCourrier: number;
  idExpediteur?: number | null;
  idDestinataire?: number | null;
  dateCourrier?: string | null;
  echeance?: string | null;
  priorite?: Priorite;
  confidentialite?: Confidentialite;
  referenceExterne?: string | null;
  idVisiteurExterne?: number | null;
  idClassification?: number | null;
  idAgentResponsable?: number | null;
}

export interface ContactCommand {
  nom: string;
  prenom?: string | null;
  organisation?: string | null;
  email?: string | null;
  telephone?: string | null;
  adresse?: string | null;
  typeContact: TypeContact;
  actif?: boolean;
}

export const SENS_LABELS: Record<SensCourrier, string> = {
  ENTRANT: "Entrant",
  SORTANT: "Sortant",
  INTERNE: "Interne",
};

export const STATUT_LABELS: Record<StatutCourrier, string> = {
  BROUILLON: "Brouillon",
  ENREGISTRE: "Enregistré",
  EN_VALIDATION: "En validation",
  VALIDE: "Validé",
  A_TRAITER: "À traiter",
  EN_TRAITEMENT: "En traitement",
  A_ENVOYER: "À envoyer",
  ENVOYE: "Envoyé",
  CLOTURE: "Clôturé",
  EN_ATTENTE: "En attente",
  REJETE: "Rejeté",
};

export const PRIORITE_LABELS: Record<Priorite, string> = {
  NORMALE: "Normale",
  URGENTE: "Urgente",
  TRES_URGENTE: "Très urgente",
};

export const CONFIDENTIALITE_LABELS: Record<Confidentialite, string> = {
  PUBLIC: "Public",
  INTERNE: "Interne",
  RESTREINT: "Restreint",
  CONFIDENTIEL: "Confidentiel",
};

export const TYPE_CONTACT_LABELS: Record<TypeContact, string> = {
  PERSONNE_PHYSIQUE: "Personne physique",
  PERSONNE_MORALE: "Personne morale",
};

export interface AvisModel {
  idAvis: number;
  courrier?: CourrierModel;
  demandeur?: UtilisateurModel;
  destinataire?: UtilisateurModel;
  instruction?: string;
  reponse?: string;
  dateDemande: string;
  dateReponse?: string;
  statut: string;
}

export interface VisaModel {
  idVisa: number;
  courrier?: CourrierModel;
  signataire?: UtilisateurModel;
  ordre: number;
  statut: string;
  commentaire?: string;
  dateVisa?: string;
}

export interface AccuseReceptionModel {
  idAccuse: number;
  courrier?: CourrierModel;
  numero: string;
  dateGeneration: string;
  generePar?: UtilisateurModel;
  destinataireExterne?: string;
  envoye: boolean;
}

export type StatutReponse = "BROUILLON" | "EN_VALIDATION" | "VALIDE" | "SIGNE";

export interface ProjetReponseModel {
  idProjetReponse: number;
  courrier?: CourrierModel;
  contenuHtml?: string;
  contenuTexte?: string;
  statut: StatutReponse;
  auteur?: UtilisateurModel;
  versionCourante: number;
  dateCreation: string;
  dateModification?: string;
}

export interface VersionReponseModel {
  idVersion: number;
  idProjetReponse: number;
  numeroVersion: number;
  contenuHtml?: string;
  contenuTexte?: string;
  auteur?: UtilisateurModel;
  dateVersion: string;
}

export type StatutDocumentaire = "A_CLASSER" | "VERSE" | "ARCHIVE";

export interface ClassificationBrefModel {
  id: number;
  code: string;
  libelle: string;
}

export interface ClassificationNodeModel {
  id: number;
  idParent?: number | null;
  code: string;
  libelle: string;
  type: string;
  ordre?: number;
  actif?: boolean;
}

export interface DocumentCourrierModel {
  idDocument: number;
  nomFichier: string;
  url: string;
  dateAjout: string;
  format?: string;
  typeDocument?: string;
  statutDocumentaire?: StatutDocumentaire;
  classification?: ClassificationBrefModel | null;
}

export interface SuggestionClassementModel {
  idClassification: number | null;
  libelle: string | null;
  chemin: string | null;
  motif: string | null;
}

export interface VerserCourrierCommand {
  idClassification: number;
  documentIds?: number[] | null;
  inclureReponse?: boolean | null;
  inclureAR?: boolean | null;
  inclureAnnexes?: boolean | null;
}

export interface VersementCourrierResult {
  idCourrier: number;
  idClassification: number;
  nbDocumentsVerses: number;
  documentIds: number[];
}

export type TypeRelationCourrier = "REPONSE_A";

export interface CourrierLieModel {
  idCourrier: number;
  numeroChrono: string;
  sens: SensCourrier;
  objet: string;
  statut: StatutCourrier;
  dateCourrier?: string | null;
}

export interface CourrierRelationsModel {
  enReponseA: CourrierLieModel[];
  reponsesEmises: CourrierLieModel[];
}

export interface GenererSortantCommand {
  idTypeCourrier?: number;
  idDestinataire?: number;
  objet?: string;
}

export interface JournalAuditModel {
  idJournal: number;
  idUtilisateur?: number;
  action: string;
  entite: string;
  idEntite: number;
  details?: string;
  dateAction: string;
}

export const STATUT_REPONSE_LABELS: Record<StatutReponse, string> = {
  BROUILLON: "Brouillon",
  EN_VALIDATION: "En validation",
  VALIDE: "Validé",
  SIGNE: "Signé",
};

export const BANNETTES: { code: string; label: string }[] = [
  { code: "A_VALIDER", label: "À valider" },
  { code: "A_TRAITER", label: "À traiter" },
  { code: "A_ENVOYER", label: "À envoyer" },
  { code: "EN_ATTENTE", label: "En attente" },
  { code: "CLOTURES", label: "Clôturés" },
];

export function nomAffichageContact(contact?: ContactModel | null): string {
  if (!contact) return "—";
  if (contact.organisation && contact.organisation.trim().length > 0) {
    return contact.organisation;
  }
  const complet = `${contact.prenom ?? ""} ${contact.nom ?? ""}`.trim();
  return complet.length > 0 ? complet : `Contact #${contact.idContact}`;
}


export type StatutTransfert = "EN_COURS" | "TRAITE" | "A_MODIFIE" | "CLOTURE";

export const STATUT_TRANSFERT_LABELS: Record<StatutTransfert, string> = {
  EN_COURS: "En cours",
  TRAITE: "Traité",
  A_MODIFIE: "À modifier",
  CLOTURE: "Clôturé",
};

export interface TransfertCourrierModel {
  id?: number;
  idCourrier: number;
  serviceSource?: ServiceModel | null;
  serviceCible?: ServiceModel | null;
  responsableCible?: UtilisateurModel | null;
  initiateur?: UtilisateurModel | null;
  statut: StatutTransfert | string;
  observation?: string | null;
  motifCloture?: string | null;
  dateTransfert: string;
  dateCloture?: string | null;
  cloturePar?: UtilisateurModel | null;
  commentaireModification?: string | null;
  dateTraitement?: string | null;
  traitePar?: UtilisateurModel | null;
  dateModificationDemandee?: string | null;
  modificationDemandeePar?: UtilisateurModel | null;
}

export interface TransfertCourrierCommand {
  idServiceCible: number;
  idResponsableCible: number;
  observation?: string;
}

export interface ClotureTransfertCommand {
  motif?: string;
}

export interface DemandeModificationTransfertCommand {
  commentaire: string;
}
