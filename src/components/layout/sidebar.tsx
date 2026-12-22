"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderOpen,
  Mail,
  Users,
  Building2,
  FileText,
  X,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/auth-provider";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const ADMIN_ROLES = ["ADMINISTRATEUR", "DIRECTEUR", "CHEF_DIVISION", "CHEF_BUREAU"];

const navItems = [
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/courriers", label: "Courriers", icon: Mail },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/admin/classifications", label: "Plan de classement", icon: FolderOpen },
  { href: "/admin/permissions", label: "Permissions", icon: ShieldCheck, roles: ["ADMINISTRATEUR"] },
  { href: "/admin/utilisateurs", label: "Utilisateurs", icon: Users, roles: ADMIN_ROLES },
  { href: "/admin/services", label: "Services", icon: Building2, roles: ADMIN_ROLES },
];

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const visibleItems = navItems.filter((item) => !("roles" in item) || item.roles?.some((r) => user?.roles?.includes(r as any)));

  return (
    <>
      {/* Overlay mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/40 z-40 lg:hidden" 
          onClick={onClose}
        />
      )}

      {/* Barre latérale */}
      <aside className={cn(
        "fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-border bg-white transition-transform duration-300 ease-in-out",
        isOpen ? "translate-x-0" : "-translate-x-full",
        "lg:translate-x-0"
      )}>
        
        {/* En-tête de la Sidebar */}
        <div className="flex h-16 items-center justify-between bg-blue-600 border-b border-blue-700 px-0 text-white shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-20 w-64 items-center justify-center rounded-lg overflow-hidden shrink-0  p-1">
              <img 
                src="/logo.jpeg" 
                alt="Logo Ministère" 
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-tight"></p>
              <p className="text-[11px] text-blue-100"></p>
            </div>
          </div>

          {/* Bouton fermeture sur mobile */}
          <button 
            type="button"
            onClick={onClose}
            className="lg:hidden text-blue-100 hover:text-white p-1 rounded-md hover:bg-blue-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Liens de Navigation */}
        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-1">
            {visibleItems.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-blue-50 text-blue-600 font-semibold"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <Icon className={cn("h-4 w-4 shrink-0", active ? "text-blue-600" : "text-slate-400")} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Pied de la Sidebar */}
        <div className="border-t border-border p-4">
          <p className="text-xs text-slate-400 text-center">© Secrétariat du Ministère — GED</p>
        </div>
      </aside>
    </>
  );
}