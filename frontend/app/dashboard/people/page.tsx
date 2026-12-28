"use client";

import { GraduationCap, Pencil, Plus, Presentation, ShieldCheck, Trash2, UserCheck, Users, UserX } from "lucide-react";
import { useCallback } from "react";
import { PersonSheet } from "@/components/admin/PersonSheet";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PersonCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { Stats } from "@/components/ui/Stats";
import { useToast } from "@/components/ui/Toast";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { usePagedList } from "@/hooks/usePagedList";
import { useSheet } from "@/hooks/useSheet";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { api, read } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { count, fullName, roleLabels } from "@/lib/labels";
import { remove } from "@/lib/save";
import { loadStats } from "@/lib/stats";
import type { Department, User } from "@/lib/types";

const roleTones = { STUDENT: "blue", TEACHER: "violet", ADMIN: "orange" } as const;
const states = [
  { value: "waiting", label: "Waiting for approval" },
  { value: "approved", label: "Approved" },
];
const roles = Object.entries(roleLabels).map(([value, label]) => ({ value, label }));

async function loadNumbers() {
  const { waitingAccounts: waiting, accounts: all, students, teachers, admins } = await loadStats();
  return { waiting, all, students, teachers, admins };
}

export default function PeoplePage() {
  const toast = useToast();
  const [filters, setFilters] = useUrlFilters({ search: "", role: "", state: "" });
  const people = usePagedList<User>("/api/users", {
    search: filters.search,
    filters: { role: filters.role, state: filters.state },
    defaultSort: { key: "name" },
  });
  const departments = useLoad(useCallback(() => read<Department[]>("/api/departments"), []));
  const { data: numbers, ...stats } = useLoad(loadNumbers);
  const editor = useSheet<User>();
  const deleter = useSheet<User>();
  const approver = useSheet<User>();

  function changed() {
    void people.reload();
    void stats.reload();
  }

  const departmentName = (id: number | null) => departments.data?.find((d) => d.id === id)?.name;
  const name = (user: User) => fullName(user) || user.email;
  const refusing = deleter.item?.approved === false;

  return (
    <>
      <PageHeader
        title="People"
        count={people.total}
        description="Everyone who can sign in: students, teachers and administrators."
        actions={
          <Button variant="primary" onClick={() => editor.show()}>
            <Plus aria-hidden className="size-4" />
            Add person
          </Button>
        }
      />

      <Stats
        failed={Boolean(stats.error)}
        items={[
          { icon: Users, tone: "teal", label: "Everyone", value: numbers?.all, href: "/dashboard/people" },
          { icon: GraduationCap, tone: "blue", label: "Students", value: numbers?.students, href: "/dashboard/people?role=STUDENT" },
          { icon: Presentation, tone: "violet", label: "Teachers", value: numbers?.teachers, href: "/dashboard/people?role=TEACHER" },
          { icon: ShieldCheck, tone: "orange", label: "Administrators", value: numbers?.admins, href: "/dashboard/people?role=ADMIN" },
        ]}
      />

      {Boolean(numbers?.waiting) && filters.state !== "waiting" && (
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-panel bg-warn-soft py-2 pr-2 pl-4 text-sm text-warn">
          <span className="mr-auto font-medium">
            {count(numbers!.waiting, "new account waits", "new accounts wait")} for your approval.
          </span>
          <Button onClick={() => setFilters({ search: "", role: "", state: "waiting" })}>Show</Button>
        </div>
      )}

      <Toolbar>
        <SearchField label="Search name or email" value={filters.search} onChange={(search) => setFilters({ search })} />
        <FilterChip label="Role" options={roles} value={filters.role} onChange={(role) => setFilters({ role })} />
        <FilterChip label="Account" options={states} value={filters.state} onChange={(state) => setFilters({ state })} />
      </Toolbar>

      <DataTable
        label="People"
        {...people.table}
        rowKey={(user) => user.id}
        rowName={name}
        columns={[
          {
            key: "name",
            header: "Name",
            sort: true,
            cell: (user) => <PersonCell name={name(user)} detail={fullName(user) ? user.email : "No name"} />,
          },
          {
            key: "role",
            header: "Role",
            sort: true,
            cell: (user) => <Badge tone={roleTones[user.role]}>{roleLabels[user.role]}</Badge>,
          },
          {
            key: "account",
            header: "Account",
            cell: (user) =>
              user.approved ? (
                <span className="text-muted">Approved</span>
              ) : user.emailVerified ? (
                <Button onClick={() => approver.show(user)}>Approve</Button>
              ) : (
                <Badge>Email not confirmed</Badge>
              ),
          },
          {
            key: "work",
            header: "Department",
            cell: (user) =>
              user.role === "TEACHER" && (
                <span className="block">
                  {departmentName(user.departmentId) ?? <span className="text-muted">Not set</span>}
                  {user.jobTitle && <span className="block text-ui text-muted">{user.jobTitle}</span>}
                </span>
              ),
          },
          {
            key: "phone",
            header: "Phone",
            cell: (user) => user.role !== "ADMIN" && (user.phone || <span className="text-muted">Not set</span>),
          },
          { key: "createdAt", header: "Added", sort: true, number: true, cell: (user) => formatDate(user.createdAt) },
        ]}
        actions={(user) => [
          ...(user.approved ? [] : [{ label: "Approve", icon: UserCheck, onSelect: () => approver.show(user) }]),
          { label: "Edit", icon: Pencil, onSelect: () => editor.show(user) },
          "separator",
          // The server keeps every administrator account.
          { label: user.approved ? "Delete" : "Refuse", icon: user.approved ? Trash2 : UserX, danger: true, disabled: user.role === "ADMIN", onSelect: () => deleter.show(user) },
        ]}
        empty={
          filters.state === "waiting" && !filters.search && !filters.role ? (
            <EmptyState title="Nobody is waiting">New people who make their own account show up here.</EmptyState>
          ) : people.filtered ? (
            <EmptyState title="Nobody matches">Try another name, or clear the filters.</EmptyState>
          ) : (
            <EmptyState title="No people yet">Add the first teacher or student.</EmptyState>
          )
        }
      />

      <PersonSheet
        key={editor.id}
        open={editor.open}
        person={editor.item}
        departments={departments.data ?? []}
        onClose={editor.close}
        onSaved={changed}
      />

      <ConfirmDialog
        open={approver.open}
        onClose={approver.close}
        title={`Approve ${approver.item ? name(approver.item) : ""}?`}
        confirmLabel="Approve"
        variant="primary"
        onConfirm={async () => {
          await api(`/api/users/${approver.item!.id}/approve`, { method: "POST" });
          toast(`${name(approver.item!)} can sign in now`);
          changed();
        }}
      >
        {approver.item?.email} gets into the portal as {approver.item && roleLabels[approver.item.role].toLowerCase()}.
        Approve only someone you know. For another role, edit the person first.
      </ConfirmDialog>

      <ConfirmDialog
        open={deleter.open}
        onClose={deleter.close}
        title={`${refusing ? "Refuse" : "Delete"} ${deleter.item ? name(deleter.item) : ""}?`}
        confirmLabel={refusing ? "Refuse account" : "Delete person"}
        onConfirm={async () => {
          await remove(`/api/users/${deleter.item!.id}`);
          toast(`${name(deleter.item!)} ${refusing ? "refused" : "deleted"}`);
          changed();
        }}
      >
        {refusing
          ? "The request is removed. This person can ask again later."
          : "The account and the profile are removed. This can't be undone."}
      </ConfirmDialog>
    </>
  );
}
