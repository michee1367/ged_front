export type StatutDocumentaire = "A_CLASSER" | "VERSE" | "ARCHIVE";
export type OrigineDocument = "COURRIER" | "DOSSIER" | "INTERNE" | "IMPORT";
export type Confidentialite = "PUBLIC" | "INTERNE" | "RESTREINT" | "CONFIDENTIEL";
export type TypeClassification =
  | "RACINE"
  | "DIRECTION"
  | "SERVICE"
  | "ACTIVITE"
  | "AFFAIRE"
  | "ANNEE"
  | "ANCIEN_DOSSIER";

export interface PagedResult<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  isLast: boolean;
}

export interface UtilisateurBrefModel {
  idUtilisateur?: number;
  nom?: string;
  postNom?: string;
  prenom?: string;
  email?: string;
}

export interface ServiceBrefModel {
  idService?: number;
  nom?: string;
  code?: string;
}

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
  type: TypeClassification;
  idService?: number | null;
  ordre?: number;
  actif?: boolean;
  dateCreation?: string;
}

export interface DocumentModel {
  idDocument: number;
  nomFichier: string;
  cheminStockage?: string;
  dateAjout: string;
  format?: string | null;
  dossier?: { idDossier?: number; numeroDossier?: string; objet?: string } | null;
  idCourrier?: number | null;
  typeDocument?: string | null;
  classification?: ClassificationNodeModel | null;
  origine: OrigineDocument;
  statutDocumentaire: StatutDocumentaire;
  confidentialite: Confidentialite;
  auteur?: UtilisateurBrefModel | null;
  serviceProprietaire?: ServiceBrefModel | null;
  description?: string | null;
  motsCles?: string | null;
  hashSha256?: string | null;
  dateVersement?: string | null;
  dateArchivage?: string | null;
}

export interface DocumentAuditModel {
  id?: number;
  idDocument?: number;
  document?: DocumentModel | null;
  acteur?: UtilisateurBrefModel | null;
  action: string;
  detail?: string | null;
  dateAction: string;
}

export interface DocumentQuery {
  q?: string;
  origine?: OrigineDocument;
  statut?: StatutDocumentaire;
  confidentialite?: Confidentialite;
  idClassification?: number;
  idServiceProprietaire?: number;
  idCourrier?: number;
  nonClasse?: boolean;
  dateDebut?: string;
  dateFin?: string;
  page?: number;
  perPage?: number;
}

export interface AjouterDocumentCommand {
  titre: string;
  fichier: File;
  description?: string;
  motsCles?: string;
  confidentialite?: Confidentialite;
  idClassification?: number;
  typeDocument?: string;
}

export interface ModifierMetadonneesCommand {
  titre: string;
  description?: string;
  motsCles?: string;
  confidentialite: Confidentialite;
  typeDocument?: string;
}

export interface CreerClassificationCommand {
  idParent?: number | null;
  code: string;
  libelle: string;
  type: TypeClassification;
  idService?: number | null;
  ordre?: number;
}

export interface ModifierClassificationCommand {
  code: string;
  libelle: string;
  type: TypeClassification;
  idService?: number | null;
  ordre?: number;
  actif: boolean;
}

export interface DeplacerClassificationCommand {
  idParent: number | null;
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

export const STATUT_DOCUMENTAIRE_LABELS: Record<StatutDocumentaire, string> = {
  A_CLASSER: "À classer",
  VERSE: "Versé",
  ARCHIVE: "Archivé",
};

export const ORIGINE_DOCUMENT_LABELS: Record<OrigineDocument, string> = {
  COURRIER: "Courrier",
  DOSSIER: "Dossier",
  INTERNE: "Interne",
  IMPORT: "Import",
};

export const CONFIDENTIALITE_LABELS: Record<Confidentialite, string> = {
  PUBLIC: "Public",
  INTERNE: "Interne",
  RESTREINT: "Restreint",
  CONFIDENTIEL: "Confidentiel",
};

export const TYPE_CLASSIFICATION_LABELS: Record<TypeClassification, string> = {
  RACINE: "Racine",
  DIRECTION: "Direction",
  SERVICE: "Service",
  ACTIVITE: "Activité",
  AFFAIRE: "Affaire",
  ANNEE: "Année",
  ANCIEN_DOSSIER: "Ancien dossier",
};
