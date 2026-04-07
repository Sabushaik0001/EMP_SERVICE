import React, { useEffect, useState, useCallback } from "react";
import { Plus, CheckCircle2, XCircle, FileText } from "lucide-react";
import api from "../api";
import { useAuth } from "../auth";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "../components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "../components/ui/dialog";
import { formatDate } from "../lib/utils";

const LEAVE_TYPES = [
  { value: "CL", label: "Casual Leave (CL)" },
  { value: "SL", label: "Sick Leave (SL)" },
  { value: "EL", label: "Earned Leave (EL)" },
  { value: "C_OFF", label: "Compensatory Off" },
  { value: "COMBO_OFF", label: "Combo Off" },
];

const statusVariant = {
  approved: "success",
  pending: "warning",
  rejected: "danger",
};

export default function Leaves() {
  const { user, isAdmin, isLead } = useAuth();
  const [leaves, setLeaves] = useState([]);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    leave_type: "CL",
    start_date: "",
    end_date: "",
    reason: "",
    medical_cert_url: "",
  });

  const load = useCallback(() => {
    api.get("/api/leaves").then((r) => setLeaves(r.data)).catch(() => {});
  }, []);

  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/api/leaves/apply", form);
      setOpen(false);
      setForm({ leave_type: "CL", start_date: "", end_date: "", reason: "", medical_cert_url: "" });
      load();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to apply");
    } finally {
      setSubmitting(false);
    }
  };

  const decide = async (id, status) => {
    try {
      await api.put(`/api/leaves/${id}/decision`, { status });
      load();
    } catch (err) {
      alert(err?.response?.data?.detail || "Failed");
    }
  };

  const canDecide = isAdmin || isLead;
  const days =
    form.start_date && form.end_date
      ? Math.max(0, (new Date(form.end_date) - new Date(form.start_date)) / 86400000 + 1)
      : 0;
  const showMedical = form.leave_type === "SL" && days > 3;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight gradient-text">Leaves</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Apply for time off and track approval status.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="neon" size="lg">
              <Plus className="h-4 w-4" /> Apply Leave
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Apply for Leave</DialogTitle>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label>Leave Type</Label>
                <Select
                  value={form.leave_type}
                  onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
                >
                  {LEAVE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    required
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    required
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  />
                </div>
              </div>

              {days > 0 && (
                <div className="text-xs text-muted-foreground">
                  Total: <span className="text-foreground font-semibold">{days} day(s)</span>
                </div>
              )}
              {form.leave_type === "EL" && days > 0 && days < 3 && (
                <div className="text-xs text-amber-400">
                  Earned Leave requires a minimum block of 3 consecutive days.
                </div>
              )}

              <div className="space-y-2">
                <Label>Reason</Label>
                <Textarea
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Briefly explain the reason"
                />
              </div>

              {showMedical && (
                <div className="space-y-2">
                  <Label>Medical Certificate URL (required)</Label>
                  <Input
                    type="url"
                    required
                    value={form.medical_cert_url}
                    onChange={(e) => setForm({ ...form, medical_cert_url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              )}

              {error && (
                <div className="text-sm rounded-lg border border-destructive/50 bg-destructive/10 text-destructive px-3 py-2">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <DialogClose asChild>
                  <Button type="button" variant="ghost">Cancel</Button>
                </DialogClose>
                <Button type="submit" variant="neon" disabled={submitting}>
                  Submit
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            {canDecide ? "All Leave Requests" : "My Leave History"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                {canDecide && <TableHead>Employee</TableHead>}
                <TableHead>Type</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Days</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                {canDecide && <TableHead className="text-right">Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {leaves.length === 0 && (
                <TableRow>
                  <TableCell colSpan={canDecide ? 8 : 7} className="text-center text-muted-foreground py-8">
                    No leave records yet.
                  </TableCell>
                </TableRow>
              )}
              {leaves.map((l) => (
                <TableRow key={l.id}>
                  {canDecide && <TableCell className="font-semibold">{l.employee_name}</TableCell>}
                  <TableCell><Badge variant="neon">{l.leave_type.replace("_", " ")}</Badge></TableCell>
                  <TableCell className="font-mono text-xs">{formatDate(l.start_date)}</TableCell>
                  <TableCell className="font-mono text-xs">{formatDate(l.end_date)}</TableCell>
                  <TableCell className="font-bold">{l.days}</TableCell>
                  <TableCell className="max-w-[220px] truncate text-muted-foreground">{l.reason || "—"}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[l.status] || "outline"}>{l.status}</Badge>
                  </TableCell>
                  {canDecide && (
                    <TableCell className="text-right">
                      {l.status === "pending" && l.employee_id !== user.id ? (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => decide(l.id, "approved")}>
                            <CheckCircle2 className="h-3 w-3" /> Approve
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => decide(l.id, "rejected")}>
                            <XCircle className="h-3 w-3" /> Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
