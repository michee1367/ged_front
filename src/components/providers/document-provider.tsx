"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  apiDelete,
  apiFetch,
  apiGet,
  apiGetBlob,
  apiPost,
  apiPut,
  getAuthHeaders,
} from "@/lib/api-client";
import type {
  AjouterDocumentCommand,
  ClassificationNodeModel,
  CreerClassificationCommand,
  DeplacerClassificationCommand,
  DocumentAuditModel,
  DocumentModel,
  DocumentQuery,
  ModifierClassificationCommand,
  ModifierMetadonneesCommand,
  PagedResult,
  SuggestionClassementModel,
  VersementCourrierResult,
  VerserCourrierCommand,
} from "@/types/document";

interface DocumentContextType {
  classifications: ClassificationNodeModel[];
  chargerClassifications: () => Promise<ClassificationNodeModel[]>;
  listerDocuments: (query?: DocumentQuery) => Promise<PagedResult<DocumentModel>>;
  listerAClasser: (page?: number, perPage?: number) => Promise<PagedResult<DocumentModel>>;
  countAClasser: () => Promise<number>;
  detailDocument: (id: number) => Promise<DocumentModel>;
  telechargerDocument: (id: number) => Promise<Blob>;
  ajouterDocument: (command: AjouterDocumentCommand) => Promise<DocumentModel>;
  modifierMetadonnees: (id: number, command: ModifierMetadonneesCommand) => Promise<DocumentModel>;
  classerDocument: (id: number, idClassification: number) => Promise<DocumentModel>;
  verserDocument: (id: number) => Promise<DocumentModel>;
  archiverDocument: (id: number) => Promise<DocumentModel>;
  auditDocument: (id: number) => Promise<DocumentAuditModel[]>;
  suggestionClassementCourrier: (idCourrier: number) => Promise<SuggestionClassementModel>;
  verserCourrier: (idCourrier: number, command: VerserCourrierCommand) => Promise<VersementCourrierResult>;
  creerClassification: (command: CreerClassificationCommand) => Promise<ClassificationNodeModel>;
  modifierClassification: (id: number, command: ModifierClassificationCommand) => Promise<ClassificationNodeModel>;
  deplacerClassification: (id: number, command: DeplacerClassificationCommand) => Promise<ClassificationNodeModel>;
  desactiverClassification: (id: number) => Promise<ClassificationNodeModel>;
}

const DocumentContext = createContext<DocumentContextType | null>(null);

function queryString(query: DocumentQuery = {}): string {
  const params = new URLSearchParams();
  const values: Record<string, string | number | boolean | undefined> = {
    q: query.q,
    origine: query.origine,
    statut: query.statut,
    confidentialite: query.confidentialite,
    idClassification: query.idClassification,
    idServiceProprietaire: query.idServiceProprietaire,
    idCourrier: query.idCourrier,
    nonClasse: query.nonClasse,
    dateDebut: query.dateDebut,
    dateFin: query.dateFin,
    page: query.page ?? 1,
    per_page: query.perPage ?? 20,
  };
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  return params.toString();
}

export function DocumentProvider({ children }: { children: ReactNode }) {
  const [classifications, setClassifications] = useState<ClassificationNodeModel[]>([]);

  const chargerClassifications = useCallback(async () => {
    const data = await apiGet<ClassificationNodeModel[]>("/classifications");
    setClassifications(data);
    return data;
  }, []);

  const listerDocuments = useCallback(
    (query: DocumentQuery = {}) => apiGet<PagedResult<DocumentModel>>(`/documents/recherche?${queryString(query)}`),
    []
  );

  const listerAClasser = useCallback(
    (page = 1, perPage = 20) =>
      apiGet<PagedResult<DocumentModel>>(`/documents/a-classer?page=${page}&per_page=${perPage}`),
    []
  );

  const countAClasser = useCallback(() => apiGet<number>("/documents/a-classer/count"), []);

  const detailDocument = useCallback((id: number) => apiGet<DocumentModel>(`/documents/${id}`), []);

  const telechargerDocument = useCallback((id: number) => apiGetBlob(`/documents/${id}/download`), []);

  const ajouterDocument = useCallback(async (command: AjouterDocumentCommand) => {
    const form = new FormData();
    form.append("fichier", command.fichier);
    form.append("titre", command.titre);
    if (command.description) form.append("description", command.description);
    if (command.motsCles) form.append("motsCles", command.motsCles);
    if (command.confidentialite) form.append("confidentialite", command.confidentialite);
    if (command.idClassification) form.append("idClassification", String(command.idClassification));
    if (command.typeDocument) form.append("typeDocument", command.typeDocument);
    return apiFetch<DocumentModel>("/documents", {
      method: "POST",
      headers: getAuthHeaders(false),
      body: form,
    });
  }, []);

  const modifierMetadonnees = useCallback(
    (id: number, command: ModifierMetadonneesCommand) =>
      apiPut<DocumentModel>(`/documents/${id}/metadata`, command),
    []
  );

  const classerDocument = useCallback(
    (id: number, idClassification: number) =>
      apiPost<DocumentModel>(`/documents/${id}/classer`, { idClassification }),
    []
  );

  const verserDocument = useCallback(
    (id: number) => apiPost<DocumentModel>(`/documents/${id}/verser`),
    []
  );

  const archiverDocument = useCallback(
    (id: number) => apiPost<DocumentModel>(`/documents/${id}/archiver`),
    []
  );

  const auditDocument = useCallback((id: number) => apiGet<DocumentAuditModel[]>(`/documents/${id}/audit`), []);

  const suggestionClassementCourrier = useCallback(
    (idCourrier: number) => apiGet<SuggestionClassementModel>(`/courriers/${idCourrier}/suggestion-classement`),
    []
  );

  const verserCourrier = useCallback(
    (idCourrier: number, command: VerserCourrierCommand) =>
      apiPost<VersementCourrierResult>(`/courriers/${idCourrier}/verser-ged`, command),
    []
  );

  const creerClassification = useCallback(async (command: CreerClassificationCommand) => {
    const node = await apiPost<ClassificationNodeModel>("/classifications", command);
    await chargerClassifications();
    return node;
  }, [chargerClassifications]);

  const modifierClassification = useCallback(async (id: number, command: ModifierClassificationCommand) => {
    const node = await apiPut<ClassificationNodeModel>(`/classifications/${id}`, command);
    await chargerClassifications();
    return node;
  }, [chargerClassifications]);

  const deplacerClassification = useCallback(async (id: number, command: DeplacerClassificationCommand) => {
    const node = await apiPost<ClassificationNodeModel>(`/classifications/${id}/deplacer`, command);
    await chargerClassifications();
    return node;
  }, [chargerClassifications]);

  const desactiverClassification = useCallback(async (id: number) => {
    const node = await apiDelete<ClassificationNodeModel>(`/classifications/${id}`);
    await chargerClassifications();
    return node;
  }, [chargerClassifications]);

  const value = useMemo<DocumentContextType>(() => ({
    classifications,
    chargerClassifications,
    listerDocuments,
    listerAClasser,
    countAClasser,
    detailDocument,
    telechargerDocument,
    ajouterDocument,
    modifierMetadonnees,
    classerDocument,
    verserDocument,
    archiverDocument,
    auditDocument,
    suggestionClassementCourrier,
    verserCourrier,
    creerClassification,
    modifierClassification,
    deplacerClassification,
    desactiverClassification,
  }), [
    classifications,
    chargerClassifications,
    listerDocuments,
    listerAClasser,
    countAClasser,
    detailDocument,
    telechargerDocument,
    ajouterDocument,
    modifierMetadonnees,
    classerDocument,
    verserDocument,
    archiverDocument,
    auditDocument,
    suggestionClassementCourrier,
    verserCourrier,
    creerClassification,
    modifierClassification,
    deplacerClassification,
    desactiverClassification,
  ]);

  return <DocumentContext.Provider value={value}>{children}</DocumentContext.Provider>;
}

export function useDocument(): DocumentContextType {
  const ctx = useContext(DocumentContext);
  if (!ctx) throw new Error("useDocument must be used within DocumentProvider");
  return ctx;
}
