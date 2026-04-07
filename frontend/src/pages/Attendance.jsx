import React, { useEffect, useState, useCallback } from "react";
import { LogIn, LogOut, MapPin, Loader2 } from "lucide-react";
import api from "../api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "../components/ui/table";
import { formatDate } from "../lib/utils";

function getLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("Geolocation not supported"));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

export default function Attendance() {
  const [today, setToday] = useState(null);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    api.get("/api/attendance/today").then((r) => setToday(r.data)).catch(() => {});
    api.get("/api/attendance/me").then((r) => setHistory(r.data)).catch(() => {});
  }, []);

  useEffect(() => { load(); }, [load]);

  const punch = async (kind) => {
    setMsg("");
    setBusy(true);
    try {
      let coords = { latitude: null, longitude: null };
      try { coords = await getLocation(); } catch (e) { /* allow without */ }
      await api.post(`/api/attendance/${kind}`, coords);
      load();
    } catch (err) {
      setMsg(err?.response?.data?.detail || "Failed");
    } finally {
      setBusy(false);
    }
  };

  const checkedIn = !!today?.check_in;
  const checkedOut = !!today?.check_out;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight gradient-text">Attendance</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Punch in/out from the office. Geolocation is captured with each punch.
        </p>
      </div>

      <Card glow className="border-primary/30">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-bold">
                Today · {new Date().toDateString()}
              </div>
              <div className="flex items-baseline gap-3">
                <div className="text-5xl font-extrabold gradient-text neon-text">
                  {checkedIn ? new Date(today.check_in).toLocaleTimeString() : "—"}
                </div>
                <span className="text-muted-foreground text-sm">in</span>
                <div className="text-2xl font-bold">
                  {checkedOut ? new Date(today.check_out).toLocaleTimeString() : "—"}
                </div>
                <span className="text-muted-foreground text-sm">out</span>
              </div>
              {today?.late && <Badge variant="warning" className="mt-1">Late check-in</Badge>}
            </div>
            <div className="flex gap-2">
              <Button
                variant="neon"
                size="lg"
                disabled={checkedIn || busy}
                onClick={() => punch("checkin")}
              >
                {busy && !checkedIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                Check In
              </Button>
              <Button
                variant="outline"
                size="lg"
                disabled={!checkedIn || checkedOut || busy}
                onClick={() => punch("checkout")}
              >
                <LogOut className="h-4 w-4" />
                Check Out
              </Button>
            </div>
          </div>
          {msg && <div className="mt-4 text-sm text-destructive">{msg}</div>}
          {today?.check_in_lat && (
            <div className="mt-3 flex items-center gap-1 text-[11px] text-muted-foreground">
              <MapPin className="h-3 w-3" /> in: {today.check_in_lat?.toFixed(4)}, {today.check_in_lng?.toFixed(4)}
              {today.check_out_lat && <> · out: {today.check_out_lat?.toFixed(4)}, {today.check_out_lng?.toFixed(4)}</>}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>History (last 60 days)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Check-in</TableHead>
                <TableHead>Check-out</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    No attendance yet.
                  </TableCell>
                </TableRow>
              )}
              {history.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-mono text-xs">{formatDate(a.work_date)}</TableCell>
                  <TableCell className="font-mono text-xs">{a.check_in ? new Date(a.check_in).toLocaleTimeString() : "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{a.check_out ? new Date(a.check_out).toLocaleTimeString() : "—"}</TableCell>
                  <TableCell className="text-[11px] text-muted-foreground">
                    {a.check_in_lat ? `${a.check_in_lat.toFixed(3)}, ${a.check_in_lng.toFixed(3)}` : "—"}
                  </TableCell>
                  <TableCell>
                    {a.check_in && a.check_out ? (
                      <Badge variant="success">Complete</Badge>
                    ) : a.check_in ? (
                      <Badge variant="warning">Open</Badge>
                    ) : (
                      <Badge variant="outline">—</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
