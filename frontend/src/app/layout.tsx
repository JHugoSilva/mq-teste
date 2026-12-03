import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
const title = "Minha lista — Histórico e snapshots";
const description = "Gerencie sua lista, acompanhe cada alteração e restaure snapshots.";
export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, type: "website", locale: "pt_BR" },
  twitter: { card: "summary_large_image", title, description },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
