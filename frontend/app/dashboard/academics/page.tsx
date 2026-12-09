"use client";

import { FormEvent, ReactNode, useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

type Department = { id: number; name: string };

type Teacher = {
    id: number;
    userId: number;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    departmentId: number | null;
    departmentName: string | null;
    jobTitle: string | null;
};

type Batch = {
    id: number;
    departmentId: number;
    departmentName: string;
    name: string;
    startDate: string | null;
    status: string;
    studentCount: number;
};

type Term = {
    id: number;
    name: string;
    startDate: string;
    endDate: string;
    current: boolean;
};

type StudentRow = {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    batchId: number | null;
    batchName: string | null;
};

type Tab = "batches" | "terms" | "teachers" | "students";

type Run = (action: () => Promise<unknown>, okText: string) => Promise<boolean>;

const inputClass =
    "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none";
const primaryButton =
    "rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50";
const secondaryButton =
    "rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50";
const panelClass = "rounded-lg border border-slate-200 bg-white p-4";
const thClass = "px-3 py-2 text-left text-xs font-medium text-slate-500";
const tdClass = "px-3 py-2 text-sm text-slate-800";

function Field({ label, children }: { label: string; children: ReactNode }) {
    return (
        <label className="block">
            <span className="mb-1 block text-sm text-slate-600">{label}</span>
            {children}
        </label>
    );
}

export default function AcademicsPage() {
    const [role, setRole] = useState("");
    const [tab, setTab] = useState<Tab>("batches");

    const [departments, setDepartments] = useState<Department[]>([]);
    const [batches, setBatches] = useState<Batch[]>([]);
    const [terms, setTerms] = useState<Term[]>([]);
    const [teachers, setTeachers] = useState<Teacher[]>([]);
    const [students, setStudents] = useState<StudentRow[]>([]);

    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

    const load = useCallback(async () => {
        const [d, b, t, te, s] = await Promise.all([
            api<Department[]>("/api/departments"),
            api<Batch[]>("/api/batches"),
            api<Term[]>("/api/terms"),
            api<Teacher[]>("/api/teachers"),
            api<StudentRow[]>("/api/students"),
        ]);

        setDepartments(d);
        setBatches(b);
        setTerms(t);
        setTeachers(te);
        setStudents(s);
    }, []);

    useEffect(() => {
        async function init() {
            const storedRole = localStorage.getItem("role") ?? "";
            setRole(storedRole);

            if (storedRole === "ADMIN") {
                try {
                    await load();
                } catch (e: unknown) {
                    setMessage({
                        kind: "error",
                        text: e instanceof Error ? e.message : "Could not load data",
                    });
                }
            }

            setLoading(false);
        }

        void init();
    }, [load]);

    const run: Run = async (action, okText) => {
        try {
            await action();
            await load();
            setMessage({ kind: "ok", text: okText });
            return true;
        } catch (e: unknown) {
            setMessage({
                kind: "error",
                text: e instanceof Error ? e.message : "Something went wrong",
            });
            return false;
        }
    };

    if (role && role !== "ADMIN") {
        return <p className="p-6 text-sm text-slate-600">This page is for administrators only.</p>;
    }

    const tabs: { id: Tab; label: string }[] = [
        { id: "batches", label: "Batches" },
        { id: "terms", label: "Terms" },
        { id: "teachers", label: "Teachers" },
        { id: "students", label: "Student batches" },
    ];

    return (
        <div className="space-y-4 p-4 sm:p-6">
            <h1 className="text-xl font-semibold text-slate-900">Academic setup</h1>

            <div className="flex gap-1 border-b border-slate-200">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={`px-3 py-2 text-sm ${
                            tab === t.id
                                ? "border-b-2 border-teal-700 font-medium text-teal-800"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {message && (
                <div
                    className={`rounded-md border px-3 py-2 text-sm ${
                        message.kind === "ok"
                            ? "border-green-200 bg-green-50 text-green-800"
                            : "border-red-200 bg-red-50 text-red-800"
                    }`}
                >
                    {message.text}
                </div>
            )}

            {loading ? (
                <p className="text-sm text-slate-500">Loading...</p>
            ) : (
                <>
                    {tab === "batches" && (
                        <BatchesTab batches={batches} departments={departments} run={run} />
                    )}
                    {tab === "terms" && <TermsTab terms={terms} run={run} />}
                    {tab === "teachers" && (
                        <TeachersTab teachers={teachers} departments={departments} run={run} />
                    )}
                    {tab === "students" && (
                        <StudentsTab students={students} batches={batches} run={run} />
                    )}
                </>
            )}
        </div>
    );
}

/* ------------------------------ Batches ------------------------------ */

function BatchesTab({
    batches,
    departments,
    run,
}: {
    batches: Batch[];
    departments: Department[];
    run: Run;
}) {
    const emptyForm = { departmentId: "", name: "", startDate: "", status: "ACTIVE" };
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState(emptyForm);

    function reset() {
        setEditingId(null);
        setForm(emptyForm);
    }

    async function submit(e: FormEvent) {
        e.preventDefault();

        const body = JSON.stringify({
            departmentId: Number(form.departmentId),
            name: form.name,
            startDate: form.startDate || null,
            status: form.status,
        });

        const ok = await run(
            () =>
                api(editingId ? `/api/batches/${editingId}` : "/api/batches", {
                    method: editingId ? "PUT" : "POST",
                    body,
                }),
            editingId ? "Batch updated" : "Batch added"
        );

        if (ok) reset();
    }

    function edit(b: Batch) {
        setEditingId(b.id);
        setForm({
            departmentId: String(b.departmentId),
            name: b.name,
            startDate: b.startDate ?? "",
            status: b.status,
        });
    }

    async function remove(b: Batch) {
        if (!window.confirm(`Delete batch ${b.name}? Its students will have no batch.`)) return;
        await run(() => api(`/api/batches/${b.id}`, { method: "DELETE" }), "Batch deleted");
    }

    return (
        <div className="space-y-4">
            <form onSubmit={submit} className={`${panelClass} grid gap-3 sm:grid-cols-5`}>
                <Field label="Department">
                    <select
                        required
                        className={inputClass}
                        value={form.departmentId}
                        onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                    >
                        <option value="">Choose...</option>
                        {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                                {d.name}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Batch name (e.g. 24.1)">
                    <input
                        required
                        className={inputClass}
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                </Field>
                <Field label="Start date">
                    <input
                        type="date"
                        className={inputClass}
                        value={form.startDate}
                        onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    />
                </Field>
                <Field label="Status">
                    <select
                        className={inputClass}
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                        <option value="ACTIVE">Active</option>
                        <option value="GRADUATED">Graduated</option>
                    </select>
                </Field>
                <div className="flex items-end gap-2">
                    <button type="submit" className={primaryButton}>
                        {editingId ? "Save" : "Add batch"}
                    </button>
                    {editingId && (
                        <button type="button" className={secondaryButton} onClick={reset}>
                            Cancel
                        </button>
                    )}
                </div>
            </form>

            <div className={`${panelClass} overflow-x-auto p-0`}>
                <table className="w-full">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className={thClass}>Batch</th>
                            <th className={thClass}>Department</th>
                            <th className={thClass}>Start</th>
                            <th className={thClass}>Status</th>
                            <th className={thClass}>Students</th>
                            <th className={thClass}></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {batches.map((b) => (
                            <tr key={b.id}>
                                <td className={tdClass}>{b.name}</td>
                                <td className={tdClass}>{b.departmentName}</td>
                                <td className={tdClass}>{b.startDate ?? "-"}</td>
                                <td className={tdClass}>{b.status === "ACTIVE" ? "Active" : "Graduated"}</td>
                                <td className={tdClass}>{b.studentCount}</td>
                                <td className={`${tdClass} space-x-2 text-right`}>
                                    <button className={secondaryButton} onClick={() => edit(b)}>
                                        Edit
                                    </button>
                                    <button className={secondaryButton} onClick={() => remove(b)}>
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {batches.length === 0 && (
                            <tr>
                                <td className={tdClass} colSpan={6}>
                                    No batches yet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

/* ------------------------------- Terms ------------------------------- */

function TermsTab({ terms, run }: { terms: Term[]; run: Run }) {
    const emptyForm = { name: "", startDate: "", endDate: "" };
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState(emptyForm);

    function reset() {
        setEditingId(null);
        setForm(emptyForm);
    }

    async function submit(e: FormEvent) {
        e.preventDefault();

        const ok = await run(
            () =>
                api(editingId ? `/api/terms/${editingId}` : "/api/terms", {
                    method: editingId ? "PUT" : "POST",
                    body: JSON.stringify(form),
                }),
            editingId ? "Term updated" : "Term added"
        );

        if (ok) reset();
    }

    async function remove(t: Term) {
        if (!window.confirm(`Delete term ${t.name}?`)) return;
        await run(() => api(`/api/terms/${t.id}`, { method: "DELETE" }), "Term deleted");
    }

    return (
        <div className="space-y-4">
            <form onSubmit={submit} className={`${panelClass} grid gap-3 sm:grid-cols-4`}>
                <Field label="Term name (e.g. 2026 Semester 1)">
                    <input
                        required
                        className={inputClass}
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                </Field>
                <Field label="Start date">
                    <input
                        required
                        type="date"
                        className={inputClass}
                        value={form.startDate}
                        onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    />
                </Field>
                <Field label="End date">
                    <input
                        required
                        type="date"
                        className={inputClass}
                        value={form.endDate}
                        onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    />
                </Field>
                <div className="flex items-end gap-2">
                    <button type="submit" className={primaryButton}>
                        {editingId ? "Save" : "Add term"}
                    </button>
                    {editingId && (
                        <button type="button" className={secondaryButton} onClick={reset}>
                            Cancel
                        </button>
                    )}
                </div>
            </form>

            <div className={`${panelClass} overflow-x-auto p-0`}>
                <table className="w-full">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className={thClass}>Term</th>
                            <th className={thClass}>Starts</th>
                            <th className={thClass}>Ends</th>
                            <th className={thClass}>Current</th>
                            <th className={thClass}></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {terms.map((t) => (
                            <tr key={t.id}>
                                <td className={tdClass}>{t.name}</td>
                                <td className={tdClass}>{t.startDate}</td>
                                <td className={tdClass}>{t.endDate}</td>
                                <td className={tdClass}>{t.current ? "Yes" : ""}</td>
                                <td className={`${tdClass} space-x-2 text-right`}>
                                    {!t.current && (
                                        <button
                                            className={secondaryButton}
                                            onClick={() =>
                                                run(
                                                    () => api(`/api/terms/${t.id}/current`, { method: "PUT" }),
                                                    `${t.name} is now the current term`
                                                )
                                            }
                                        >
                                            Make current
                                        </button>
                                    )}
                                    <button
                                        className={secondaryButton}
                                        onClick={() => {
                                            setEditingId(t.id);
                                            setForm({ name: t.name, startDate: t.startDate, endDate: t.endDate });
                                        }}
                                    >
                                        Edit
                                    </button>
                                    <button className={secondaryButton} onClick={() => remove(t)}>
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {terms.length === 0 && (
                            <tr>
                                <td className={tdClass} colSpan={5}>
                                    No terms yet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

/* ----------------------------- Teachers ----------------------------- */

function TeachersTab({
    teachers,
    departments,
    run,
}: {
    teachers: Teacher[];
    departments: Department[];
    run: Run;
}) {
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        phone: "",
        departmentId: "",
        jobTitle: "",
    });

    async function submit(e: FormEvent) {
        e.preventDefault();
        if (!editingId) return;

        const ok = await run(
            () =>
                api(`/api/teachers/${editingId}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        firstName: form.firstName,
                        lastName: form.lastName,
                        phone: form.phone || null,
                        departmentId: form.departmentId ? Number(form.departmentId) : null,
                        jobTitle: form.jobTitle || null,
                    }),
                }),
            "Teacher updated"
        );

        if (ok) setEditingId(null);
    }

    return (
        <div className="space-y-4">
            <p className="text-sm text-slate-600">
                To add a teacher, create a user with the Teacher role on the People page. Edit their details here.
            </p>

            {editingId && (
                <form onSubmit={submit} className={`${panelClass} grid gap-3 sm:grid-cols-3`}>
                    <Field label="First name">
                        <input
                            required
                            className={inputClass}
                            value={form.firstName}
                            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                        />
                    </Field>
                    <Field label="Last name">
                        <input
                            className={inputClass}
                            value={form.lastName}
                            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                        />
                    </Field>
                    <Field label="Phone">
                        <input
                            className={inputClass}
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        />
                    </Field>
                    <Field label="Department">
                        <select
                            className={inputClass}
                            value={form.departmentId}
                            onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                        >
                            <option value="">None</option>
                            {departments.map((d) => (
                                <option key={d.id} value={d.id}>
                                    {d.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Job title">
                        <input
                            className={inputClass}
                            value={form.jobTitle}
                            onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                        />
                    </Field>
                    <div className="flex items-end gap-2">
                        <button type="submit" className={primaryButton}>
                            Save
                        </button>
                        <button type="button" className={secondaryButton} onClick={() => setEditingId(null)}>
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            <div className={`${panelClass} overflow-x-auto p-0`}>
                <table className="w-full">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className={thClass}>Name</th>
                            <th className={thClass}>Email</th>
                            <th className={thClass}>Department</th>
                            <th className={thClass}>Job title</th>
                            <th className={thClass}></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {teachers.map((t) => (
                            <tr key={t.id}>
                                <td className={tdClass}>
                                    {t.firstName} {t.lastName}
                                </td>
                                <td className={tdClass}>{t.email}</td>
                                <td className={tdClass}>{t.departmentName ?? "-"}</td>
                                <td className={tdClass}>{t.jobTitle ?? "-"}</td>
                                <td className={`${tdClass} text-right`}>
                                    <button
                                        className={secondaryButton}
                                        onClick={() => {
                                            setEditingId(t.id);
                                            setForm({
                                                firstName: t.firstName,
                                                lastName: t.lastName,
                                                phone: t.phone ?? "",
                                                departmentId: t.departmentId ? String(t.departmentId) : "",
                                                jobTitle: t.jobTitle ?? "",
                                            });
                                        }}
                                    >
                                        Edit
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {teachers.length === 0 && (
                            <tr>
                                <td className={tdClass} colSpan={5}>
                                    No teachers yet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

/* ------------------------- Student batches ------------------------- */

function StudentsTab({
    students,
    batches,
    run,
}: {
    students: StudentRow[];
    batches: Batch[];
    run: Run;
}) {
    const [search, setSearch] = useState("");
    const [batchFilter, setBatchFilter] = useState("");

    const shown = students.filter((s) => {
        const text = `${s.firstName} ${s.lastName} ${s.email}`.toLowerCase();

        if (search && !text.includes(search.toLowerCase())) return false;
        if (batchFilter === "none") return s.batchId === null;
        if (batchFilter) return s.batchId === Number(batchFilter);

        return true;
    });

    return (
        <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
                <input
                    className={inputClass}
                    placeholder="Search by name or email"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <select
                    className={inputClass}
                    value={batchFilter}
                    onChange={(e) => setBatchFilter(e.target.value)}
                >
                    <option value="">All batches</option>
                    <option value="none">No batch</option>
                    {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                            {b.name} ({b.departmentName})
                        </option>
                    ))}
                </select>
            </div>

            <div className={`${panelClass} overflow-x-auto p-0`}>
                <table className="w-full">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className={thClass}>Student</th>
                            <th className={thClass}>Email</th>
                            <th className={thClass}>Batch</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {shown.map((s) => (
                            <tr key={s.id}>
                                <td className={tdClass}>
                                    {s.firstName} {s.lastName}
                                </td>
                                <td className={tdClass}>{s.email}</td>
                                <td className={tdClass}>
                                    <select
                                        className={inputClass}
                                        value={s.batchId ?? ""}
                                        onChange={(e) =>
                                            run(
                                                () =>
                                                    api(`/api/students/${s.id}/batch`, {
                                                        method: "PUT",
                                                        body: JSON.stringify({
                                                            batchId: e.target.value ? Number(e.target.value) : null,
                                                        }),
                                                    }),
                                                "Batch updated"
                                            )
                                        }
                                    >
                                        <option value="">No batch</option>
                                        {batches.map((b) => (
                                            <option key={b.id} value={b.id}>
                                                {b.name} ({b.departmentName})
                                            </option>
                                        ))}
                                    </select>
                                </td>
                            </tr>
                        ))}
                        {shown.length === 0 && (
                            <tr>
                                <td className={tdClass} colSpan={3}>
                                    No students found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}