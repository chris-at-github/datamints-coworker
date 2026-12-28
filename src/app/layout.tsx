import type { Metadata } from "next";
import localFont from "next/font/local";
import "@/styles/application.css";
import { ToastProvider } from "@/components/Toast/Toast";
import { AppShell } from "@/modules/AppShell/AppShell";

// DM Sans from local files, so neither the dev server nor the build depends on Google Fonts.
// The design uses only 400 and 500 (docs/design/styleguide.md), plus 400 italic for emphasis in previews.
const dmSans = localFont({
  variable: "--font-family-default",
  src: [
    { path: "./fonts/dm-sans.woff2", weight: "400 500", style: "normal" },
    { path: "./fonts/dm-sans-italic.woff2", weight: "400", style: "italic" },
  ],
});

// Pages set only their own part of the title, e.g. "Timesheet | Co-Worker".
export const metadata: Metadata = {
  title: { default: "Co-Worker", template: "%s | Co-Worker" },
  description: "Everyday tools for working at datamints, starting with the timesheet.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body>
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}
