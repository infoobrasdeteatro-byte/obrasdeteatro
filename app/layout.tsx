import type { Metadata, Viewport } from "next"
import { ibmPlexMono, ibmPlexSans, newsreader } from "./fuentes"
import "./fuentes/respaldo.css"
import "./globals.css"
import CookieBanner from "@/components/CookieBanner"
import Analitica from "@/components/Analitica"
import SiteFooter from "@/components/SiteFooter"

export const metadata: Metadata = {
  // Dominio canónico para las URL absolutas de Open Graph y Twitter (la raíz
  // sin www redirige con 308 a www).
  metadataBase: new URL("https://www.obrasdeteatro.com"),
  title: "ObrasDeTeatro® — Plataforma profesional de teatro en español",
  description: "Conectamos actores, directores, dramaturgos, compañías y teatros de toda la comunidad hispanohablante.",
  // Versión instalable (ver app/manifest.ts). En iPhone, al añadirla a la
  // pantalla de inicio se abre a pantalla completa y con este nombre.
  appleWebApp: {
    capable: true,
    title: "ObrasDeTeatro",
    statusBarStyle: "default",
  },
}

// Color de la barra del navegador y del sistema: el blanco de la cabecera,
// para que la web se vea igual que hasta ahora.
export const viewport: Viewport = {
  themeColor: "#ffffff",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="es"
      className={`${newsreader.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
    >
      <body>
        {children}
        <SiteFooter />
        <CookieBanner />
        <Analitica />
      </body>
    </html>
  )
}
