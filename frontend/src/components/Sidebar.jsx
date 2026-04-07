import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  Clock,
  Users,
  LogOut,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../auth";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["employee", "team_lead", "admin"] },
  { to: "/leaves", label: "Leaves", icon: CalendarDays, roles: ["employee", "team_lead", "admin"] },
  { to: "/attendance", label: "Attendance", icon: Clock, roles: ["employee", "team_lead", "admin"] },
  { to: "/team", label: "My POD", icon: Users, roles: ["team_lead"] },
  { to: "/admin", label: "Admin Panel", icon: ShieldCheck, roles: ["admin"] },
];

export default function Sidebar({ onClose }) {
  const { user, logout } = useAuth();
  if (!user) return null;
  const items = navItems.filter((i) => i.roles.includes(user.role));

  return (
    <aside className="h-full w-64 shrink-0 border-r border-border/60 bg-card/40 backdrop-blur-xl flex flex-col">
      <div className="p-5 border-b border-border/60">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary via-accent to-secondary grid place-items-center shadow-neon animate-neon-pulse">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="leading-tight">
            <div className="text-sm font-extrabold gradient-text">PARABOLA9</div>
            <div className="text-[10px] text-muted-foreground tracking-[0.18em] font-semibold">
              EMPLOYMENT PORTAL
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all relative",
                isActive
                  ? "bg-primary/10 text-primary border border-primary/40 shadow-[0_0_18px_-6px_hsl(var(--primary)/0.6)]"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )
            }
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-border/60 space-y-3">
        <div className="px-2">
          <div className="text-sm font-semibold truncate">{user.name}</div>
          <div className="text-[11px] text-muted-foreground truncate">{user.email}</div>
          <div className="mt-1 inline-flex items-center rounded-full bg-primary/15 text-primary text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
            {user.role.replace("_", " ")}
          </div>
        </div>
        <Button
          variant="outline"
          className="w-full justify-start text-muted-foreground hover:text-destructive hover:border-destructive/60"
          onClick={logout}
        >
          <LogOut className="h-4 w-4" /> Log out
        </Button>
      </div>
    </aside>
  );
}
