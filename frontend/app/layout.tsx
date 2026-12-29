import type { Metadata } from "next";
import { Public_Sans } from "next/font/google";
import { ToastProvider } from "@/components/ui/Toast";
import { WakeServer } from "@/components/WakeServer";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // The browser tab shows the icon, an N, in front of this: together they read "Nexora",
  // like the logo. Everything that uses the name without the icon has it in full.
  title: "exora",
  applicationName: "Nexora",
  description:
    "Subjects, assignments and results for the students, teachers and administrators of one institute.",
  openGraph: { title: "Nexora", description: "Student management system", siteName: "Nexora", type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script sets data-theme before the page is drawn, so the server does not know it.
    <html lang="en" className={`${publicSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <WakeServer />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
