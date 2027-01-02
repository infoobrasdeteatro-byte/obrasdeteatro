import LegalPage from "@/components/LegalPage";

export const metadata = {
  title: "Política de Reembolsos | ObrasDeTeatro®",
  description: "Política de Reembolsos de ObrasDeTeatro®: devoluciones, cancelaciones y cobros duplicados en las suscripciones de pago.",
};

// Las secciones sobre entradas y eventos del texto original (entradas para
// eventos, eventos cancelados, no asistencia) se retiraron a propósito: el
// módulo de ticketing todavía no existe. Volverán junto con
// /legal/venta-entradas cuando se construya.

const SECTIONS = [
  {
    title: "1. Objeto",
    content: [
      { type: "text", text: "La presente Política regula las condiciones aplicables a devoluciones, reembolsos, cancelaciones y solicitudes relacionadas con pagos efectuados a través de ObrasDeTeatro®." },
    ],
  },
  {
    title: "2. Ámbito de aplicación",
    content: [
      { type: "list", items: [
        "Suscripciones Premium, Destacadas y Empresas.",
        "Servicios adicionales ofrecidos por la plataforma.",
      ]},
    ],
  },
  {
    title: "3. Suscripciones",
    content: [
      { type: "text", text: "Los planes de suscripción proporcionan acceso inmediato a funcionalidades digitales." },
      { type: "highlight", text: "Una vez activado el acceso al servicio, no procederán reembolsos automáticos de períodos ya iniciados, salvo cuando exista obligación legal aplicable." },
    ],
  },
  {
    title: "4. Cancelación de suscripciones",
    content: [
      { type: "highlight", text: "El usuario puede cancelar su suscripción de pago en cualquier momento sin eliminar su cuenta, desde Cuenta → Suscripción y facturación." },
      { type: "text", text: "La cancelación:" },
      { type: "list", items: [
        "Detiene la renovación automática e impide futuros cobros.",
        "Mantiene el acceso a las funcionalidades del plan hasta el final del período ya abonado; después, la cuenta pasa al plan Gratuito, sin eliminarse.",
        "No generará devolución automática de importes previamente cobrados, incluida la parte no disfrutada del período en curso, salvo obligación legal aplicable.",
      ]},
      { type: "text", text: "Si el usuario decide además eliminar su cuenta con una suscripción activa, esta se cancela al completarse la eliminación, sin esperar al final del período abonado y sin devolución automática, salvo obligación legal aplicable." },
    ],
  },
  {
    title: "5. Cobros duplicados",
    content: [
      { type: "text", text: "Cuando se produzca un cobro duplicado por error técnico verificable, el usuario deberá comunicar la incidencia. ObrasDeTeatro® revisará la operación y procederá al reembolso cuando se confirme el error." },
    ],
  },
  {
    title: "6. Limitación de responsabilidad",
    content: [
      { type: "text", text: "ObrasDeTeatro® no será responsable de errores imputables a terceros, incidencias bancarias ni problemas técnicos ajenos a la plataforma." },
    ],
  },
  {
    title: "7. Contacto",
    content: [
      { type: "contact", items: [
        { label: "Solicitudes de reembolso", value: "comercial@obrasdeteatro.com", href: "mailto:comercial@obrasdeteatro.com" },
        { label: "Asuntos legales", value: "legal@obrasdeteatro.com", href: "mailto:legal@obrasdeteatro.com" },
        { label: "Protección de datos", value: "protecciondatos@obrasdeteatro.com", href: "mailto:protecciondatos@obrasdeteatro.com" },
        { label: "Contacto general", value: "info@obrasdeteatro.com", href: "mailto:info@obrasdeteatro.com" },
        { label: "Razón Social", value: "CONECTA PLUS GLOBAL, S.L." },
        { label: "Domicilio", value: "Carretera General del Sur, S/N, Local 3, 38107 – Santa Cruz de Tenerife, España" },
      ]},
    ],
  },
];

export default function ReembolsosPage() {
  return (
    <LegalPage
      title="Política de Reembolsos"
      lastUpdate="2 de enero de 2027"
      sections={SECTIONS}
    />
  );
}
