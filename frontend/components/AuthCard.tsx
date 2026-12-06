import Link from "next/link";
import { ReactNode } from "react";

export const inputClass =
    "h-12 w-full rounded-xl border border-[#DCE1E8] bg-white px-4 text-sm text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10";

export const buttonClass =
    "mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(37,99,235,0.18)] transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60";

export const labelClass =
    "mb-2 block text-sm font-semibold text-[#334155]";

export function Alert({
    kind,
    children,
}: {
    kind: "error" | "info";
    children: ReactNode;
}) {
    const styles =
        kind === "error"
            ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
            : "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]";

    return (
        <div className={`mt-5 rounded-xl border px-4 py-3 ${styles}`}>
            <p className="text-sm font-medium leading-5">{children}</p>
        </div>
    );
}

export default function AuthCard({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle: string;
    children: ReactNode;
}) {
    return (
        <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-5 py-10">
            <div className="w-full max-w-[430px]">
                <Link href="/" className="mb-8 inline-flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] text-sm font-bold text-white">
                        N
                    </div>
                    <div>
                        <span className="block text-lg font-bold tracking-[-0.03em] text-[#0F172A]">
                            NEXORA
                        </span>
                        <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
                            Student Management
                        </span>
                    </div>
                </Link>

                <h1 className="text-[34px] font-bold leading-[1.1] tracking-[-0.035em] text-[#0F172A]">
                    {title}
                </h1>
                <p className="mt-3 text-[15px] leading-6 text-[#64748B]">
                    {subtitle}
                </p>

                <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.05)] sm:p-7">
                    {children}
                </div>
            </div>
        </main>
    );
}