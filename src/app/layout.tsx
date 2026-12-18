import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { StoreProvider } from "@/lib/store";
import { Shell } from "@/components/Shell";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  metadataBase: new URL("https://demo-inventario.yunilib.com"),
  title: "Inventário — demonstração",
  description:
    "Demonstração de sistema de inventário e vendas. Os dados são de exemplo e ficam apenas neste navegador.",
  openGraph: {
    title: "Inventário — demonstração",
    description:
      "Demonstração de sistema de inventário e vendas. Os dados são de exemplo e ficam apenas neste navegador.",
    url: "https://demo-inventario.yunilib.com",
    siteName: "Inventário — demonstração",
    locale: "pt_BR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Inventário — demonstração",
    description:
      "Demonstração de sistema de inventário e vendas. Os dados são de exemplo e ficam apenas neste navegador.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${fraunces.variable}`}>
      <body>
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
