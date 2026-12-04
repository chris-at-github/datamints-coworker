import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "@/styles/application.css";
import { ToastProvider } from "@/components/Toast/Toast";
import { AppShell } from "@/modules/AppShell/AppShell";

// The design uses only 400 and 500 (docs/design/styleguide.md).
const dmSans = DM_Sans({
  variable: "--font-family-default",
  weight: ["400", "500"],
  subsets: ["latin"],
});

// 400 italic for emphasis in previews; adds an italic face to the same "DM Sans" family.
// A separate call: with style ["normal", "italic"] the Turbopack dev server fails to resolve the font files.
// Only its variable is set on <html>; styles keep using --font-family-default.
const dmSansItalic = DM_Sans({
  variable: "--font-family-italic",
  weight: "400",
  style: "italic",
  subsets: ["latin"],
});

// Pages set only their own part of the title, e.g. "Timesheet | Datamints Co-Worker".
export const metadata: Metadata = {
  title: { default: "Datamints Co-Worker", template: "%s | Datamints Co-Worker" },
  description: "Everyday tools for working at datamints, starting with the timesheet.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dmSans.variable} ${dmSansItalic.variable}`}>
      <body>
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}
