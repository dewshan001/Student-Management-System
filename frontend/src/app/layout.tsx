import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ScholarOS — Student Enrollment & Management System",
  description:
    "Modern academic SaaS platform for student records, course catalogs, enrollments, and role-based administration.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("sms_theme");var isDark=t!=="light";var r=document.documentElement;r.classList.toggle("dark",isDark);r.style.colorScheme=isDark?"dark":"light";}catch(e){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark";}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakarta.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#F4F7FF] font-sans text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-900 dark:bg-[#070B19] dark:text-slate-100 dark:selection:bg-indigo-500/30 dark:selection:text-indigo-100">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
