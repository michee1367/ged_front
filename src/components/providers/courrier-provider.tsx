"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiGet, apiPost, apiPut } from "@/lib/api-client";
import { useAuth } from "./auth-provider";
import type {
  AccuseReceptionModel,
  AvisModel,
  BannetteCompteur,
  ContactCommand,
  ContactModel,
  CourrierLieModel,
  CourrierModel,
  CourrierRelationsModel,
  DocumentCourrierModel,
  EnregistrerCourrierCommand,
  GenererSortantCommand,
  JournalAuditModel,
  PagedResult,
  ProjetReponseModel,
  ClassificationNodeModel,
  SuggestionClassementModel,
  TypeCourrierModel,
  VersionReponseModel,
  VersementCourrierResult,
  VerserCourrierCommand,
  VisaModel,
  TransfertCourrierModel,
  TransfertCourrierCommand,
  ClotureTransfertCommand,
  DemandeModificationTransfertCommand,
} from "@/types/courrier";

export interface RechercheCourrierParams {
  q?: string;
  sens?: string;
  statut?: string;
  priorite?: string;
  idService?: number;
  idTypeCourrier?: number;
  dateDebut?: string;
  dateFin?: string;
  page?: number;
  perPage?: number;
  inclureSousServices?: boolean;
}

interface CourrierContextType {
  isReady: boolean;
  types: TypeCourrierModel[];
  contacts: ContactModel[];
  bannettes: BannetteCompteur[];
  chargerReferentiels: () => Promise<void>;
  chargerBannettes: (inclureSousServices?: boolean) => Promise<BannetteCompteur[]>;
  listerBannette: (code: string, page?: number, perPage?: number, inclureSousServices?: boolean) => Promise<PagedResult<CourrierModel>>;
  rechercherCourriers: (params: RechercheCourrierParams) => Promise<PagedResult<CourrierModel>>;
  unCourrier: (id: number) => Promise<CourrierModel>;
  creerCourrier: (command: EnregistrerCourrierCommand) => Promise<CourrierModel>;
  modifierCourrier: (id: number, command: EnregistrerCourrierCommand) => Promise<CourrierModel>;
  validerCourrier: (id: number) => Promise<CourrierModel>;
  rejeterCourrier: (id: number, motif: string) => Promise<CourrierModel>;
  creerContact: (command: ContactCommand) => Promise<ContactModel>;
  traiterCourrier: (id: number) => Promise<CourrierModel>;
  classerCourrier: (id: number, idClassification: number) => Promise<CourrierModel>;
  changerStatutCourrier: (id: number, statut: string) => Promise<CourrierModel>;
  envoyerCourrier: (id: number) => Promise<CourrierModel>;
  cloturerCourrier: (id: number) => Promise<CourrierModel>;
  transmettreCourrier: (id: number, command: TransfertCourrierCommand) => Promise<TransfertCourrierModel>;
  listerTransfertsCourrier: (id: number) => Promise<TransfertCourrierModel[]>;
  marquerTransfertTraite: (idTransfert: number) => Promise<TransfertCourrierModel>;
  demanderModificationTransfert: (idTransfert: number, command: DemandeModificationTransfertCommand) => Promise<TransfertCourrierModel>;
  cloreTransfert: (idTransfert: number, command?: ClotureTransfertCommand) => Promise<TransfertCourrierModel>;
  listerAvis: (idCourrier: number) => Promise<AvisModel[]>;
  demanderAvis: (idCourrier: number, idDestinataire: number, instruction: string) => Promise<AvisModel>;
  repondreAvis: (idAvis: number, reponse: string) => Promise<AvisModel>;
  listerVisas: (idCourrier: number) => Promise<VisaModel[]>;
  demanderVisas: (idCourrier: number, idSignataires: number[]) => Promise<VisaModel[]>;
  viser: (idVisa: number, statut: string, commentaire?: string) => Promise<VisaModel>;
  supprimerVisa: (idVisa: number) => Promise<void>;
  genererAR: (idCourrier: number, destinataireExterne?: string) => Promise<AccuseReceptionModel>;
  marquerEnvoyeAR: (idAccuse: number) => Promise<AccuseReceptionModel>;
  getProjetReponse: (idCourrier: number) => Promise<ProjetReponseModel | null>;
  enregistrerProjetReponse: (idCourrier: number, contenuHtml: string, contenuTexte: string) => Promise<ProjetReponseModel>;
  validerProjetReponse: (idProjet: number) => Promise<ProjetReponseModel>;
  listerVersionsProjet: (idProjet: number) => Promise<VersionReponseModel[]>;
  listerDocumentsCourrier: (idCourrier: number, typeDocument?: string, page?: number, perPage?: number) => Promise<PagedResult<DocumentCourrierModel>>;
  joindreDocumentCourrier: (idCourrier: number, titre: string, file: File, typeDocument?: string) => Promise<DocumentCourrierModel>;
  telechargerDocumentCourrier: (idDocument: number) => Promise<Blob>;
  listerClassificationsGed: () => Promise<ClassificationNodeModel[]>;
  suggestionClassementCourrier: (idCourrier: number) => Promise<SuggestionClassementModel>;
  verserCourrierGed: (idCourrier: number, command: VerserCourrierCommand) => Promise<VersementCourrierResult>;
  listerRelationsCourrier: (idCourrier: number) => Promise<CourrierRelationsModel>;
  genererCourrierSortant: (idProjet: number, command?: GenererSortantCommand) => Promise<CourrierModel>;
  listerJournalCourrier: (idCourrier: number, page?: number, perPage?: number) => Promise<PagedResult<JournalAuditModel>>;
}

const CourrierContext = createContext<CourrierContextType | null>(null);

export function CourrierProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [types, setTypes] = useState<TypeCourrierModel[]>([]);
  const [contacts, setContacts] = useState<ContactModel[]>([]);
  const [bannettes, setBannettes] = useState<BannetteCompteur[]>([]);

  const isReady = Boolean(token);

  const chargerReferentiels = useCallback(async () => {
    const [typesData, contactsData] = await Promise.all([
      apiGet<TypeCourrierModel[]>("/referentiels/courriers/types/tous"),
      apiGet<PagedResult<ContactModel>>("/referentiels/courriers/contacts?page=1&per_page=200"),
    ]);
    setTypes(typesData ?? []);
    setContacts(contactsData?.content ?? []);
  }, []);

  const chargerBannettes = useCallback(async (inclureSousServices = false) => {
    const data = await apiGet<BannetteCompteur[]>(`/courriers/bannettes?inclureSousServices=${inclureSousServices ? "true" : "false"}`);
    const liste = data ?? [];
    setBannettes(liste);
    return liste;
  }, []);

  const listerBannette = useCallback(
    (code: string, page = 1, perPage = 20, inclureSousServices = false) =>
      apiGet<PagedResult<CourrierModel>>(
        `/courriers/bannettes/${encodeURIComponent(code)}?page=${page}&per_page=${perPage}&inclureSousServices=${inclureSousServices ? "true" : "false"}`
      ),
    []
  );

  const rechercherCourriers = useCallback((params: RechercheCourrierParams) => {
    const search = new URLSearchParams();
    if (params.q) search.set("q", params.q);
    if (params.sens) search.set("sens", params.sens);
    if (params.statut) search.set("statut", params.statut);
    if (params.priorite) search.set("priorite", params.priorite);
    if (params.idService) search.set("idService", String(params.idService));
    if (params.idTypeCourrier) search.set("idTypeCourrier", String(params.idTypeCourrier));
    if (params.dateDebut) search.set("dateDebut", params.dateDebut);
    if (params.dateFin) search.set("dateFin", params.dateFin);
    search.set("page", String(params.page ?? 1));
    search.set("per_page", String(params.perPage ?? 20));
    search.set("inclureSousServices", params.inclureSousServices ? "true" : "false");
    return apiGet<PagedResult<CourrierModel>>(`/courriers/recherche?${search.toString()}`);
  }, []);

  const unCourrier = useCallback(
    (id: number) => apiGet<CourrierModel>(`/courriers/${id}`),
    []
  );

  const creerCourrier = useCallback(
    (command: EnregistrerCourrierCommand) => apiPost<CourrierModel>("/courriers", command),
    []
  );

  const modifierCourrier = useCallback(
    (id: number, command: EnregistrerCourrierCommand) => apiPut<CourrierModel>(`/courriers/${id}`, command),
    []
  );

  const validerCourrier = useCallback(
    (id: number) => apiPost<CourrierModel>(`/courriers/${id}/valider`),
    []
  );

  const rejeterCourrier = useCallback(
    (id: number, motif: string) => apiPost<CourrierModel>(`/courriers/${id}/rejeter`, { motif }),
    []
  );

  const creerContact = useCallback(async (command: ContactCommand) => {
    const contact = await apiPost<ContactModel>("/referentiels/courriers/contacts", command);
    setContacts((prev) => [...prev, contact]);
    return contact;
  }, []);

  const traiterCourrier = useCallback((id: number) => apiPost<CourrierModel>(`/courriers/${id}/traiter`), []);
  const classerCourrier = useCallback((id: number, idClassification: number) => apiPost<CourrierModel>(`/courriers/${id}/classer`, { idClassification }), []);
  const changerStatutCourrier = useCallback((id: number, statut: string) => apiPost<CourrierModel>(`/courriers/${id}/statut`, { statut }), []);
  const envoyerCourrier = useCallback((id: number) => apiPost<CourrierModel>(`/courriers/${id}/envoyer`), []);
  const cloturerCourrier = useCallback((id: number) => apiPost<CourrierModel>(`/courriers/${id}/cloturer`), []);

  const transmettreCourrier = useCallback((id: number, command: TransfertCourrierCommand) => apiPost<TransfertCourrierModel>(`/courriers/${id}/transferts`, command), []);
  const listerTransfertsCourrier = useCallback((id: number) => apiGet<TransfertCourrierModel[]>(`/courriers/${id}/transferts`), []);
  const marquerTransfertTraite = useCallback((idTransfert: number) => apiPost<TransfertCourrierModel>(`/transferts/${idTransfert}/traiter`, {}), []);
  const demanderModificationTransfert = useCallback((idTransfert: number, command: DemandeModificationTransfertCommand) => apiPost<TransfertCourrierModel>(`/transferts/${idTransfert}/demander-modification`, command), []);
  const cloreTransfert = useCallback((idTransfert: number, command?: ClotureTransfertCommand) => apiPost<TransfertCourrierModel>(`/transferts/${idTransfert}/clore`, command ?? {}), []);

  const listerAvis = useCallback((idCourrier: number) => apiGet<AvisModel[]>(`/courriers/${idCourrier}/avis`), []);
  const demanderAvis = useCallback((idCourrier: number, idDestinataire: number, instruction: string) => apiPost<AvisModel>(`/courriers/${idCourrier}/avis`, { idDestinataire, instruction }), []);
  const repondreAvis = useCallback((idAvis: number, reponse: string) => apiPost<AvisModel>(`/avis/${idAvis}/repondre`, { reponse }), []);

  const listerVisas = useCallback((idCourrier: number) => apiGet<VisaModel[]>(`/courriers/${idCourrier}/visas`), []);
  const demanderVisas = useCallback((idCourrier: number, idSignataires: number[]) => apiPost<VisaModel[]>(`/courriers/${idCourrier}/visas`, { idSignataires }), []);
  const viser = useCallback((idVisa: number, statut: string, commentaire?: string) => apiPost<VisaModel>(`/visas/${idVisa}/viser`, { statut, commentaire }), []);
  const supprimerVisa = useCallback((idVisa: number) => apiPost<void>(`/visas/${idVisa}/supprimer`), []);

  const genererAR = useCallback((idCourrier: number, destinataireExterne?: string) => apiPost<AccuseReceptionModel>(`/courriers/${idCourrier}/accuse-reception`, { destinataireExterne }), []);
  const marquerEnvoyeAR = useCallback((idAccuse: number) => apiPost<AccuseReceptionModel>(`/accuses-reception/${idAccuse}/marquer-envoye`), []);

  const getProjetReponse = useCallback((idCourrier: number) => apiGet<ProjetReponseModel | null>(`/courriers/${idCourrier}/projet-reponse`), []);
  const enregistrerProjetReponse = useCallback((idCourrier: number, contenuHtml: string, contenuTexte: string) => apiPost<ProjetReponseModel>(`/courriers/${idCourrier}/projet-reponse`, { contenuHtml, contenuTexte }), []);
  const validerProjetReponse = useCallback((idProjet: number) => apiPost<ProjetReponseModel>(`/projets-reponse/${idProjet}/valider`), []);
  const listerVersionsProjet = useCallback((idProjet: number) => apiGet<VersionReponseModel[]>(`/projets-reponse/${idProjet}/versions`), []);

  const listerDocumentsCourrier = useCallback((idCourrier: number, typeDocument?: string, page = 1, perPage = 20) => {
    const type = typeDocument ? `&typeDocument=${encodeURIComponent(typeDocument)}` : "";
    return apiGet<PagedResult<DocumentCourrierModel>>(`/courriers/${idCourrier}/documents?page=${page}&per_page=${perPage}${type}`);
  }, []);
  
  const joindreDocumentCourrier = useCallback(async (idCourrier: number, titre: string, file: File, typeDocument = "PIECE_JOINTE"): Promise<DocumentCourrierModel> => {
    const t = typeof window !== "undefined" ? localStorage.getItem("jwt_token") : null;
    const formData = new FormData();
    formData.append("fichier", file);
    const res = await fetch(`http://localhost:8182/api/v1/courriers/${idCourrier}/documents?titre=${encodeURIComponent(titre)}&typeDocument=${encodeURIComponent(typeDocument)}`, {
      method: "POST",
      headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}) },
      body: formData,
    });
    if (!res.ok) throw new Error("Erreur d'envoi du document courrier");
    return res.json();
  }, []);

  const listerClassificationsGed = useCallback(() => apiGet<ClassificationNodeModel[]>("/classifications"), []);

  const suggestionClassementCourrier = useCallback(
    (idCourrier: number) => apiGet<SuggestionClassementModel>(`/courriers/${idCourrier}/suggestion-classement`),
    []
  );

  const verserCourrierGed = useCallback(
    (idCourrier: number, command: VerserCourrierCommand) =>
      apiPost<VersementCourrierResult>(`/courriers/${idCourrier}/verser-ged`, command),
    []
  );

  const telechargerDocumentCourrier = useCallback(async (idDocument: number): Promise<Blob> => {
    const t = typeof window !== "undefined" ? localStorage.getItem("jwt_token") : null;
    const res = await fetch(`http://localhost:8182/api/v1/documents/${idDocument}/download`, {
      headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    });
    if (!res.ok) throw new Error("Erreur de téléchargement du document");
    return res.blob();
  }, []);

  const listerRelationsCourrier = useCallback((idCourrier: number) => apiGet<CourrierRelationsModel>(`/courriers/${idCourrier}/relations`), []);

  const genererCourrierSortant = useCallback((idProjet: number, command?: GenererSortantCommand) => apiPost<CourrierModel>(`/projets-reponse/${idProjet}/generer-sortant`, command ?? {}), []);

  const listerJournalCourrier = useCallback((idCourrier: number, page = 1, perPage = 20) => apiGet<PagedResult<JournalAuditModel>>(`/courriers/${idCourrier}/journal?page=${page}&per_page=${perPage}`), []);

  const value = useMemo(
    () => ({
      isReady,
      types,
      contacts,
      bannettes,
      chargerReferentiels,
      chargerBannettes,
      listerBannette,
      rechercherCourriers,
      unCourrier,
      creerCourrier,
      modifierCourrier,
      validerCourrier,
      rejeterCourrier,
      creerContact,
      traiterCourrier,
      classerCourrier,
      changerStatutCourrier,
      envoyerCourrier,
      cloturerCourrier,
      transmettreCourrier,
      listerTransfertsCourrier,
      marquerTransfertTraite,
      demanderModificationTransfert,
      cloreTransfert,
      listerAvis,
      demanderAvis,
      repondreAvis,
      listerVisas,
      demanderVisas,
      viser,
      supprimerVisa,
      genererAR,
      marquerEnvoyeAR,
      getProjetReponse,
      enregistrerProjetReponse,
      validerProjetReponse,
      listerVersionsProjet,
      listerDocumentsCourrier,
      joindreDocumentCourrier,
      telechargerDocumentCourrier,
      listerClassificationsGed,
      suggestionClassementCourrier,
      verserCourrierGed,
      listerRelationsCourrier,
      genererCourrierSortant,
      listerJournalCourrier,
    }),
    [
      isReady,
      types,
      contacts,
      bannettes,
      chargerReferentiels,
      chargerBannettes,
      listerBannette,
      rechercherCourriers,
      unCourrier,
      creerCourrier,
      modifierCourrier,
      validerCourrier,
      rejeterCourrier,
      creerContact,
      traiterCourrier,
      classerCourrier,
      changerStatutCourrier,
      envoyerCourrier,
      cloturerCourrier,
      transmettreCourrier,
      listerTransfertsCourrier,
      marquerTransfertTraite,
      demanderModificationTransfert,
      cloreTransfert,
      listerAvis,
      demanderAvis,
      repondreAvis,
      listerVisas,
      demanderVisas,
      viser,
      supprimerVisa,
      genererAR,
      marquerEnvoyeAR,
      getProjetReponse,
      enregistrerProjetReponse,
      validerProjetReponse,
      listerVersionsProjet,
      listerDocumentsCourrier,
      joindreDocumentCourrier,
      telechargerDocumentCourrier,
      listerClassificationsGed,
      suggestionClassementCourrier,
      verserCourrierGed,
      listerRelationsCourrier,
      genererCourrierSortant,
      listerJournalCourrier,
    ]
  );

  return <CourrierContext.Provider value={value}>{children}</CourrierContext.Provider>;
}

export function useCourrier() {
  const ctx = useContext(CourrierContext);
  if (!ctx) throw new Error("useCourrier must be used within CourrierProvider");
  return ctx;
}
