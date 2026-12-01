import localFont from 'next/font/local'

/**
 * Tipografías del sitio, alojadas en el propio proyecto (app/fuentes/). Antes
 * las bajaba next/font/google en cada build y el build fallaba cuando Google
 * Fonts no respondía.
 *
 * Los .woff2 son, sin modificar, los que servía next/font/google (licencia SIL
 * OFL 1.1, en OFL.txt junto a cada familia). Google los reparte por
 * subconjuntos de caracteres: cada uno es aquí una llamada con su unicode-range
 * y la misma familia, para que el navegador solo descargue los que usa. Solo
 * «latin» se precarga y define la variable CSS, con su fuente de respaldo
 * (app/fuentes/respaldo.css).
 *
 * El orden importa: algunos rangos se solapan y gana la última cara declarada,
 * por eso «latin» va al final de cada familia. Next exige valores literales,
 * así que no se puede abreviar con constantes.
 */

const newsreaderVietnamese = localFont({
  src: [
    { path: './fuentes/newsreader/newsreader-vietnamese-italic.woff2', weight: '300', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-vietnamese-italic.woff2', weight: '400', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-vietnamese-italic.woff2', weight: '500', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-vietnamese-italic.woff2', weight: '600', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-vietnamese.woff2', weight: '300', style: 'normal' },
    { path: './fuentes/newsreader/newsreader-vietnamese.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/newsreader/newsreader-vietnamese.woff2', weight: '500', style: 'normal' },
    { path: './fuentes/newsreader/newsreader-vietnamese.woff2', weight: '600', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'Newsreader' },
    { prop: 'unicode-range', value: 'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const newsreaderLatinExt = localFont({
  src: [
    { path: './fuentes/newsreader/newsreader-latin-ext-italic.woff2', weight: '300', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-latin-ext-italic.woff2', weight: '400', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-latin-ext-italic.woff2', weight: '500', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-latin-ext-italic.woff2', weight: '600', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-latin-ext.woff2', weight: '300', style: 'normal' },
    { path: './fuentes/newsreader/newsreader-latin-ext.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/newsreader/newsreader-latin-ext.woff2', weight: '500', style: 'normal' },
    { path: './fuentes/newsreader/newsreader-latin-ext.woff2', weight: '600', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'Newsreader' },
    { prop: 'unicode-range', value: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

export const newsreader = localFont({
  src: [
    { path: './fuentes/newsreader/newsreader-latin-italic.woff2', weight: '300', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-latin-italic.woff2', weight: '400', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-latin-italic.woff2', weight: '500', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-latin-italic.woff2', weight: '600', style: 'italic' },
    { path: './fuentes/newsreader/newsreader-latin.woff2', weight: '300', style: 'normal' },
    { path: './fuentes/newsreader/newsreader-latin.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/newsreader/newsreader-latin.woff2', weight: '500', style: 'normal' },
    { path: './fuentes/newsreader/newsreader-latin.woff2', weight: '600', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'Newsreader' },
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
  display: 'swap',
  variable: '--font-newsreader',
  adjustFontFallback: false,
  fallback: ['"Newsreader Fallback"'],
})

const ibmPlexSansCyrillicExt = localFont({
  src: [
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-cyrillic-ext.woff2', weight: '300', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-cyrillic-ext.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-cyrillic-ext.woff2', weight: '500', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-cyrillic-ext.woff2', weight: '600', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Sans' },
    { prop: 'font-stretch', value: '100%' },
    { prop: 'unicode-range', value: 'U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const ibmPlexSansCyrillic = localFont({
  src: [
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-cyrillic.woff2', weight: '300', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-cyrillic.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-cyrillic.woff2', weight: '500', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-cyrillic.woff2', weight: '600', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Sans' },
    { prop: 'font-stretch', value: '100%' },
    { prop: 'unicode-range', value: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const ibmPlexSansGreek = localFont({
  src: [
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-greek.woff2', weight: '300', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-greek.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-greek.woff2', weight: '500', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-greek.woff2', weight: '600', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Sans' },
    { prop: 'font-stretch', value: '100%' },
    { prop: 'unicode-range', value: 'U+0370-0377, U+037A-037F, U+0384-038A, U+038C, U+038E-03A1, U+03A3-03FF' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const ibmPlexSansVietnamese = localFont({
  src: [
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-vietnamese.woff2', weight: '300', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-vietnamese.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-vietnamese.woff2', weight: '500', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-vietnamese.woff2', weight: '600', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Sans' },
    { prop: 'font-stretch', value: '100%' },
    { prop: 'unicode-range', value: 'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const ibmPlexSansLatinExt = localFont({
  src: [
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-latin-ext.woff2', weight: '300', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-latin-ext.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-latin-ext.woff2', weight: '500', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-latin-ext.woff2', weight: '600', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Sans' },
    { prop: 'font-stretch', value: '100%' },
    { prop: 'unicode-range', value: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

export const ibmPlexSans = localFont({
  src: [
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-latin.woff2', weight: '300', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-latin.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-latin.woff2', weight: '500', style: 'normal' },
    { path: './fuentes/ibm-plex-sans/ibm-plex-sans-latin.woff2', weight: '600', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Sans' },
    { prop: 'font-stretch', value: '100%' },
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
  display: 'swap',
  variable: '--font-ibm-plex-sans',
  adjustFontFallback: false,
  fallback: ['"IBM Plex Sans Fallback"'],
})

const ibmPlexMonoCyrillicExt = localFont({
  src: [
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-cyrillic-ext-400.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-cyrillic-ext-500.woff2', weight: '500', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Mono' },
    { prop: 'unicode-range', value: 'U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const ibmPlexMonoCyrillic = localFont({
  src: [
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-cyrillic-400.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-cyrillic-500.woff2', weight: '500', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Mono' },
    { prop: 'unicode-range', value: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const ibmPlexMonoSymbols2 = localFont({
  src: [
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-symbols2-400.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-symbols2-500.woff2', weight: '500', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Mono' },
    { prop: 'unicode-range', value: 'U+2000-2001, U+2004-2008, U+200A, U+23B8-23BD, U+2500-259F' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const ibmPlexMonoVietnamese = localFont({
  src: [
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-vietnamese-400.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-vietnamese-500.woff2', weight: '500', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Mono' },
    { prop: 'unicode-range', value: 'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const ibmPlexMonoLatinExt = localFont({
  src: [
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-latin-ext-400.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-latin-ext-500.woff2', weight: '500', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Mono' },
    { prop: 'unicode-range', value: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF' },
  ],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

export const ibmPlexMono = localFont({
  src: [
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-latin-400.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/ibm-plex-mono/ibm-plex-mono-latin-500.woff2', weight: '500', style: 'normal' },
  ],
  declarations: [
    { prop: 'font-family', value: 'IBM Plex Mono' },
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
  display: 'swap',
  variable: '--font-ibm-plex-mono',
  adjustFontFallback: false,
  fallback: ['"IBM Plex Mono Fallback"'],
})

/** Los demás subconjuntos. Se exportan para que el compilador no descarte su CSS. */
export const otrosSubconjuntos = [
  newsreaderVietnamese,
  newsreaderLatinExt,
  ibmPlexSansCyrillicExt,
  ibmPlexSansCyrillic,
  ibmPlexSansGreek,
  ibmPlexSansVietnamese,
  ibmPlexSansLatinExt,
  ibmPlexMonoCyrillicExt,
  ibmPlexMonoCyrillic,
  ibmPlexMonoSymbols2,
  ibmPlexMonoVietnamese,
  ibmPlexMonoLatinExt,
]
