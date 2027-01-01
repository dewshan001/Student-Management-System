import type { Metadata } from "next";
import { Fraunces, Inter, Plus_Jakarta_Sans } from "next/font/google";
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

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Student Management System",
  description:
    "Student Management System for managing students, courses, enrollments, and role-based academic records.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("sms_theme");var isDark=t==="dark";var r=document.documentElement;r.classList.toggle("dark",isDark);r.style.colorScheme=isDark?"dark":"light";}catch(e){document.documentElement.classList.remove("dark");document.documentElement.style.colorScheme="light";}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakarta.variable} ${fraunces.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#F6F3EC] font-sans text-[#0F1E3C] antialiased selection:bg-[#0F1E3C]/15 selection:text-[#0F1E3C] dark:bg-[#070E1D] dark:text-[#F5F2EB] dark:selection:bg-[#D4A853]/30 dark:selection:text-[#FAF7F0]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
