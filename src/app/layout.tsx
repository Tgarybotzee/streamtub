import type { Metadata } from "next";
import "./globals.css";
import { StreamTubProvider } from "@/components/StreamTubProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "StreamTub — Watch Movies & Series",
  description: "Stream trending movies, web series, Hollywood, Bollywood, Korean & regional cinema.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StreamTubProvider>
          <AppShell>{children}</AppShell>
        </StreamTubProvider>
      </body>
    </html>
  );
}
