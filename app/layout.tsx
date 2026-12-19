import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Vive Chip", description: "Perfil médico de emergencia vinculado a tu chip NFC o código QR." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#dc2626" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="es"><body className="min-h-dvh antialiased">{children}</body></html>);
}
