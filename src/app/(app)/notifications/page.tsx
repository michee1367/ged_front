"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bell, Check, CheckCheck, ExternalLink, Loader2 } from "lucide-react";
import { apiGet, apiPatch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface NotificationItem {
  idNotification: number;
  message: string;
  dateEnvoi: string;
  lue: boolean;
  type?: string | null;
  referenceType?: string | null;
  referenceId?: number | null;
}

const TYPE_LABELS: Record<string, string> = {
  AVIS_DEMANDE: "Demande d'avis",
  AVIS_REPONDU: "Réponse d'avis",
  VISA_DEMANDE: "Demande de visa",
  VISA_STATUT: "Visa",
  COURRIER_TRANSFERE: "Transfert",
  TRANSFERT_EN_COURS: "Transfert",
  TRANSFERT_TRAITE: "Transfert traité",
  TRANSFERT_A_MODIFIE: "Modification de transfert demandée",
  TRANSFERT_CLOTURE: "Clôture de transfert",
  RELANCE_COURRIER: "Relance",
  COURRIER: "Courrier",
};

interface PagedResult<T> {
  content: T[];
  totalElements: number;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await apiGet<PagedResult<NotificationItem>>("/notifications?page=1&per_page=50");
        if (!cancelled) setNotifications(data.content || []);
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Erreur de chargement des notifications");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const marquerLue = async (id: number) => {
    try {
      await apiPatch<NotificationItem>(`/notifications/${id}/lu`);
      setNotifications((prev) =>
        prev.map((n) => (n.idNotification === id ? { ...n, lue: true } : n))
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur");
    }
  };

  const ouvrirCourrier = async (notification: NotificationItem) => {
    if (notification.referenceType !== "COURRIER" || !notification.referenceId) return;
    if (!notification.lue) await marquerLue(notification.idNotification);
    router.push(`/courriers/${notification.referenceId}`);
  };

  const toutMarquerLues = async () => {
    try {
      await apiPatch<undefined>("/notifications/tout-lu");
      setNotifications((prev) => prev.map((n) => ({ ...n, lue: true })));
      toast.success("Toutes les notifications sont marquées comme lues");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur");
    }
  };

  const nonLues = notifications.filter((n) => !n.lue).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bell className="h-6 w-6 text-blue-600" /> Notifications
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {notifications.length} notification(s) · {nonLues} non lue(s)
          </p>
        </div>
        <Button
          onClick={toutMarquerLues}
          variant="outline"
          disabled={nonLues === 0}
          className="gap-2 self-start"
        >
          <CheckCheck className="h-4 w-4" /> Tout marquer comme lu
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
        </div>
      ) : notifications.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-slate-500">
            Aucune notification
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <Card
              key={notification.idNotification}
              className={notification.lue ? "opacity-70" : "border-l-4 border-l-blue-600"}
            >
              <CardContent className="flex items-start justify-between gap-4 py-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm text-slate-800">{notification.message}</p>
                    {notification.type && <Badge variant="secondary">{TYPE_LABELS[notification.type] ?? notification.type}</Badge>}
                    {!notification.lue && <Badge variant="warning">Nouveau</Badge>}
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-xs text-slate-400">
                      {notification.dateEnvoi
                        ? new Date(notification.dateEnvoi).toLocaleString("fr-FR")
                        : ""}
                    </p>
                    {notification.referenceType === "COURRIER" && notification.referenceId && (
                      <button
                        type="button"
                        onClick={() => ouvrirCourrier(notification)}
                        className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" /> Ouvrir le courrier
                      </button>
                    )}
                  </div>
                </div>
                {!notification.lue && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => marquerLue(notification.idNotification)}
                    className="gap-1"
                  >
                    <Check className="h-4 w-4" /> Lu
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
