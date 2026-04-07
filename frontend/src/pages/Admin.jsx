import React, { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, UserPlus, Layers, Gift } from "lucide-react";
import api from "../api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "../components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "../components/ui/dialog";

export default function Admin() {
  const [employees, setEmployees] = useState([]);
  const [pods, setPods] = useState([]);
  const [openEmp, setOpenEmp] = useState(false);
  const [openPod, setOpenPod] = useState(false);
  const [openComp, setOpenComp] = useState(false);
  const [empForm, setEmpForm] = useState({
    name: "", email: "", password: "", role: "employee",
    pod_id: "", manager_id: "", designation: "",
    cl_total: 12, sl_total: 12, el_total: 15,
  });
  const [podForm, setPodForm] = useState({ name: "", description: "", lead_id: "" });
  const [compForm, setCompForm] = useState({
    employee_id: "", credit_type: "C_OFF", days: 1, earned_on: "", reason: "",
  });
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api.get("/api/employees").then((r) => setEmployees(r.data));
    api.get("/api/pods").then((r) => setPods(r.data));
  }, []);

  useEffect(() => { load(); }, [load]);

  const submitEmp = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const payload = {
        ...empForm,
        pod_id: empForm.pod_id ? Number(empForm.pod_id) : null,
        manager_id: empForm.manager_id ? Number(empForm.manager_id) : null,
        cl_total: Number(empForm.cl_total),
        sl_total: Number(empForm.sl_total),
        el_total: Number(empForm.el_total),
      };
      await api.post("/api/employees", payload);
      setOpenEmp(false);
      setEmpForm({ name: "", email: "", password: "", role: "employee", pod_id: "", manager_id: "", designation: "", cl_total: 12, sl_total: 12, el_total: 15 });
      load();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed");
    }
  };

  const submitPod = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/api/pods", {
        ...podForm,
        lead_id: podForm.lead_id ? Number(podForm.lead_id) : null,
      });
      setOpenPod(false);
      setPodForm({ name: "", description: "", lead_id: "" });
      load();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed");
    }
  };

  const submitComp = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/api/leaves/comp-off/grant", {
        ...compForm,
        employee_id: Number(compForm.employee_id),
        days: Number(compForm.days),
      });
      setOpenComp(false);
      setCompForm({ employee_id: "", credit_type: "C_OFF", days: 1, earned_on: "", reason: "" });
      alert("Credit granted");
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed");
    }
  };

  const removeEmp = async (id) => {
    if (!window.confirm("Delete this employee?")) return;
    await api.delete(`/api/employees/${id}`);
    load();
  };

  const removePod = async (id) => {
    if (!window.confirm("Delete this POD?")) return;
    await api.delete(`/api/pods/${id}`);
    load();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight gradient-text">Admin Panel</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage employees, PODs and grant comp credits.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Dialog open={openComp} onOpenChange={setOpenComp}>
            <DialogTrigger asChild>
              <Button variant="outline"><Gift className="h-4 w-4" /> Grant C-Off</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Grant Comp / Combo Off</DialogTitle></DialogHeader>
              <form onSubmit={submitComp} className="space-y-3">
                <div className="space-y-2">
                  <Label>Employee</Label>
                  <Select value={compForm.employee_id} onChange={(e) => setCompForm({ ...compForm, employee_id: e.target.value })} required>
                    <option value="">— select —</option>
                    {employees.map((e) => (<option key={e.id} value={e.id}>{e.name}</option>))}
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Type</Label>
                    <Select value={compForm.credit_type} onChange={(e) => setCompForm({ ...compForm, credit_type: e.target.value })}>
                      <option value="C_OFF">C-Off (30d)</option>
                      <option value="COMBO_OFF">Combo Off (7d)</option>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Days</Label>
                    <Input type="number" min={1} value={compForm.days} onChange={(e) => setCompForm({ ...compForm, days: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Earned on</Label>
                  <Input type="date" required value={compForm.earned_on} onChange={(e) => setCompForm({ ...compForm, earned_on: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Reason</Label>
                  <Input value={compForm.reason} onChange={(e) => setCompForm({ ...compForm, reason: e.target.value })} placeholder="e.g. worked Saturday for release" />
                </div>
                {error && <div className="text-sm text-destructive">{error}</div>}
                <div className="flex justify-end gap-2 pt-2">
                  <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
                  <Button type="submit" variant="neon">Grant</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={openPod} onOpenChange={setOpenPod}>
            <DialogTrigger asChild>
              <Button variant="outline"><Layers className="h-4 w-4" /> New POD</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create POD</DialogTitle></DialogHeader>
              <form onSubmit={submitPod} className="space-y-3">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input required value={podForm.name} onChange={(e) => setPodForm({ ...podForm, name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input value={podForm.description} onChange={(e) => setPodForm({ ...podForm, description: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Lead</Label>
                  <Select value={podForm.lead_id} onChange={(e) => setPodForm({ ...podForm, lead_id: e.target.value })}>
                    <option value="">— none —</option>
                    {employees.filter((e) => e.role !== "employee").map((e) => (
                      <option key={e.id} value={e.id}>{e.name}</option>
                    ))}
                  </Select>
                </div>
                {error && <div className="text-sm text-destructive">{error}</div>}
                <div className="flex justify-end gap-2 pt-2">
                  <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
                  <Button type="submit" variant="neon">Create</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={openEmp} onOpenChange={setOpenEmp}>
            <DialogTrigger asChild>
              <Button variant="neon"><UserPlus className="h-4 w-4" /> Add Employee</Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl">
              <DialogHeader><DialogTitle>Add Employee</DialogTitle></DialogHeader>
              <form onSubmit={submitEmp} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input required value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" required value={empForm.email} onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input type="password" required value={empForm.password} onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Designation</Label>
                    <Input value={empForm.designation} onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select value={empForm.role} onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}>
                      <option value="employee">Employee</option>
                      <option value="team_lead">Team Lead</option>
                      <option value="admin">Admin</option>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>POD</Label>
                    <Select value={empForm.pod_id} onChange={(e) => setEmpForm({ ...empForm, pod_id: e.target.value })}>
                      <option value="">— none —</option>
                      {pods.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Manager</Label>
                    <Select value={empForm.manager_id} onChange={(e) => setEmpForm({ ...empForm, manager_id: e.target.value })}>
                      <option value="">— none —</option>
                      {employees.filter((e) => e.role !== "employee").map((e) => (
                        <option key={e.id} value={e.id}>{e.name}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <Label>CL/yr</Label>
                    <Input type="number" value={empForm.cl_total} onChange={(e) => setEmpForm({ ...empForm, cl_total: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>SL/yr</Label>
                    <Input type="number" value={empForm.sl_total} onChange={(e) => setEmpForm({ ...empForm, sl_total: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>EL/yr</Label>
                    <Input type="number" value={empForm.el_total} onChange={(e) => setEmpForm({ ...empForm, el_total: e.target.value })} />
                  </div>
                </div>
                {error && <div className="text-sm text-destructive">{error}</div>}
                <div className="flex justify-end gap-2 pt-2">
                  <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
                  <Button type="submit" variant="neon"><Plus className="h-4 w-4" />Create</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Employees ({employees.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>POD</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map((e) => {
                const pod = pods.find((p) => p.id === e.pod_id);
                return (
                  <TableRow key={e.id}>
                    <TableCell className="font-semibold">{e.name}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{e.email}</TableCell>
                    <TableCell><Badge variant="neon">{e.role.replace("_", " ")}</Badge></TableCell>
                    <TableCell>{pod ? pod.name : "—"}</TableCell>
                    <TableCell>{e.designation || "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => removeEmp(e.id)}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>PODs ({pods.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Lead</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pods.map((p) => {
                const lead = employees.find((e) => e.id === p.lead_id);
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-semibold">{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{p.description || "—"}</TableCell>
                    <TableCell>{lead ? lead.name : "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => removePod(p.id)}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
