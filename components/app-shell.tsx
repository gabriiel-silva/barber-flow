"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays, BarChart3, Users, Scissors, UserRound, LogOut,
  Menu, X, Clock3, ChevronRight
} from "lucide-react";
import { api } from "@/src/lib/client";

const navigation = [
  { href: "/dashboard", label: "Visão geral", icon: BarChart3 },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/servicos", label: "Serviços", icon: Scissors },
  { href: "/profissionais", label: "Profissionais", icon: UserRound }
];

export function AppShell({ children, userName }: { children: React.ReactNode; userName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const pageTitle = navigation.find((item) => item.href === pathname)?.label ?? "Painel";

  async function logout() {
    setLeaving(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="app-frame">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Scissors size={21} strokeWidth={2.3} /></div>
          <div><strong>BARBER<span>FLOW</span></strong><small>GESTÃO INTELIGENTE</small></div>
          <button className="icon-button mobile-close" aria-label="Fechar menu" onClick={() => setMobileOpen(false)}><X size={19} /></button>
        </div>
        <div className="sidebar-caption">MENU PRINCIPAL</div>
        <nav className="side-nav">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`nav-link ${active ? "active" : ""}`}>
              <Icon size={18} strokeWidth={1.9} /><span>{item.label}</span>{active && <ChevronRight size={15} className="nav-chevron" />}
            </Link>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><Clock3 size={17} /><div><strong>Organize seu dia</strong><span>Agenda e equipe em um só lugar.</span></div></div>
          <div className="user-mini"><div className="avatar">{userName.slice(0, 1).toUpperCase()}</div><div className="user-mini-copy"><strong>{userName}</strong><span>Administrador</span></div><button className="icon-button logout-button" onClick={logout} disabled={leaving} title="Sair" aria-label="Sair"><LogOut size={17} /></button></div>
        </div>
      </aside>
      {mobileOpen && <button className="mobile-scrim" aria-label="Fechar menu" onClick={() => setMobileOpen(false)} />}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" aria-label="Abrir menu" onClick={() => setMobileOpen(true)}><Menu size={21} /></button><div className="breadcrumbs">BarberFlow <ChevronRight size={14} /> <strong>{pageTitle}</strong></div></div>
          <div className="topbar-date">{new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long" }).format(new Date())}</div>
        </header>
        <div className="page-content">{children}</div>
        <footer className="app-footer">BarberFlow <span>•</span> Sistema de Gestão de Barbearia{process.env.NEXT_PUBLIC_DEMO_MODE === "true" && <><span>•</span> Modo demonstração</>}</footer>
      </main>
    </div>
  );
}
