import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { safeNextPath, withNext } from '@/lib/auth/next-param'
import { redireccionMunicipio } from '@/lib/espacios/redireccion'
import { COOKIE_ACTIVIDAD, SEGUNDOS_ACTIVIDAD } from '@/lib/red/actividad'

export async function middleware(request: NextRequest) {
  // El filtro por municipio de /espacios duplica la página de la ciudad: 301.
  if (request.nextUrl.pathname === '/espacios') {
    const ciudad = redireccionMunicipio(request.nextUrl.searchParams)
    if (ciudad) return NextResponse.redirect(new URL(ciudad, request.url), 301)
  }

  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  // «Última actividad» (Fase 2 de la red): como mucho una vez por hora por
  // navegador, marcado con una cookie. Un fallo no bloquea la navegación.
  if (user && !request.cookies.get(COOKIE_ACTIVIDAD)) {
    try {
      // La cookie solo se pone si se ha guardado: con error, se reintenta.
      const { error } = await supabase.rpc('registrar_actividad')
      if (!error) {
        supabaseResponse.cookies.set(COOKIE_ACTIVIDAD, '1', {
          maxAge: SEGUNDOS_ACTIVIDAD, httpOnly: true, sameSite: 'lax', secure: true, path: '/',
        })
      }
    } catch { /* se reintenta en la siguiente petición */ }
  }

  const { pathname } = request.nextUrl

  const isProtectedRoute =
    pathname.startsWith('/dashboard') ||
    // Perfiles: la ficha /perfil/<slug> es PÚBLICA -- la ven visitantes sin
    // cuenta, Google y las vistas previas de redes. Un startsWith('/perfil')
    // la arrastraba detrás del muro junto con las privadas. Se enumeran las
    // privadas una a una, como ya se hace más abajo con /castings.
    pathname === '/perfil' ||
    pathname.startsWith('/perfil/centro') ||
    pathname.startsWith('/perfil/bloque') ||
    pathname.startsWith('/mis-obras') ||
    pathname.startsWith('/cuenta') ||
    pathname.startsWith('/obras/nueva') ||
    (pathname.startsWith('/obras/') && pathname.endsWith('/editar')) ||
    // Castings: el listado y la ficha son públicos, pero crear, editar y
    // gestionar no. Se enumeran las rutas privadas una a una justamente para
    // no arrastrar /castings entero detrás del muro.
    pathname.startsWith('/mis-castings') ||
    pathname.startsWith('/mis-postulaciones') ||
    pathname.startsWith('/mis-formaciones') ||
    pathname.startsWith('/mis-espectaculos') ||
    pathname.startsWith('/castings/nuevo') ||
    (pathname.startsWith('/castings/') && pathname.endsWith('/editar')) ||
    pathname.startsWith('/admin')

  const isAuthRoute =
    pathname.startsWith('/auth') &&
    !pathname.startsWith('/auth/logout') &&
    !pathname.startsWith('/auth/callback') &&
    // /auth/confirm debe verificar el enlace aunque ya haya una sesión abierta
    // (exacta: /auth/confirmar y /auth/confirmada siguen como siempre).
    pathname !== '/auth/confirm' &&
    !pathname.startsWith('/auth/update-password')

  // Sin sesión en una ruta privada: al login, conservando a dónde iba para
  // volver tras iniciar sesión (solo rutas internas: lib/auth/next-param.ts).
  if (isProtectedRoute && !user) {
    return NextResponse.redirect(new URL(withNext('/auth/login', pathname + request.nextUrl.search), request.url))
  }

  // Con sesión en /auth: a `next` si es una ruta interna válida, como hace el
  // formulario de login; si no, al panel. Un `next` que vuelva a /auth solo
  // daría otro salto por aquí, así que también va al panel.
  if (isAuthRoute && user) {
    const next = safeNextPath(request.nextUrl.searchParams.get('next'))
    const destino = next !== null && !next.startsWith('/auth') ? next : '/dashboard'
    return NextResponse.redirect(new URL(destino, request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
