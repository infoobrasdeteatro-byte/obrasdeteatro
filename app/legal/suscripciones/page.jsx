import LegalPage from "@/components/LegalPage";
import { PLANES } from "@/lib/plans";

export const metadata = {
  title: "Condiciones de Suscripción | ObrasDeTeatro®",
  description: "Condiciones de Suscripción de ObrasDeTeatro®: planes, pago, renovación automática, cancelación y desistimiento.",
};

// Nombre y precio de cada plan se leen de lib/plans.ts (la misma fuente que
// /precios) para que el texto legal no vuelva a desfasarse del precio real.
// Los beneficios resumen solo lo que ya funciona hoy; las funciones marcadas
// «Próximamente» en /precios no se enumeran aquí. Los límites de castings son
// los que aplica el trigger castings_sync_estado: castings activos a la vez.
const BENEFICIOS = {
  gratuito: "perfil básico en el directorio, acceso a la Biblioteca Digital, hasta 3 obras publicadas y hasta 3 convocatorias publicadas al mes. No incluye la publicación de castings.",
  premium: "perfil profesional completo, obras publicadas ilimitadas, convocatorias sin límite mensual y publicación de hasta 3 castings activos a la vez, con gestión de las candidaturas recibidas.",
  destacado: "todo lo del plan Premium, perfil destacado en el directorio, prioridad en búsquedas, analítica del perfil y publicación de hasta 10 castings activos a la vez.",
  empresas: "perfil institucional con gestión de equipo, prioridad máxima en el directorio, convocatorias sin límite mensual, castings activos ilimitados y soporte prioritario con gestor asignado.",
};

const importe = (valor) => `${valor.toFixed(2).replace(".", ",")} €`;
const formatoPrecio = (plan) =>
  plan.precio === 0
    ? "0 €"
    : plan.precioAnual
      ? `${importe(plan.precio)}/mes o ${importe(plan.precioAnual)}/año en pago anual por adelantado`
      : `${importe(plan.precio)}/mes`;

const SECTIONS = [
  {
    title: "1. Objeto",
    content: [
      { type: "text", text: "Las presentes Condiciones regulan la contratación, renovación y cancelación de los planes de suscripción ofrecidos por ObrasDeTeatro®, plataforma gestionada por CONECTA PLUS GLOBAL, S.L." },
      { type: "highlight", text: "La contratación de cualquier plan implica la aceptación íntegra de estas condiciones." },
    ],
  },
  {
    title: "2. Planes disponibles",
    content: [
      { type: "list", items: PLANES.map((plan) => `${plan.nombre} (${formatoPrecio(plan)}): ${BENEFICIOS[plan.id]}`) },
      { type: "text", text: "El detalle completo y actualizado de las funcionalidades de cada plan se publica en la página de precios (/precios)." },
    ],
  },
  {
    title: "3. Método de pago",
    content: [
      { type: "text", text: "Los pagos serán gestionados mediante Stripe u otros proveedores autorizados. Los métodos disponibles podrán incluir tarjeta de crédito, tarjeta de débito, Apple Pay, Google Pay y otros métodos habilitados." },
      { type: "text", text: "Los precios se expresan en euros. Cuando el pago se realice desde fuera de la zona euro, el proveedor de pagos podrá mostrar y cobrar el importe en la moneda local del usuario, convertido al tipo de cambio vigente en el momento de cada cobro e incluyendo el coste de conversión que aplica dicho proveedor. Por ello, el importe en moneda local de las renovaciones puede variar ligeramente de un período a otro, aunque el precio en euros no cambie." },
    ],
  },
  {
    title: "4. Renovación automática",
    content: [
      { type: "text", text: "Las suscripciones de pago se renovarán automáticamente al finalizar cada período contratado: cada mes en la modalidad mensual y cada año en la modalidad anual, por el mismo importe del período elegido." },
      { type: "highlight", text: "El usuario autoriza expresamente dicha renovación al contratar un plan de pago." },
    ],
  },
  {
    title: "5. Cancelación",
    content: [
      { type: "highlight", text: "El usuario puede cancelar su suscripción de pago en cualquier momento sin eliminar su cuenta, desde Cuenta → Suscripción y facturación." },
      { type: "text", text: "La cancelación detiene la renovación automática. El usuario conserva las funcionalidades de su plan hasta el final del período ya abonado y, a partir de esa fecha, su cuenta pasa al plan Gratuito, sin nuevos cobros." },
      { type: "text", text: "El perfil, las obras y los demás contenidos del usuario no se eliminan. Las funcionalidades exclusivas de los planes de pago dejan de estar disponibles (por ejemplo, la galería y el portfolio dejan de mostrarse en el perfil público) y se aplican los límites del plan Gratuito. Si el usuario vuelve a contratar un plan de pago, recupera las funcionalidades correspondientes." },
      { type: "text", text: "La cancelación no supondrá la devolución automática de cantidades ya abonadas, salvo obligación legal aplicable." },
      { type: "text", text: "Eliminar la cuenta (Cuenta → Eliminar cuenta) es un trámite distinto y voluntario. Si el usuario lo completa con una suscripción activa, esta se cancela en ese momento, sin esperar al final del período abonado, y se pierde el acceso a la cuenta." },
    ],
  },
  {
    title: "6. Derecho de desistimiento",
    content: [
      { type: "text", text: "Cuando resulte aplicable conforme a la normativa de consumidores y usuarios, el usuario podrá ejercer su derecho de desistimiento dentro de los plazos legalmente establecidos." },
      { type: "text", text: "Sin embargo, cuando el usuario solicite expresamente el acceso inmediato a servicios digitales, podrá perder dicho derecho una vez iniciada la prestación efectiva del servicio." },
    ],
  },
  {
    title: "7. Limitación de responsabilidad",
    content: [
      { type: "text", text: "La contratación de un plan premium no garantiza contrataciones profesionales, participación en castings, selección en convocatorias, obtención de subvenciones, participación en festivales ni beneficios económicos." },
      { type: "text", text: "Las funcionalidades premium constituyen herramientas tecnológicas de apoyo." },
    ],
  },
  {
    title: "8. Contacto",
    content: [
      { type: "contact", items: [
        { label: "Facturación y comercial", value: "comercial@obrasdeteatro.com", href: "mailto:comercial@obrasdeteatro.com" },
        { label: "Asuntos legales", value: "legal@obrasdeteatro.com", href: "mailto:legal@obrasdeteatro.com" },
        { label: "Protección de datos", value: "protecciondatos@obrasdeteatro.com", href: "mailto:protecciondatos@obrasdeteatro.com" },
        { label: "Contacto general", value: "info@obrasdeteatro.com", href: "mailto:info@obrasdeteatro.com" },
        { label: "Razón Social", value: "CONECTA PLUS GLOBAL, S.L." },
        { label: "Domicilio", value: "Carretera General del Sur, S/N, Local 3, 38107 – Santa Cruz de Tenerife, España" },
      ]},
    ],
  },
];

export default function SuscripcionesPage() {
  return (
    <LegalPage
      title="Condiciones de Suscripción"
      lastUpdate="2 de enero de 2027"
      sections={SECTIONS}
    />
  );
}
