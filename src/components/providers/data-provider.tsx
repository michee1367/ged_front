"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
  type ReactNode,
} from "react";
import { useAuth } from "./auth-provider";

// --- TYPES ALIGNÉS SUR LA SPÉCIFICATION OPENAPI GED ---

export type Role =
  | "MINISTRE"
  | "CABINET"
  | "SECRETAIRE_GENERAL"
  | "DIRECTEUR"
  | "CHEF_DIVISION"
  | "CHEF_BUREAU"
  | "SECRETAIRE_BUREAU"
  | "AGENT"
  | "ADMINISTRATEUR"
  | "VISIT";

export type Priorite = "NORMALE" | "URGENTE" | "TRES_URGENTE";
export const PRIORITIES_LABELS: Record<Priorite, string> = {
  NORMALE: "Normale",
  URGENTE: "Urgent",
  TRES_URGENTE: "Trés urgent"
};
export type StatutDossier = "RECU" | "EN_TRAITEMENT" | "EN_ATTENTE" | "TRAITE" | "CLOTURE";
// Map pour formater les libellés d'affichage
export const ROLE_LABELS: Record<Role, string> = {
  MINISTRE: "Ministre",
  CABINET: "Cabinet",
  SECRETAIRE_GENERAL: "Secrétaire Général",
  DIRECTEUR: "Directeur",
  CHEF_DIVISION: "Chef de Division",
  CHEF_BUREAU: "Chef de Bureau",
  SECRETAIRE_BUREAU: "Secrétaire de Bureau",
  AGENT: "Agent / Opérateur",
  ADMINISTRATEUR: "Administrateur System",
  VISIT: "Visiteur",
};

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
  roles?: Role[];
  actif?: boolean;
  service?: ServiceModel;
}

export interface ReponseDossier {
  idDossier?: number;
  numeroDossier?: string;
  objet?: string;
  dateReception?: string;
  echeance?: string;
  priorite?: Priorite;
  statutActuel?: StatutDossier;
  idAgent?: number;
  nomsAgent?: string;
  idService?: number;
  nomService?: string;
}
export interface ReponseReponse {
  idReponse?: number;
  dossier?: ReponseDossier;
  contenu?: string;
}
export interface ReponseCommentaire {
  idCommentaire?: number;
  dossier?: ReponseDossier;
  contenu?: string;
}

export interface HistoriqueTransmissionModel {
  idHistorique?: number;
  dateHeureTransmission?: string;
  actionEffectuee?: string;
  commentaire?: string;
  statutApresAction?: StatutDossier;
  expediteur?: UtilisateurModel;
  destinataire?: UtilisateurModel;
  serviceExpediteur?: ServiceModel;
  serviceDestinataire?: ServiceModel;
}

export interface ReponseDocument {
  idDocument?: number;
  nomFichier?: string;
  url?: string;
  dateAjout?: string;
  format?: string;
  idDossier?: number;
  objetDossier?: string;
  dateReception?: string;
}

export interface EnregistrerDossierCommand {
  objet: string;
  expediteurOrigineId?: number;
  echeance?: string;
  priorite?: Priorite;
}
export interface ModifierDossierCommand {
  objet: string;
  status?: StatutDossier;
  echeance?: string;
  priorite?: Priorite;
}

export interface TransmettreDossierCommand {
  idDossier?: number;
  idDestinateur?: number;
  idServiceDestinataire?: number;
  observation?: string;
}
export interface CreerServiceCommand {
  nom?: string;
  code?: string;
  typeService?: ServiceModel["typeService"];
  idParent?: number | null;
}

export interface ModifierUtilisateurCommand {
  nom?: string;
  postNom?: string;
  prenom?: string;
  phoneNumber?: string;
  email?: string;
  motDePasse?: string;
  roles?: Role[];
  actif?: boolean;
  idService?: number;
}

export interface ModifierStatutDto {
  actif: boolean;
}

export interface KpisDashboard {
  totalDossiers: number;
  totalDocuments: number;
  totalServicesRattaches: number;
  totalUtilisateurs: number;
  totalDossiersEncours: number;
  totalDossiersTraites: number;
  totalDossiersArchivees: number;
  totalDossiersUrgents: number;
}

interface GEDContextType {
  isReady: boolean;
  utilisateurs: UtilisateurModel[];
  services: ServiceModel[];
  // action global
  //reintialization:() => Promise<void>;
  // Actions Auth
  login: (username: string, password: string) => Promise<string>;
  loadServicesAndUtilisateurs: (page?: number, perPage?: number) => Promise<void>;
  // Action service
  creerService: (command: CreerServiceCommand) =>  Promise<ServiceModel>;
  modifierService: (id: number, command: CreerServiceCommand) => Promise<ServiceModel>;

  // Actions utilisateurs
  modifierUtilisateur: (id: number, command: ModifierUtilisateurCommand) => Promise<UtilisateurModel>;
  modifierStatutUtilisateur: (id: number, actif: boolean) => Promise<UtilisateurModel>;

  // Action dashboard
  getKpis: () => Promise<KpisDashboard>;
}

const GEDContext = createContext<GEDContextType | null>(null);
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("jwt_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export function GEDProvider({ children }: { children: ReactNode }) {
  const { accessLevel, token } = useAuth();
  const [loadedToken, setLoadedToken] = useState<string | null>(null);

  // Dérivé plutôt que stocké : évite un `setState` synchrone dans l'effet.
  const isReady = accessLevel !== "AUTORISE" || loadedToken === token;
  const [utilisateurs, setUtilisateurs] = useState<UtilisateurModel[]>([]);
  const [services, setServices] = useState<ServiceModel[]>([]);

  // Chargement des données : uniquement lorsqu'une session autorisée existe.
  // Déclaré après les callbacks (voir plus bas) pour éviter une référence
  // antérieure à l'initialisation.

  // Auth: Login
  const login = useCallback(async (username: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) throw new Error("Échec d'authentification");
    
    const data = await res.json();
    if (data.accessToken) {
      localStorage.setItem("jwt_token", data.accessToken);
    }
    return data.accessToken;
  }, []);

  const loadServicesAndUtilisateurs = useCallback
     ( async (page = 1, perPage = 50) => {
      try {
        const headers = getAuthHeaders();
        const [resUsers, resServices] = await Promise.all([
          fetch(`${API_BASE_URL}/utilisateurs?per_page=100`, { headers }),
          fetch(`${API_BASE_URL}/services?per_page=100`, { headers }),
        ]);

        if (resUsers.ok) {
          const data = await resUsers.json();
          setUtilisateurs(data.content || []);
        }
        if (resServices.ok) {
          const data = await resServices.json();
          setServices(data.content || []);
        }
      } catch (error) {
        console.error("Erreur lors de l'initialisation de l'API GED", error);
      } finally {
        if (token) setLoadedToken(token);
      }
    },
    [token]
  );

  const creerService = useCallback(async (command: CreerServiceCommand): Promise<ServiceModel> => {
    const res = await fetch(`${API_BASE_URL}/services`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(command),
    });
    if (!res.ok) throw new Error("Erreur lors de la création du service");
    const newService: ServiceModel = await res.json();
    setServices((prev) => [newService, ...prev]);
    return newService;
  }, []);
  const modifierService = useCallback(async (id: number, command: CreerServiceCommand): Promise<ServiceModel> => {
    const res = await fetch(`${API_BASE_URL}/services/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(command),
    });
    if (!res.ok) throw new Error("Erreur lors de la modification du service");
    const updated: ServiceModel = await res.json();
    setServices((prev) => prev.map((s) => (s.idService === id ? updated : s)));
    return updated;
  }, []);

  // Modifier un utilisateur
  const modifierUtilisateur = useCallback(async (id: number, command: ModifierUtilisateurCommand): Promise<UtilisateurModel> => {
    const res = await fetch(`${API_BASE_URL}/utilisateurs/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(command),
    });
    if (!res.ok) throw new Error("Erreur lors de la modification de l'utilisateur");
    const updated: UtilisateurModel = await res.json();
    setUtilisateurs((prev) => prev.map((u) => (u.idUtilisateur === id ? updated : u)));
    return updated;
  }, []);

  // Activer / désactiver un utilisateur
  const modifierStatutUtilisateur = useCallback(async (id: number, actif: boolean): Promise<UtilisateurModel> => {
    const res = await fetch(`${API_BASE_URL}/utilisateurs/${id}/statut`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ actif } satisfies ModifierStatutDto),
    });
    if (!res.ok) throw new Error("Erreur lors du changement de statut de l'utilisateur");
    const updated: UtilisateurModel = await res.json();
    setUtilisateurs((prev) => prev.map((u) => (u.idUtilisateur === id ? updated : u)));
    return updated;
  }, []);

  // KPIs du tableau de bord
  const getKpis = useCallback(async (): Promise<KpisDashboard> => {
    const res = await fetch(`${API_BASE_URL}/dashboard/kpis`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Erreur lors de la récupération des indicateurs");
    return res.json();
  }, []);

  const value = useMemo(
    () => ({
      isReady,
      utilisateurs,
      services,
      login,
      loadServicesAndUtilisateurs,
      creerService,
      modifierService,
      modifierUtilisateur,
      modifierStatutUtilisateur,
      getKpis
    }),
    [
      isReady,
      utilisateurs,
      services,
      loadServicesAndUtilisateurs,
      login,
      creerService,
      modifierService,
      modifierUtilisateur,
      modifierStatutUtilisateur,
      getKpis,
    ]
  );

  // Charge les données dès qu'une session autorisée est disponible, et
  // recharge à chaque nouveau jeton (nouvelle connexion). Sans session
  // (anonyme) ou pour un `VISIT`, aucune requête n'est émise : l'API
  // renverrait 403.
  useEffect(() => {
    if (accessLevel !== "AUTORISE" || !token || loadedToken === token) return;

    let cancelled = false;

    async function load() {
      try {
        const headers = getAuthHeaders();
        const [resUsers, resServices] = await Promise.all([
          fetch(`${API_BASE_URL}/utilisateurs?page=1&per_page=100`, { headers }),
          fetch(`${API_BASE_URL}/services?page=1&per_page=100`, { headers }),
        ]);

        if (cancelled) return;

        if (resUsers.ok) {
          const data = await resUsers.json();
          setUtilisateurs(data.content || []);
        }
        if (resServices.ok) {
          const data = await resServices.json();
          setServices(data.content || []);
        }
      } catch (error) {
        console.error("Erreur lors de l'initialisation de l'API GED", error);
      } finally {
        if (!cancelled) setLoadedToken(token);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [accessLevel, token, loadedToken]);

  // Pas de garde global ici : les pages publiques (`/`, `/login`, `/register`,
  // `/contact-admin`) doivent s'afficher sans attendre l'API. Le verrou
  // `isReady` est appliqué par `ProtectedLayout`, sur le groupe `(app)`.
  return <GEDContext.Provider value={value}>{children}</GEDContext.Provider>;
}

export function useGED() {
  const ctx = useContext(GEDContext);
  if (!ctx) throw new Error("useGED must be used within GEDProvider");
  return ctx;
}