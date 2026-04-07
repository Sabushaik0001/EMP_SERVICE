import React, { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  Users,
  CheckCircle2,
  Zap,
  TrendingUp,
} from "lucide-react";
import api from "../api";
import { useAuth } from "../auth";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";

const leaveTypeMeta = {
  CL: { label: "Casual", color: "from-pink-500 to-fuchsia-500" },
  SL: { label: "Sick", color: "from-amber-400 to-orange-500" },
  EL: { label: "Earned", color: "from-cyan-400 to-blue-500" },
  C_OFF: { label: "Comp Off", color: "from-emerald-400 to-teal-500" },
  COMBO_OFF: { label: "Combo Off", color: "from-violet-500 to-purple-600" },
};

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <Card className="relative overflow-hidden">
      <div className={`absolute inset-0 opacity-10 bg-gradient-to-br ${color}`} />
      <CardContent className="p-5 relative">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-bold">
              {label}
            </div>
            <div className="mt-1 text-3xl font-extrabold tracking-tight">{value}</div>
          </div>
          <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${color} grid place-items-center shadow-neon`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function LeaveBucketCard({ code, bucket }) {
  const meta = leaveTypeMeta[code];
  const pct = bucket.total > 0 ? Math.min(100, Math.round((bucket.used / bucket.total) * 100)) : 0;
  return (
    <Card className="relative overflow-hidden group">
      <div className={`absolute inset-x-0 -top-px h-[2px] bg-gradient-to-r ${meta.color}`} />
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            {meta.label}
          </div>
          <Badge variant="neon">{code.replace("_", " ")}</Badge>
        </div>
        <div className="flex items-baseline gap-2">
          <div className="text-4xl font-extrabold gradient-text">{bucket.remaining}</div>
          <div className="text-sm text-muted-foreground">/ {bucket.total} left</div>
        </div>
        <div className="mt-4 h-2 rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r ${meta.color} shadow-neon transition-all`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Used {bucket.used}</span>
          <span>Pending {bucket.pending}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { user, isAdmin, isLead } = useAuth();
  const [stats, setStats] = useState(null);
  const [balance, setBalance] = useState(null);
  const [today, setToday] = useState(null);

  useEffect(() => {
    api.get("/api/dashboard/stats").then((r) => setStats(r.data)).catch(() => {});
    api.get("/api/leaves/balance").then((r) => setBalance(r.data)).catch(() => {});
    api.get("/api/attendance/today").then((r) => setToday(r.data)).catch(() => {});
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">
          <span className="gradient-text">Hello, {user?.name?.split(" ")[0]}</span> 👋
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Here's a snapshot of your workspace.
        </p>
      </div>

      {(isAdmin || isLead) && stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Employees" value={stats.total_employees} color="from-fuchsia-500 to-pink-600" />
          <StatCard icon={Zap} label="Active PODs" value={stats.total_pods} color="from-violet-500 to-purple-600" />
          <StatCard icon={CheckCircle2} label="Present today" value={stats.present_today} color="from-emerald-400 to-teal-500" />
          <StatCard icon={TrendingUp} label="Pending leaves" value={stats.pending_leaves} color="from-amber-400 to-orange-500" />
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold">Your Leave Balance</h2>
          <Badge variant="outline">Per Parabola9 policy</Badge>
        </div>
        {balance ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Object.entries(leaveTypeMeta).map(([code]) => (
              <LeaveBucketCard key={code} code={code} bucket={balance[code]} />
            ))}
          </div>
        ) : (
          <div className="h-32 rounded-2xl shimmer bg-muted/40" />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" /> Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            {today ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Check-in</span>
                  <span className="font-mono">
                    {today.check_in ? new Date(today.check_in).toLocaleTimeString() : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Check-out</span>
                  <span className="font-mono">
                    {today.check_out ? new Date(today.check_out).toLocaleTimeString() : "—"}
                  </span>
                </div>
                {today.late && (
                  <Badge variant="warning">Late check-in</Badge>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No attendance recorded yet. Head to the Attendance page to check in.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-secondary" /> Policy Highlights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>• Working hours <span className="text-foreground font-semibold">09:00 – 18:00</span>; late by &gt;15 min twice = half-day deduction.</p>
            <p>• <span className="text-foreground font-semibold">Earned Leave</span> must be a min block of <span className="text-foreground font-semibold">3 consecutive days</span>.</p>
            <p>• <span className="text-foreground font-semibold">Sick Leave</span> &gt; 3 days requires a Medical Fitness Certificate.</p>
            <p>• <span className="text-foreground font-semibold">C-Off</span> within 30 days; <span className="text-foreground font-semibold">Combo Off</span> before next weekly off.</p>
            <p>• Work From <span className="text-foreground font-semibold">Office</span> only — no WFH.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
