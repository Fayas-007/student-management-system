import Link from "next/link";
import { cx } from "@/lib/cx";

// Who the users are: one bar, with a part for each role. A click filters the list under it.
export function UserShare({
  numbers,
  role,
}: {
  numbers: { students: number; teachers: number; admins: number };
  // The role in the filter
  role: string;
}) {
  const parts = [
    { role: "STUDENT", label: "Students", value: numbers.students, colour: "bg-accent" },
    { role: "TEACHER", label: "Teachers", value: numbers.teachers, colour: "bg-gold" },
    { role: "ADMIN", label: "Administrators", value: numbers.admins, colour: "bg-subtle" },
  ];

  return (
    <nav aria-label="Users by role" className="mb-6 animate-rise max-md:mb-4">
      <div aria-hidden className="flex h-4 gap-0.5 overflow-hidden rounded-full">
        {parts.map((p) => (
          <span
            key={p.role}
            className={cx("min-w-2 transition-opacity", p.colour, role && role !== p.role && "opacity-30")}
            style={{ flexGrow: p.value, flexBasis: 0 }}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-2">
        {parts.map((p) => (
          <li key={p.role}>
            <Link
              href={role === p.role ? "/dashboard/people" : `/dashboard/people?role=${p.role}`}
              aria-current={role === p.role ? "true" : undefined}
              className={cx(
                "group flex min-h-11 items-center gap-2 rounded-control px-3 text-sm transition-colors hover:bg-surface",
                role === p.role && "bg-surface font-medium"
              )}
            >
              <span aria-hidden className={cx("size-2.5 rounded-full transition-[scale] duration-200 group-hover:scale-160", p.colour)} />
              <span className="text-xl font-bold tabular-nums">{p.value}</span>
              {p.value === 1 ? p.label.slice(0, -1) : p.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
