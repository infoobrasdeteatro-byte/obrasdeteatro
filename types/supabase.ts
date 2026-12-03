export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_requests: {
        Row: {
          created_at: string | null
          id: string
          profile_id: string
          prompt: string | null
          request_type: string
          response: string | null
          tokens_used: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          profile_id: string
          prompt?: string | null
          request_type: string
          response?: string | null
          tokens_used?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          profile_id?: string
          prompt?: string | null
          request_type?: string
          response?: string | null
          tokens_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_requests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ip_address: string | null
          new_data: Json | null
          old_data: Json | null
          profile_id: string | null
          record_id: string | null
          table_name: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ip_address?: string | null
          new_data?: Json | null
          old_data?: Json | null
          profile_id?: string | null
          record_id?: string | null
          table_name?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ip_address?: string | null
          new_data?: Json | null
          old_data?: Json | null
          profile_id?: string | null
          record_id?: string | null
          table_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      alertas_convocatorias: {
        Row: {
          activa: boolean
          castings_activa: boolean
          castings_disciplinas: string[]
          castings_edad: number | null
          castings_genero: string | null
          castings_paises: string[]
          castings_solo_remunerados: boolean
          categorias: string[]
          created_at: string
          frecuencia: string
          paises: string[]
          profile_id: string
          ultimo_envio_at: string | null
          updated_at: string
        }
        Insert: {
          activa?: boolean
          castings_activa?: boolean
          castings_disciplinas?: string[]
          castings_edad?: number | null
          castings_genero?: string | null
          castings_paises?: string[]
          castings_solo_remunerados?: boolean
          categorias?: string[]
          created_at?: string
          frecuencia?: string
          paises?: string[]
          profile_id: string
          ultimo_envio_at?: string | null
          updated_at?: string
        }
        Update: {
          activa?: boolean
          castings_activa?: boolean
          castings_disciplinas?: string[]
          castings_edad?: number | null
          castings_genero?: string | null
          castings_paises?: string[]
          castings_solo_remunerados?: boolean
          categorias?: string[]
          created_at?: string
          frecuencia?: string
          paises?: string[]
          profile_id?: string
          ultimo_envio_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alertas_convocatorias_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      boletin_config: {
        Row: {
          id: boolean
          nombre: string
          activo: boolean
          acceso: string
          dia_envio: number
          updated_at: string
        }
        Insert: {
          id?: boolean
          nombre?: string
          activo?: boolean
          acceso?: string
          dia_envio?: number
          updated_at?: string
        }
        Update: {
          id?: boolean
          nombre?: string
          activo?: boolean
          acceso?: string
          dia_envio?: number
          updated_at?: string
        }
        Relationships: []
      }
      boletin_envios: {
        Row: {
          id: string
          enviado_at: string
          destinatarios: number
          errores: number
          noticias: number
          convocatorias: number
          formaciones: number
          episodios: number
          es_prueba: boolean
        }
        Insert: {
          id?: string
          enviado_at?: string
          destinatarios?: number
          errores?: number
          noticias?: number
          convocatorias?: number
          formaciones?: number
          episodios?: number
          es_prueba?: boolean
        }
        Update: {
          id?: string
          enviado_at?: string
          destinatarios?: number
          errores?: number
          noticias?: number
          convocatorias?: number
          formaciones?: number
          episodios?: number
          es_prueba?: boolean
        }
        Relationships: []
      }
      boletin_suscriptores: {
        Row: {
          id: string
          email: string
          estado: string
          origen: string | null
          token_confirmacion_hash: string | null
          confirmacion_enviada_at: string | null
          consentimiento_at: string
          confirmado_at: string | null
          baja_at: string | null
          ultimo_envio_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          estado?: string
          origen?: string | null
          token_confirmacion_hash?: string | null
          confirmacion_enviada_at?: string | null
          consentimiento_at?: string
          confirmado_at?: string | null
          baja_at?: string | null
          ultimo_envio_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          estado?: string
          origen?: string | null
          token_confirmacion_hash?: string | null
          confirmacion_enviada_at?: string | null
          consentimiento_at?: string
          confirmado_at?: string | null
          baja_at?: string | null
          ultimo_envio_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      calls: {
        Row: {
          category: string | null
          ciudad: string | null
          created_at: string | null
          deadline: string | null
          deleted_at: string | null
          description: string | null
          entidad_convocante: string | null
          estado: string
          fecha_publicacion: string | null
          fuente_dominio: string | null
          id: string
          is_featured: boolean | null
          is_published: boolean | null
          location: string | null
          lote: string | null
          moderacion_entrada_at: string | null
          motivo_filtro: string | null
          motivo_rechazo: string | null
          origen: string
          pais_code: string | null
          prize: string | null
          profile_id: string
          slug: string | null
          title: string
          updated_at: string | null
          url_bases: string | null
          url_bases_normalizada: string | null
          view_count: number | null
        }
        Insert: {
          category?: string | null
          ciudad?: string | null
          created_at?: string | null
          deadline?: string | null
          deleted_at?: string | null
          description?: string | null
          entidad_convocante?: string | null
          estado?: string
          fecha_publicacion?: string | null
          fuente_dominio?: string | null
          id?: string
          is_featured?: boolean | null
          is_published?: boolean | null
          location?: string | null
          lote?: string | null
          moderacion_entrada_at?: string | null
          motivo_filtro?: string | null
          motivo_rechazo?: string | null
          origen?: string
          pais_code?: string | null
          prize?: string | null
          profile_id: string
          slug?: string | null
          title: string
          updated_at?: string | null
          url_bases?: string | null
          url_bases_normalizada?: string | null
          view_count?: number | null
        }
        Update: {
          category?: string | null
          ciudad?: string | null
          created_at?: string | null
          deadline?: string | null
          deleted_at?: string | null
          description?: string | null
          entidad_convocante?: string | null
          estado?: string
          fecha_publicacion?: string | null
          fuente_dominio?: string | null
          id?: string
          is_featured?: boolean | null
          is_published?: boolean | null
          location?: string | null
          lote?: string | null
          moderacion_entrada_at?: string | null
          motivo_filtro?: string | null
          motivo_rechazo?: string | null
          origen?: string
          pais_code?: string | null
          prize?: string | null
          profile_id?: string
          slug?: string | null
          title?: string
          updated_at?: string | null
          url_bases?: string | null
          url_bases_normalizada?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "calls_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      colaboradores: {
        Row: {
          activo: boolean
          created_at: string
          descripcion: string | null
          desde: string | null
          id: string
          logo_url: string | null
          noticias_fuente_id: string | null
          nombre: string
          orden: number
          pais_code: string | null
          tipo: string
          updated_at: string
          url_web: string | null
        }
        Insert: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          desde?: string | null
          id?: string
          logo_url?: string | null
          noticias_fuente_id?: string | null
          nombre: string
          orden?: number
          pais_code?: string | null
          tipo: string
          updated_at?: string
          url_web?: string | null
        }
        Update: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          desde?: string | null
          id?: string
          logo_url?: string | null
          noticias_fuente_id?: string | null
          nombre?: string
          orden?: number
          pais_code?: string | null
          tipo?: string
          updated_at?: string
          url_web?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "colaboradores_noticias_fuente_id_fkey"
            columns: ["noticias_fuente_id"]
            isOneToOne: false
            referencedRelation: "noticias_fuentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colaboradores_noticias_fuente_id_fkey"
            columns: ["noticias_fuente_id"]
            isOneToOne: false
            referencedRelation: "noticias_fuentes_publicas"
            referencedColumns: ["id"]
          },
        ]
      }
      espacios_escenicos: {
        Row: {
          accesibilidad: string | null
          aforo: number | null
          anio_inauguracion: number | null
          arquitecto: string | null
          codigo_postal: string | null
          created_at: string
          descripcion: string | null
          descripcion_origen: string | null
          direccion: string | null
          email: string | null
          estado: string
          fuente: string
          fuente_ref: string | null
          gestionado_por: string | null
          id: string
          imagen_autor: string | null
          imagen_fuente_url: string | null
          imagen_licencia: string | null
          imagen_url: string | null
          isla: string | null
          lat: number
          lon: number
          municipio: string
          municipio_slug: string
          nombre: string
          nombre_normalizado: string
          num_salas: number | null
          pais_code: string
          provincia: string | null
          redes: Json | null
          region: string
          slug: string
          telefono: string | null
          tipo: string
          titularidad: string | null
          updated_at: string
          verificado: boolean
          web: string | null
          wikidata_id: string | null
        }
        Insert: {
          accesibilidad?: string | null
          aforo?: number | null
          anio_inauguracion?: number | null
          arquitecto?: string | null
          codigo_postal?: string | null
          created_at?: string
          descripcion?: string | null
          descripcion_origen?: string | null
          direccion?: string | null
          email?: string | null
          estado?: string
          fuente?: string
          fuente_ref?: string | null
          gestionado_por?: string | null
          id?: string
          imagen_autor?: string | null
          imagen_fuente_url?: string | null
          imagen_licencia?: string | null
          imagen_url?: string | null
          isla?: string | null
          lat: number
          lon: number
          municipio: string
          municipio_slug?: string
          nombre: string
          nombre_normalizado?: string
          num_salas?: number | null
          pais_code: string
          provincia?: string | null
          redes?: Json | null
          region: string
          slug?: string
          telefono?: string | null
          tipo: string
          titularidad?: string | null
          updated_at?: string
          verificado?: never
          web?: string | null
          wikidata_id?: string | null
        }
        Update: {
          accesibilidad?: string | null
          aforo?: number | null
          anio_inauguracion?: number | null
          arquitecto?: string | null
          codigo_postal?: string | null
          created_at?: string
          descripcion?: string | null
          descripcion_origen?: string | null
          direccion?: string | null
          email?: string | null
          estado?: string
          fuente?: string
          fuente_ref?: string | null
          gestionado_por?: string | null
          id?: string
          imagen_autor?: string | null
          imagen_fuente_url?: string | null
          imagen_licencia?: string | null
          imagen_url?: string | null
          isla?: string | null
          lat?: number
          lon?: number
          municipio?: string
          municipio_slug?: string
          nombre?: string
          nombre_normalizado?: string
          num_salas?: number | null
          pais_code?: string
          provincia?: string | null
          redes?: Json | null
          region?: string
          slug?: string
          telefono?: string | null
          tipo?: string
          titularidad?: string | null
          updated_at?: string
          verificado?: never
          web?: string | null
          wikidata_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "espacios_escenicos_gestionado_por_fkey"
            columns: ["gestionado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      espacios_reclamaciones: {
        Row: {
          created_at: string
          espacio_id: string
          estado: string
          id: string
          mensaje: string
          profile_id: string
          resuelta_at: string | null
        }
        Insert: {
          created_at?: string
          espacio_id: string
          estado?: string
          id?: string
          mensaje: string
          profile_id: string
          resuelta_at?: string | null
        }
        Update: {
          created_at?: string
          espacio_id?: string
          estado?: string
          id?: string
          mensaje?: string
          profile_id?: string
          resuelta_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "espacios_reclamaciones_espacio_id_fkey"
            columns: ["espacio_id"]
            isOneToOne: false
            referencedRelation: "espacios_escenicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "espacios_reclamaciones_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      espacios_sugerencias: {
        Row: {
          created_at: string
          email: string | null
          espacio_id: string
          estado: string
          id: string
          ip_hash: string | null
          motivo_filtro: string | null
          profile_id: string | null
          resuelta_at: string | null
          texto: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          espacio_id: string
          estado?: string
          id?: string
          ip_hash?: string | null
          motivo_filtro?: string | null
          profile_id?: string | null
          resuelta_at?: string | null
          texto: string
        }
        Update: {
          created_at?: string
          email?: string | null
          espacio_id?: string
          estado?: string
          id?: string
          ip_hash?: string | null
          motivo_filtro?: string | null
          profile_id?: string | null
          resuelta_at?: string | null
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "espacios_sugerencias_espacio_id_fkey"
            columns: ["espacio_id"]
            isOneToOne: false
            referencedRelation: "espacios_escenicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "espacios_sugerencias_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      formaciones: {
        Row: {
          ciudad: string | null
          created_at: string
          descripcion: string | null
          disciplina: string
          duracion: string | null
          email_inscripcion: string | null
          es_gratuita: boolean
          estado: string
          fecha_fin: string | null
          fecha_inicio: string | null
          fecha_publicacion: string | null
          horario: string | null
          id: string
          imparte: string | null
          lugar: string | null
          modalidad: string
          moneda: string | null
          motivo_retirada: string | null
          nivel: string | null
          pais_code: string | null
          plazas: number | null
          precio: number | null
          profile_id: string
          requisitos: string | null
          slug: string
          tipo: string
          titulo: string
          updated_at: string
          url_inscripcion: string | null
        }
        Insert: {
          ciudad?: string | null
          created_at?: string
          descripcion?: string | null
          disciplina?: string
          duracion?: string | null
          email_inscripcion?: string | null
          es_gratuita?: boolean
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string | null
          fecha_publicacion?: string | null
          horario?: string | null
          id?: string
          imparte?: string | null
          lugar?: string | null
          modalidad?: string
          moneda?: string | null
          motivo_retirada?: string | null
          nivel?: string | null
          pais_code?: string | null
          plazas?: number | null
          precio?: number | null
          profile_id: string
          requisitos?: string | null
          slug?: string
          tipo: string
          titulo: string
          updated_at?: string
          url_inscripcion?: string | null
        }
        Update: {
          ciudad?: string | null
          created_at?: string
          descripcion?: string | null
          disciplina?: string
          duracion?: string | null
          email_inscripcion?: string | null
          es_gratuita?: boolean
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string | null
          fecha_publicacion?: string | null
          horario?: string | null
          id?: string
          imparte?: string | null
          lugar?: string | null
          modalidad?: string
          moneda?: string | null
          motivo_retirada?: string | null
          nivel?: string | null
          pais_code?: string | null
          plazas?: number | null
          precio?: number | null
          profile_id?: string
          requisitos?: string | null
          slug?: string
          tipo?: string
          titulo?: string
          updated_at?: string
          url_inscripcion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "formaciones_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cartelera_generos: {
        Row: {
          activo: boolean
          etiqueta: string
          id: string
          orden: number
        }
        Insert: {
          activo?: boolean
          etiqueta: string
          id: string
          orden?: number
        }
        Update: {
          activo?: boolean
          etiqueta?: string
          id?: string
          orden?: number
        }
        Relationships: []
      }
      cartelera_limites_plan: {
        Row: {
          max_activos: number | null
          plan: string
          semanas_destacado_mes: number
        }
        Insert: {
          max_activos?: number | null
          plan: string
          semanas_destacado_mes?: number
        }
        Update: {
          max_activos?: number | null
          plan?: string
          semanas_destacado_mes?: number
        }
        Relationships: []
      }
      espectaculos: {
        Row: {
          cartel_url: string | null
          compania_nombre: string
          created_at: string
          duracion_min: number | null
          edad_minima: number | null
          estado: string
          genero_id: string
          id: string
          idioma: string
          motivo_filtro: string | null
          motivo_rechazo: string | null
          obra_id: string | null
          origen: string
          publicado_at: string | null
          sinopsis: string | null
          slug: string
          titulo: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cartel_url?: string | null
          compania_nombre: string
          created_at?: string
          duracion_min?: number | null
          edad_minima?: number | null
          estado?: string
          genero_id?: string
          id?: string
          idioma?: string
          motivo_filtro?: string | null
          motivo_rechazo?: string | null
          obra_id?: string | null
          origen?: string
          publicado_at?: string | null
          sinopsis?: string | null
          slug?: string
          titulo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cartel_url?: string | null
          compania_nombre?: string
          created_at?: string
          duracion_min?: number | null
          edad_minima?: number | null
          estado?: string
          genero_id?: string
          id?: string
          idioma?: string
          motivo_filtro?: string | null
          motivo_rechazo?: string | null
          obra_id?: string | null
          origen?: string
          publicado_at?: string | null
          sinopsis?: string | null
          slug?: string
          titulo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "espectaculos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "espectaculos_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "works"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "espectaculos_genero_id_fkey"
            columns: ["genero_id"]
            isOneToOne: false
            referencedRelation: "cartelera_generos"
            referencedColumns: ["id"]
          },
        ]
      }
      espectaculo_personas: {
        Row: {
          espectaculo_id: string
          id: string
          nombre: string
          orden: number
          personaje: string | null
          profile_id: string | null
          rol: string
        }
        Insert: {
          espectaculo_id: string
          id?: string
          nombre: string
          orden?: number
          personaje?: string | null
          profile_id?: string | null
          rol: string
        }
        Update: {
          espectaculo_id?: string
          id?: string
          nombre?: string
          orden?: number
          personaje?: string | null
          profile_id?: string | null
          rol?: string
        }
        Relationships: [
          {
            foreignKeyName: "espectaculo_personas_espectaculo_id_fkey"
            columns: ["espectaculo_id"]
            isOneToOne: false
            referencedRelation: "espectaculos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "espectaculo_personas_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      funciones: {
        Row: {
          ciudad: string | null
          created_at: string
          espacio_id: string | null
          espectaculo_id: string
          estado: string
          id: string
          inicio: string
          lugar_nombre: string | null
          nota: string | null
          pais_code: string | null
          zona_horaria: string
        }
        Insert: {
          ciudad?: string | null
          created_at?: string
          espacio_id?: string | null
          espectaculo_id: string
          estado?: string
          id?: string
          inicio: string
          lugar_nombre?: string | null
          nota?: string | null
          pais_code?: string | null
          zona_horaria?: string
        }
        Update: {
          ciudad?: string | null
          created_at?: string
          espacio_id?: string | null
          espectaculo_id?: string
          estado?: string
          id?: string
          inicio?: string
          lugar_nombre?: string | null
          nota?: string | null
          pais_code?: string | null
          zona_horaria?: string
        }
        Relationships: [
          {
            foreignKeyName: "funciones_espectaculo_id_fkey"
            columns: ["espectaculo_id"]
            isOneToOne: false
            referencedRelation: "espectaculos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funciones_espacio_id_fkey"
            columns: ["espacio_id"]
            isOneToOne: false
            referencedRelation: "espacios_escenicos"
            referencedColumns: ["id"]
          },
        ]
      }
      opciones_compra: {
        Row: {
          espectaculo_id: string
          etiqueta: string | null
          funcion_id: string | null
          id: string
          moneda: string | null
          orden: number
          precio_desde: number | null
          proveedor: string
          tipo: string
          url: string | null
        }
        Insert: {
          espectaculo_id: string
          etiqueta?: string | null
          funcion_id?: string | null
          id?: string
          moneda?: string | null
          orden?: number
          precio_desde?: number | null
          proveedor?: string
          tipo?: string
          url?: string | null
        }
        Update: {
          espectaculo_id?: string
          etiqueta?: string | null
          funcion_id?: string | null
          id?: string
          moneda?: string | null
          orden?: number
          precio_desde?: number | null
          proveedor?: string
          tipo?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opciones_compra_espectaculo_id_fkey"
            columns: ["espectaculo_id"]
            isOneToOne: false
            referencedRelation: "espectaculos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opciones_compra_funcion_id_fkey"
            columns: ["funcion_id"]
            isOneToOne: false
            referencedRelation: "funciones"
            referencedColumns: ["id"]
          },
        ]
      }
      cartelera_destacados: {
        Row: {
          ambito: string
          created_at: string
          desde: string
          espectaculo_id: string
          hasta: string
          id: string
          origen: string
        }
        Insert: {
          ambito?: string
          created_at?: string
          desde: string
          espectaculo_id: string
          hasta: string
          id?: string
          origen?: string
        }
        Update: {
          ambito?: string
          created_at?: string
          desde?: string
          espectaculo_id?: string
          hasta?: string
          id?: string
          origen?: string
        }
        Relationships: [
          {
            foreignKeyName: "cartelera_destacados_espectaculo_id_fkey"
            columns: ["espectaculo_id"]
            isOneToOne: false
            referencedRelation: "espectaculos"
            referencedColumns: ["id"]
          },
        ]
      }
      cartelera_referencias_externas: {
        Row: {
          espectaculo_id: string | null
          funcion_id: string | null
          id: string
          id_externo: string
          proveedor: string
          sincronizado_at: string
        }
        Insert: {
          espectaculo_id?: string | null
          funcion_id?: string | null
          id?: string
          id_externo: string
          proveedor: string
          sincronizado_at?: string
        }
        Update: {
          espectaculo_id?: string | null
          funcion_id?: string | null
          id?: string
          id_externo?: string
          proveedor?: string
          sincronizado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cartelera_referencias_externas_espectaculo_id_fkey"
            columns: ["espectaculo_id"]
            isOneToOne: false
            referencedRelation: "espectaculos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartelera_referencias_externas_funcion_id_fkey"
            columns: ["funcion_id"]
            isOneToOne: false
            referencedRelation: "funciones"
            referencedColumns: ["id"]
          },
        ]
      }
      cartelera_eventos: {
        Row: {
          creado_at: string
          espectaculo_id: string
          funcion_id: string | null
          id: number
          opcion_id: string | null
          proveedor: string | null
          tipo: string
        }
        Insert: {
          creado_at?: string
          espectaculo_id: string
          funcion_id?: string | null
          id?: number
          opcion_id?: string | null
          proveedor?: string | null
          tipo: string
        }
        Update: {
          creado_at?: string
          espectaculo_id?: string
          funcion_id?: string | null
          id?: number
          opcion_id?: string | null
          proveedor?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "cartelera_eventos_espectaculo_id_fkey"
            columns: ["espectaculo_id"]
            isOneToOne: false
            referencedRelation: "espectaculos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartelera_eventos_funcion_id_fkey"
            columns: ["funcion_id"]
            isOneToOne: false
            referencedRelation: "funciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartelera_eventos_opcion_id_fkey"
            columns: ["opcion_id"]
            isOneToOne: false
            referencedRelation: "opciones_compra"
            referencedColumns: ["id"]
          },
        ]
      }
      convocatorias_descartes: {
        Row: {
          created_at: string
          detalle: string | null
          fuente: string
          id: number
          lote: string
          motivo: string
          quien: string
          titulo: string | null
          url: string | null
        }
        Insert: {
          created_at?: string
          detalle?: string | null
          fuente: string
          id?: never
          lote: string
          motivo: string
          quien: string
          titulo?: string | null
          url?: string | null
        }
        Update: {
          created_at?: string
          detalle?: string | null
          fuente?: string
          id?: never
          lote?: string
          motivo?: string
          quien?: string
          titulo?: string | null
          url?: string | null
        }
        Relationships: []
      }
      calls_publicaciones: {
        Row: {
          call_id: string
          profile_id: string
          publicada_at: string
        }
        Insert: {
          call_id: string
          profile_id: string
          publicada_at?: string
        }
        Update: {
          call_id?: string
          profile_id?: string
          publicada_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calls_publicaciones_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      casting_applications: {
        Row: {
          applicant_id: string
          applied_at: string | null
          casting_id: string
          cover_letter: string | null
          id: string
          notes: string | null
          portfolio_url: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          applicant_id: string
          applied_at?: string | null
          casting_id: string
          cover_letter?: string | null
          id?: string
          notes?: string | null
          portfolio_url?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          applicant_id?: string
          applied_at?: string | null
          casting_id?: string
          cover_letter?: string | null
          id?: string
          notes?: string | null
          portfolio_url?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "casting_applications_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "casting_applications_casting_id_fkey"
            columns: ["casting_id"]
            isOneToOne: false
            referencedRelation: "castings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "casting_applications_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      casting_categorias: {
        Row: {
          activo: boolean
          etiqueta: string
          id: string
          orden: number
        }
        Insert: {
          activo?: boolean
          etiqueta: string
          id: string
          orden?: number
        }
        Update: {
          activo?: boolean
          etiqueta?: string
          id?: string
          orden?: number
        }
        Relationships: []
      }
      casting_reportes: {
        Row: {
          casting_id: string
          created_at: string
          estado: string
          id: string
          motivo: string
          reporter_id: string
          revisado_en: string | null
          revisado_por: string | null
        }
        Insert: {
          casting_id: string
          created_at?: string
          estado?: string
          id?: string
          motivo: string
          reporter_id: string
          revisado_en?: string | null
          revisado_por?: string | null
        }
        Update: {
          casting_id?: string
          created_at?: string
          estado?: string
          id?: string
          motivo?: string
          reporter_id?: string
          revisado_en?: string | null
          revisado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "casting_reportes_casting_id_fkey"
            columns: ["casting_id"]
            isOneToOne: false
            referencedRelation: "castings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "casting_reportes_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "casting_reportes_revisado_por_fkey"
            columns: ["revisado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      castings: {
        Row: {
          publicado_at: string | null
          categorias: string[]
          ciudad: string | null
          created_at: string
          descripcion: string
          descripcion_proceso: string | null
          destacado: boolean | null
          edad_max: number | null
          edad_min: number | null
          email_recepcion: string | null
          entidad_organizadora: string
          estado: string
          experiencia_requerida: string | null
          fecha_apertura: string
          fecha_cierre: string
          fechas_previstas: string | null
          forma_candidatura: string | null
          formacion_requerida: string | null
          genero_escenico: string | null
          habilidades_especiales: string | null
          id: string
          idiomas_requeridos: string[] | null
          importe: string | null
          lugar_trabajo: string | null
          modalidad: string | null
          motivo_filtro: string | null
          motivo_rechazo: string | null
          nombre_proyecto: string
          pais: string | null
          perfil_descripcion: string
          perfil_nombre: string
          publicado: boolean | null
          scenaia_activo: boolean | null
          sinopsis: string | null
          telefono_contacto: string | null
          tipo_entidad: string | null
          tipo_otro: string | null
          tipo_remuneracion: string
          titulo: string
          updated_at: string
          url_externa: string | null
          user_id: string
        }
        Insert: {
          publicado_at?: string | null
          categorias?: string[]
          ciudad?: string | null
          created_at?: string
          descripcion: string
          descripcion_proceso?: string | null
          destacado?: boolean | null
          edad_max?: number | null
          edad_min?: number | null
          email_recepcion?: string | null
          entidad_organizadora: string
          estado?: string
          experiencia_requerida?: string | null
          fecha_apertura: string
          fecha_cierre: string
          fechas_previstas?: string | null
          forma_candidatura?: string | null
          formacion_requerida?: string | null
          genero_escenico?: string | null
          habilidades_especiales?: string | null
          id?: string
          idiomas_requeridos?: string[] | null
          importe?: string | null
          lugar_trabajo?: string | null
          modalidad?: string | null
          motivo_filtro?: string | null
          motivo_rechazo?: string | null
          nombre_proyecto: string
          pais?: string | null
          perfil_descripcion: string
          perfil_nombre: string
          publicado?: boolean | null
          scenaia_activo?: boolean | null
          sinopsis?: string | null
          telefono_contacto?: string | null
          tipo_entidad?: string | null
          tipo_otro?: string | null
          tipo_remuneracion: string
          titulo: string
          updated_at?: string
          url_externa?: string | null
          user_id: string
        }
        Update: {
          publicado_at?: string | null
          categorias?: string[]
          ciudad?: string | null
          created_at?: string
          descripcion?: string
          descripcion_proceso?: string | null
          destacado?: boolean | null
          edad_max?: number | null
          edad_min?: number | null
          email_recepcion?: string | null
          entidad_organizadora?: string
          estado?: string
          experiencia_requerida?: string | null
          fecha_apertura?: string
          fecha_cierre?: string
          fechas_previstas?: string | null
          forma_candidatura?: string | null
          formacion_requerida?: string | null
          genero_escenico?: string | null
          habilidades_especiales?: string | null
          id?: string
          idiomas_requeridos?: string[] | null
          importe?: string | null
          lugar_trabajo?: string | null
          modalidad?: string | null
          motivo_filtro?: string | null
          motivo_rechazo?: string | null
          nombre_proyecto?: string
          pais?: string | null
          perfil_descripcion?: string
          perfil_nombre?: string
          publicado?: boolean | null
          scenaia_activo?: boolean | null
          sinopsis?: string | null
          telefono_contacto?: string | null
          tipo_entidad?: string | null
          tipo_otro?: string | null
          tipo_remuneracion?: string
          titulo?: string
          updated_at?: string
          url_externa?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "castings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string | null
          id: string
          last_message_at: string | null
          participant_1: string
          participant_2: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          last_message_at?: string | null
          participant_1: string
          participant_2: string
        }
        Update: {
          created_at?: string | null
          id?: string
          last_message_at?: string | null
          participant_1?: string
          participant_2?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_participant_1_fkey"
            columns: ["participant_1"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_participant_2_fkey"
            columns: ["participant_2"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_reservations: {
        Row: {
          authorized_limit_snapshot: number | null
          created_at: string
          estimated_cost: number
          expires_at: string
          id: string
          profile_id: string
          request_id: string | null
          settled_at: string | null
          settled_cost: number | null
          status: string
        }
        Insert: {
          authorized_limit_snapshot?: number | null
          created_at?: string
          estimated_cost: number
          expires_at: string
          id?: string
          profile_id: string
          request_id?: string | null
          settled_at?: string | null
          settled_cost?: number | null
          status?: string
        }
        Update: {
          authorized_limit_snapshot?: number | null
          created_at?: string
          estimated_cost?: number
          expires_at?: string
          id?: string
          profile_id?: string
          request_id?: string | null
          settled_at?: string | null
          settled_cost?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_reservations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          description: string | null
          event_date: string | null
          event_end_date: string | null
          id: string
          is_featured: boolean | null
          is_free: boolean | null
          is_published: boolean | null
          location: string | null
          price_from: number | null
          profile_id: string
          ticket_url: string | null
          title: string
          updated_at: string | null
          venue: string | null
          view_count: number | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          event_date?: string | null
          event_end_date?: string | null
          id?: string
          is_featured?: boolean | null
          is_free?: boolean | null
          is_published?: boolean | null
          location?: string | null
          price_from?: number | null
          profile_id: string
          ticket_url?: string | null
          title: string
          updated_at?: string | null
          venue?: string | null
          view_count?: number | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          event_date?: string | null
          event_end_date?: string | null
          id?: string
          is_featured?: boolean | null
          is_free?: boolean | null
          is_published?: boolean | null
          location?: string | null
          price_from?: number | null
          profile_id?: string
          ticket_url?: string | null
          title?: string
          updated_at?: string | null
          venue?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "events_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      institutions: {
        Row: {
          ciudad: string | null
          country_code: string | null
          created_at: string
          id: string
          is_active: boolean
          is_public: boolean
          name: string
          region: string | null
          slug: string
          type: string
          website: string | null
        }
        Insert: {
          ciudad?: string | null
          country_code?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_public?: boolean
          name: string
          region?: string | null
          slug: string
          type: string
          website?: string | null
        }
        Update: {
          ciudad?: string | null
          country_code?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_public?: boolean
          name?: string
          region?: string | null
          slug?: string
          type?: string
          website?: string | null
        }
        Relationships: []
      }
      linkedin_publicaciones: {
        Row: {
          aprobada_at: string | null
          aprobada_por: string | null
          created_at: string
          enlace_url: string
          error: string | null
          estado: string
          fecha_prevista: string
          id: string
          imagen_url: string | null
          intentos: number
          lote: string
          make_ejecucion: string | null
          publicacion_url: string | null
          publicada_at: string | null
          tema: string
          texto: string
          texto_alternativo: string | null
          tipo: string
          titulo: string
          updated_at: string
        }
        Insert: {
          aprobada_at?: string | null
          aprobada_por?: string | null
          created_at?: string
          enlace_url: string
          error?: string | null
          estado?: string
          fecha_prevista: string
          id?: string
          imagen_url?: string | null
          intentos?: number
          lote: string
          make_ejecucion?: string | null
          publicacion_url?: string | null
          publicada_at?: string | null
          tema: string
          texto: string
          texto_alternativo?: string | null
          tipo: string
          titulo: string
          updated_at?: string
        }
        Update: {
          aprobada_at?: string | null
          aprobada_por?: string | null
          created_at?: string
          enlace_url?: string
          error?: string | null
          estado?: string
          fecha_prevista?: string
          id?: string
          imagen_url?: string | null
          intentos?: number
          lote?: string
          make_ejecucion?: string | null
          publicacion_url?: string | null
          publicada_at?: string | null
          tema?: string
          texto?: string
          texto_alternativo?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      mediateca_episodios: {
        Row: {
          id: string
          programa_id: string
          slug: string
          titulo: string
          descripcion: string | null
          fecha_publicacion: string
          duracion_segundos: number | null
          imagen_url: string | null
          youtube_video_id: string | null
          audio_guid: string | null
          audio_url: string | null
          enlace_audio: string | null
          estado: string
          motivo_retirada: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          programa_id: string
          slug?: string
          titulo: string
          descripcion?: string | null
          fecha_publicacion: string
          duracion_segundos?: number | null
          imagen_url?: string | null
          youtube_video_id?: string | null
          audio_guid?: string | null
          audio_url?: string | null
          enlace_audio?: string | null
          estado?: string
          motivo_retirada?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          programa_id?: string
          slug?: string
          titulo?: string
          descripcion?: string | null
          fecha_publicacion?: string
          duracion_segundos?: number | null
          imagen_url?: string | null
          youtube_video_id?: string | null
          audio_guid?: string | null
          audio_url?: string | null
          enlace_audio?: string | null
          estado?: string
          motivo_retirada?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mediateca_episodios_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "mediateca_programas"
            referencedColumns: ["id"]
          },
        ]
      }
      mediateca_programas: {
        Row: {
          id: string
          slug: string
          nombre: string
          descripcion: string | null
          pais_code: string | null
          imagen_url: string | null
          url_web: string | null
          colaborador_id: string | null
          youtube_channel_id: string | null
          filtro_titulo: string | null
          rss_url: string | null
          spotify_url: string | null
          activo: boolean
          orden: number
          ultima_importacion_at: string | null
          ultimo_error: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          slug?: string
          nombre: string
          descripcion?: string | null
          pais_code?: string | null
          imagen_url?: string | null
          url_web?: string | null
          colaborador_id?: string | null
          youtube_channel_id?: string | null
          filtro_titulo?: string | null
          rss_url?: string | null
          spotify_url?: string | null
          activo?: boolean
          orden?: number
          ultima_importacion_at?: string | null
          ultimo_error?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          slug?: string
          nombre?: string
          descripcion?: string | null
          pais_code?: string | null
          imagen_url?: string | null
          url_web?: string | null
          colaborador_id?: string | null
          youtube_channel_id?: string | null
          filtro_titulo?: string | null
          rss_url?: string | null
          spotify_url?: string | null
          activo?: boolean
          orden?: number
          ultima_importacion_at?: string | null
          ultimo_error?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mediateca_programas_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          id: string
          is_read: boolean | null
          sender_id: string
          sent_at: string | null
        }
        Insert: {
          content: string
          conversation_id: string
          id?: string
          is_read?: boolean | null
          sender_id: string
          sent_at?: string | null
        }
        Update: {
          content?: string
          conversation_id?: string
          id?: string
          is_read?: boolean | null
          sender_id?: string
          sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderacion_reglas: {
        Row: {
          activo: boolean
          created_at: string
          id: string
          motivo: string | null
          patron: string
          tipo: string
        }
        Insert: {
          activo?: boolean
          created_at?: string
          id?: string
          motivo?: string | null
          patron: string
          tipo?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          id?: string
          motivo?: string | null
          patron?: string
          tipo?: string
        }
        Relationships: []
      }
      noticias: {
        Row: {
          categoria_id: string
          created_at: string
          estado: string
          fecha_original: string | null
          fuente_id: string
          id: string
          lote_importacion: string | null
          motivo_descarte: string | null
          motivo_retirada: string | null
          origen: string
          pais_code: string
          publicado_at: string | null
          resumen: string
          retirada_at: string | null
          revisado_at: string | null
          revisado_por: string | null
          titular: string
          updated_at: string
          url_original: string
        }
        Insert: {
          categoria_id: string
          created_at?: string
          estado?: string
          fecha_original?: string | null
          fuente_id: string
          id?: string
          lote_importacion?: string | null
          motivo_descarte?: string | null
          motivo_retirada?: string | null
          origen: string
          pais_code: string
          publicado_at?: string | null
          resumen: string
          retirada_at?: string | null
          revisado_at?: string | null
          revisado_por?: string | null
          titular: string
          updated_at?: string
          url_original: string
        }
        Update: {
          categoria_id?: string
          created_at?: string
          estado?: string
          fecha_original?: string | null
          fuente_id?: string
          id?: string
          lote_importacion?: string | null
          motivo_descarte?: string | null
          motivo_retirada?: string | null
          origen?: string
          pais_code?: string
          publicado_at?: string | null
          resumen?: string
          retirada_at?: string | null
          revisado_at?: string | null
          revisado_por?: string | null
          titular?: string
          updated_at?: string
          url_original?: string
        }
        Relationships: [
          {
            foreignKeyName: "noticias_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "noticias_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "noticias_fuente_id_fkey"
            columns: ["fuente_id"]
            isOneToOne: false
            referencedRelation: "noticias_fuentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "noticias_fuente_id_fkey"
            columns: ["fuente_id"]
            isOneToOne: false
            referencedRelation: "noticias_fuentes_publicas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "noticias_revisado_por_fkey"
            columns: ["revisado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      noticias_categorias: {
        Row: {
          activo: boolean
          etiqueta: string
          id: string
          orden: number
        }
        Insert: {
          activo?: boolean
          etiqueta: string
          id: string
          orden?: number
        }
        Update: {
          activo?: boolean
          etiqueta?: string
          id?: string
          orden?: number
        }
        Relationships: []
      }
      noticias_fuentes: {
        Row: {
          activa: boolean
          created_at: string
          dominio: string
          estado_permiso: string
          id: string
          nombre: string
          notas: string | null
          pais_code: string
          tipo_fuente: string
          url_licencia: string | null
          url_rss: string | null
          url_web: string | null
        }
        Insert: {
          activa?: boolean
          created_at?: string
          dominio: string
          estado_permiso?: string
          id?: string
          nombre: string
          notas?: string | null
          pais_code: string
          tipo_fuente: string
          url_licencia?: string | null
          url_rss?: string | null
          url_web?: string | null
        }
        Update: {
          activa?: boolean
          created_at?: string
          dominio?: string
          estado_permiso?: string
          id?: string
          nombre?: string
          notas?: string | null
          pais_code?: string
          tipo_fuente?: string
          url_licencia?: string | null
          url_rss?: string | null
          url_web?: string | null
        }
        Relationships: []
      }
      noticias_registro: {
        Row: {
          actor_id: string | null
          detalle: Json
          evento: string
          id: string
          lote: string | null
          noticia_id: string | null
          ocurrido_at: string
          url: string | null
        }
        Insert: {
          actor_id?: string | null
          detalle?: Json
          evento: string
          id?: string
          lote?: string | null
          noticia_id?: string | null
          ocurrido_at?: string
          url?: string | null
        }
        Update: {
          actor_id?: string | null
          detalle?: Json
          evento?: string
          id?: string
          lote?: string | null
          noticia_id?: string | null
          ocurrido_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "noticias_registro_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "noticias_registro_noticia_id_fkey"
            columns: ["noticia_id"]
            isOneToOne: false
            referencedRelation: "noticias"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string | null
          id: string
          is_read: boolean | null
          profile_id: string
          related_url: string | null
          title: string
          type: string
        }
        Insert: {
          body?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          profile_id: string
          related_url?: string | null
          title: string
          type: string
        }
        Update: {
          body?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          profile_id?: string
          related_url?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nucleo_activity_log: {
        Row: {
          id: string
          occurred_at: string
          processed_at: string | null
          profile_id: string | null
          response_type: string
        }
        Insert: {
          id?: string
          occurred_at?: string
          processed_at?: string | null
          profile_id?: string | null
          response_type: string
        }
        Update: {
          id?: string
          occurred_at?: string
          processed_at?: string | null
          profile_id?: string | null
          response_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "nucleo_activity_log_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_actor: {
        Row: {
          acentos: string[] | null
          altura: number | null
          biografia: string | null
          created_at: string
          disp_castings: boolean | null
          disp_cine: boolean | null
          disp_giras: boolean | null
          disp_internacional: boolean | null
          disp_publicidad: boolean | null
          disp_teatro: boolean | null
          disp_television: boolean | null
          email_profesional: string | null
          experiencia: string | null
          facebook: string | null
          fecha_nacimiento: string | null
          formacion: string | null
          foto_principal: string | null
          genero: string | null
          habilidad_canto: boolean | null
          habilidad_circo: boolean | null
          habilidad_danza: boolean | null
          habilidad_doblaje: boolean | null
          habilidad_esgrima: boolean | null
          habilidad_improvisacion: boolean | null
          habilidad_magia: boolean | null
          habilidad_musical: boolean | null
          habilidad_presentacion: boolean | null
          id: string
          idiomas: string[] | null
          instagram: string | null
          linkedin: string | null
          mostrar_email: boolean | null
          mostrar_redes: boolean | null
          mostrar_telefono: boolean | null
          mostrar_whatsapp: boolean | null
          nacionalidad: string | null
          otras_habilidades: string | null
          premios: string | null
          telefono: string | null
          tiktok: string | null
          updated_at: string
          user_id: string
          web: string | null
          whatsapp: string | null
          youtube: string | null
        }
        Insert: {
          acentos?: string[] | null
          altura?: number | null
          biografia?: string | null
          created_at?: string
          disp_castings?: boolean | null
          disp_cine?: boolean | null
          disp_giras?: boolean | null
          disp_internacional?: boolean | null
          disp_publicidad?: boolean | null
          disp_teatro?: boolean | null
          disp_television?: boolean | null
          email_profesional?: string | null
          experiencia?: string | null
          facebook?: string | null
          fecha_nacimiento?: string | null
          formacion?: string | null
          foto_principal?: string | null
          genero?: string | null
          habilidad_canto?: boolean | null
          habilidad_circo?: boolean | null
          habilidad_danza?: boolean | null
          habilidad_doblaje?: boolean | null
          habilidad_esgrima?: boolean | null
          habilidad_improvisacion?: boolean | null
          habilidad_magia?: boolean | null
          habilidad_musical?: boolean | null
          habilidad_presentacion?: boolean | null
          id?: string
          idiomas?: string[] | null
          instagram?: string | null
          linkedin?: string | null
          mostrar_email?: boolean | null
          mostrar_redes?: boolean | null
          mostrar_telefono?: boolean | null
          mostrar_whatsapp?: boolean | null
          nacionalidad?: string | null
          otras_habilidades?: string | null
          premios?: string | null
          telefono?: string | null
          tiktok?: string | null
          updated_at?: string
          user_id: string
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Update: {
          acentos?: string[] | null
          altura?: number | null
          biografia?: string | null
          created_at?: string
          disp_castings?: boolean | null
          disp_cine?: boolean | null
          disp_giras?: boolean | null
          disp_internacional?: boolean | null
          disp_publicidad?: boolean | null
          disp_teatro?: boolean | null
          disp_television?: boolean | null
          email_profesional?: string | null
          experiencia?: string | null
          facebook?: string | null
          fecha_nacimiento?: string | null
          formacion?: string | null
          foto_principal?: string | null
          genero?: string | null
          habilidad_canto?: boolean | null
          habilidad_circo?: boolean | null
          habilidad_danza?: boolean | null
          habilidad_doblaje?: boolean | null
          habilidad_esgrima?: boolean | null
          habilidad_improvisacion?: boolean | null
          habilidad_magia?: boolean | null
          habilidad_musical?: boolean | null
          habilidad_presentacion?: boolean | null
          id?: string
          idiomas?: string[] | null
          instagram?: string | null
          linkedin?: string | null
          mostrar_email?: boolean | null
          mostrar_redes?: boolean | null
          mostrar_telefono?: boolean | null
          mostrar_whatsapp?: boolean | null
          nacionalidad?: string | null
          otras_habilidades?: string | null
          premios?: string | null
          telefono?: string | null
          tiktok?: string | null
          updated_at?: string
          user_id?: string
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfil_actor_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_compania: {
        Row: {
          anio_fundacion: number | null
          created_at: string
          descripcion: string | null
          direccion: string | null
          email_corporativo: string | null
          facebook: string | null
          historia: string | null
          id: string
          instagram: string | null
          linkedin: string | null
          logo: string | null
          mision: string | null
          mostrar_contacto: boolean | null
          mostrar_responsable: boolean | null
          nif_cif: string | null
          nombre_comercial: string | null
          nombre_compania: string
          num_integrantes: number | null
          num_producciones: number | null
          responsable_cargo: string | null
          responsable_email: string | null
          responsable_nombre: string | null
          responsable_telefono: string | null
          serv_contratacion: boolean | null
          serv_coproducciones: boolean | null
          serv_formacion: boolean | null
          serv_giras: boolean | null
          serv_internacional: boolean | null
          telefono: string | null
          tiktok: string | null
          tipo_amateur: boolean | null
          tipo_clasico: boolean | null
          tipo_comunitario: boolean | null
          tipo_contemporaneo: boolean | null
          tipo_experimental: boolean | null
          tipo_infantil: boolean | null
          tipo_musical: boolean | null
          tipo_profesional: boolean | null
          updated_at: string
          user_id: string
          valores: string | null
          verificado_solicitado: boolean | null
          vision: string | null
          web: string | null
          whatsapp: string | null
          youtube: string | null
        }
        Insert: {
          anio_fundacion?: number | null
          created_at?: string
          descripcion?: string | null
          direccion?: string | null
          email_corporativo?: string | null
          facebook?: string | null
          historia?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logo?: string | null
          mision?: string | null
          mostrar_contacto?: boolean | null
          mostrar_responsable?: boolean | null
          nif_cif?: string | null
          nombre_comercial?: string | null
          nombre_compania: string
          num_integrantes?: number | null
          num_producciones?: number | null
          responsable_cargo?: string | null
          responsable_email?: string | null
          responsable_nombre?: string | null
          responsable_telefono?: string | null
          serv_contratacion?: boolean | null
          serv_coproducciones?: boolean | null
          serv_formacion?: boolean | null
          serv_giras?: boolean | null
          serv_internacional?: boolean | null
          telefono?: string | null
          tiktok?: string | null
          tipo_amateur?: boolean | null
          tipo_clasico?: boolean | null
          tipo_comunitario?: boolean | null
          tipo_contemporaneo?: boolean | null
          tipo_experimental?: boolean | null
          tipo_infantil?: boolean | null
          tipo_musical?: boolean | null
          tipo_profesional?: boolean | null
          updated_at?: string
          user_id: string
          valores?: string | null
          verificado_solicitado?: boolean | null
          vision?: string | null
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Update: {
          anio_fundacion?: number | null
          created_at?: string
          descripcion?: string | null
          direccion?: string | null
          email_corporativo?: string | null
          facebook?: string | null
          historia?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logo?: string | null
          mision?: string | null
          mostrar_contacto?: boolean | null
          mostrar_responsable?: boolean | null
          nif_cif?: string | null
          nombre_comercial?: string | null
          nombre_compania?: string
          num_integrantes?: number | null
          num_producciones?: number | null
          responsable_cargo?: string | null
          responsable_email?: string | null
          responsable_nombre?: string | null
          responsable_telefono?: string | null
          serv_contratacion?: boolean | null
          serv_coproducciones?: boolean | null
          serv_formacion?: boolean | null
          serv_giras?: boolean | null
          serv_internacional?: boolean | null
          telefono?: string | null
          tiktok?: string | null
          tipo_amateur?: boolean | null
          tipo_clasico?: boolean | null
          tipo_comunitario?: boolean | null
          tipo_contemporaneo?: boolean | null
          tipo_experimental?: boolean | null
          tipo_infantil?: boolean | null
          tipo_musical?: boolean | null
          tipo_profesional?: boolean | null
          updated_at?: string
          user_id?: string
          valores?: string | null
          verificado_solicitado?: boolean | null
          vision?: string | null
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfil_compania_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_director: {
        Row: {
          biografia: string | null
          created_at: string
          disp_coproducciones: boolean | null
          disp_festivales: boolean | null
          disp_formacion: boolean | null
          disp_giras: boolean | null
          disp_internacional: boolean | null
          disp_proyectos: boolean | null
          email_profesional: string | null
          esp_clasico: boolean | null
          esp_comunitario: boolean | null
          esp_contemporaneo: boolean | null
          esp_experimental: boolean | null
          esp_infantil: boolean | null
          esp_musical: boolean | null
          esp_opera: boolean | null
          esp_performance: boolean | null
          esp_zarzuela: boolean | null
          facebook: string | null
          fecha_nacimiento: string | null
          formacion: string | null
          foto_principal: string | null
          id: string
          instagram: string | null
          linkedin: string | null
          mostrar_email: boolean | null
          mostrar_redes: boolean | null
          mostrar_telefono: boolean | null
          nacionalidad: string | null
          otras_especialidades: string | null
          premios: string | null
          telefono: string | null
          tiktok: string | null
          trayectoria: string | null
          updated_at: string
          user_id: string
          web: string | null
          whatsapp: string | null
          youtube: string | null
        }
        Insert: {
          biografia?: string | null
          created_at?: string
          disp_coproducciones?: boolean | null
          disp_festivales?: boolean | null
          disp_formacion?: boolean | null
          disp_giras?: boolean | null
          disp_internacional?: boolean | null
          disp_proyectos?: boolean | null
          email_profesional?: string | null
          esp_clasico?: boolean | null
          esp_comunitario?: boolean | null
          esp_contemporaneo?: boolean | null
          esp_experimental?: boolean | null
          esp_infantil?: boolean | null
          esp_musical?: boolean | null
          esp_opera?: boolean | null
          esp_performance?: boolean | null
          esp_zarzuela?: boolean | null
          facebook?: string | null
          fecha_nacimiento?: string | null
          formacion?: string | null
          foto_principal?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          mostrar_email?: boolean | null
          mostrar_redes?: boolean | null
          mostrar_telefono?: boolean | null
          nacionalidad?: string | null
          otras_especialidades?: string | null
          premios?: string | null
          telefono?: string | null
          tiktok?: string | null
          trayectoria?: string | null
          updated_at?: string
          user_id: string
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Update: {
          biografia?: string | null
          created_at?: string
          disp_coproducciones?: boolean | null
          disp_festivales?: boolean | null
          disp_formacion?: boolean | null
          disp_giras?: boolean | null
          disp_internacional?: boolean | null
          disp_proyectos?: boolean | null
          email_profesional?: string | null
          esp_clasico?: boolean | null
          esp_comunitario?: boolean | null
          esp_contemporaneo?: boolean | null
          esp_experimental?: boolean | null
          esp_infantil?: boolean | null
          esp_musical?: boolean | null
          esp_opera?: boolean | null
          esp_performance?: boolean | null
          esp_zarzuela?: boolean | null
          facebook?: string | null
          fecha_nacimiento?: string | null
          formacion?: string | null
          foto_principal?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          mostrar_email?: boolean | null
          mostrar_redes?: boolean | null
          mostrar_telefono?: boolean | null
          nacionalidad?: string | null
          otras_especialidades?: string | null
          premios?: string | null
          telefono?: string | null
          tiktok?: string | null
          trayectoria?: string | null
          updated_at?: string
          user_id?: string
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfil_director_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_dramaturgo: {
        Row: {
          acepta_adaptacion_audiovisual: boolean | null
          acepta_licenciamiento: boolean | null
          acepta_publicacion_editorial: boolean | null
          acepta_solicitudes_representacion: boolean | null
          acepta_traduccion: boolean | null
          biografia: string | null
          created_at: string
          email_profesional: string | null
          esp_comedia: boolean | null
          esp_drama: boolean | null
          esp_experimental: boolean | null
          esp_historico: boolean | null
          esp_infantil: boolean | null
          esp_microteatro: boolean | null
          esp_monologo: boolean | null
          esp_musical: boolean | null
          esp_tragedia: boolean | null
          facebook: string | null
          fecha_nacimiento: string | null
          formacion: string | null
          foto_principal: string | null
          id: string
          instagram: string | null
          linkedin: string | null
          mostrar_email: boolean | null
          mostrar_redes: boolean | null
          mostrar_telefono: boolean | null
          nacionalidad: string | null
          otras_especialidades: string | null
          premios: string | null
          telefono: string | null
          tiktok: string | null
          total_obras_escritas: number | null
          total_obras_estrenadas: number | null
          total_obras_publicadas: number | null
          trayectoria: string | null
          updated_at: string
          user_id: string
          web: string | null
          whatsapp: string | null
          youtube: string | null
        }
        Insert: {
          acepta_adaptacion_audiovisual?: boolean | null
          acepta_licenciamiento?: boolean | null
          acepta_publicacion_editorial?: boolean | null
          acepta_solicitudes_representacion?: boolean | null
          acepta_traduccion?: boolean | null
          biografia?: string | null
          created_at?: string
          email_profesional?: string | null
          esp_comedia?: boolean | null
          esp_drama?: boolean | null
          esp_experimental?: boolean | null
          esp_historico?: boolean | null
          esp_infantil?: boolean | null
          esp_microteatro?: boolean | null
          esp_monologo?: boolean | null
          esp_musical?: boolean | null
          esp_tragedia?: boolean | null
          facebook?: string | null
          fecha_nacimiento?: string | null
          formacion?: string | null
          foto_principal?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          mostrar_email?: boolean | null
          mostrar_redes?: boolean | null
          mostrar_telefono?: boolean | null
          nacionalidad?: string | null
          otras_especialidades?: string | null
          premios?: string | null
          telefono?: string | null
          tiktok?: string | null
          total_obras_escritas?: number | null
          total_obras_estrenadas?: number | null
          total_obras_publicadas?: number | null
          trayectoria?: string | null
          updated_at?: string
          user_id: string
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Update: {
          acepta_adaptacion_audiovisual?: boolean | null
          acepta_licenciamiento?: boolean | null
          acepta_publicacion_editorial?: boolean | null
          acepta_solicitudes_representacion?: boolean | null
          acepta_traduccion?: boolean | null
          biografia?: string | null
          created_at?: string
          email_profesional?: string | null
          esp_comedia?: boolean | null
          esp_drama?: boolean | null
          esp_experimental?: boolean | null
          esp_historico?: boolean | null
          esp_infantil?: boolean | null
          esp_microteatro?: boolean | null
          esp_monologo?: boolean | null
          esp_musical?: boolean | null
          esp_tragedia?: boolean | null
          facebook?: string | null
          fecha_nacimiento?: string | null
          formacion?: string | null
          foto_principal?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          mostrar_email?: boolean | null
          mostrar_redes?: boolean | null
          mostrar_telefono?: boolean | null
          nacionalidad?: string | null
          otras_especialidades?: string | null
          premios?: string | null
          telefono?: string | null
          tiktok?: string | null
          total_obras_escritas?: number | null
          total_obras_estrenadas?: number | null
          total_obras_publicadas?: number | null
          trayectoria?: string | null
          updated_at?: string
          user_id?: string
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfil_dramaturgo_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_escuela: {
        Row: {
          anio_fundacion: number | null
          codigo_postal: string | null
          created_at: string
          descripcion: string | null
          descripcion_becas: string | null
          direccion: string | null
          email_oficial: string | null
          entidad_responsable: string | null
          facebook: string | null
          form_danza: boolean | null
          form_direccion: boolean | null
          form_dramaturgia: boolean | null
          form_gestion_cultural: boolean | null
          form_improvisacion: boolean | null
          form_interpretacion: boolean | null
          form_musical: boolean | null
          form_produccion: boolean | null
          form_voz: boolean | null
          historia: string | null
          id: string
          instagram: string | null
          linkedin: string | null
          logo: string | null
          mostrar_contacto: boolean | null
          naturaleza_juridica: string | null
          nombre_comercial: string | null
          nombre_escuela: string
          num_estudiantes: number | null
          ofrece_ayudas: boolean | null
          ofrece_becas: boolean | null
          ofrece_practicas: boolean | null
          ofrece_residencias: boolean | null
          perfil_estudiantes: string | null
          responsable_cargo: string
          responsable_email: string
          responsable_nombre: string
          responsable_telefono: string | null
          telefono: string | null
          tiktok: string | null
          updated_at: string
          user_id: string
          verificado_solicitado: boolean | null
          web: string | null
          whatsapp: string | null
          youtube: string | null
        }
        Insert: {
          anio_fundacion?: number | null
          codigo_postal?: string | null
          created_at?: string
          descripcion?: string | null
          descripcion_becas?: string | null
          direccion?: string | null
          email_oficial?: string | null
          entidad_responsable?: string | null
          facebook?: string | null
          form_danza?: boolean | null
          form_direccion?: boolean | null
          form_dramaturgia?: boolean | null
          form_gestion_cultural?: boolean | null
          form_improvisacion?: boolean | null
          form_interpretacion?: boolean | null
          form_musical?: boolean | null
          form_produccion?: boolean | null
          form_voz?: boolean | null
          historia?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logo?: string | null
          mostrar_contacto?: boolean | null
          naturaleza_juridica?: string | null
          nombre_comercial?: string | null
          nombre_escuela: string
          num_estudiantes?: number | null
          ofrece_ayudas?: boolean | null
          ofrece_becas?: boolean | null
          ofrece_practicas?: boolean | null
          ofrece_residencias?: boolean | null
          perfil_estudiantes?: string | null
          responsable_cargo: string
          responsable_email: string
          responsable_nombre: string
          responsable_telefono?: string | null
          telefono?: string | null
          tiktok?: string | null
          updated_at?: string
          user_id: string
          verificado_solicitado?: boolean | null
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Update: {
          anio_fundacion?: number | null
          codigo_postal?: string | null
          created_at?: string
          descripcion?: string | null
          descripcion_becas?: string | null
          direccion?: string | null
          email_oficial?: string | null
          entidad_responsable?: string | null
          facebook?: string | null
          form_danza?: boolean | null
          form_direccion?: boolean | null
          form_dramaturgia?: boolean | null
          form_gestion_cultural?: boolean | null
          form_improvisacion?: boolean | null
          form_interpretacion?: boolean | null
          form_musical?: boolean | null
          form_produccion?: boolean | null
          form_voz?: boolean | null
          historia?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logo?: string | null
          mostrar_contacto?: boolean | null
          naturaleza_juridica?: string | null
          nombre_comercial?: string | null
          nombre_escuela?: string
          num_estudiantes?: number | null
          ofrece_ayudas?: boolean | null
          ofrece_becas?: boolean | null
          ofrece_practicas?: boolean | null
          ofrece_residencias?: boolean | null
          perfil_estudiantes?: string | null
          responsable_cargo?: string
          responsable_email?: string
          responsable_nombre?: string
          responsable_telefono?: string | null
          telefono?: string | null
          tiktok?: string | null
          updated_at?: string
          user_id?: string
          verificado_solicitado?: boolean | null
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfil_escuela_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_festival: {
        Row: {
          acepta_postulaciones: boolean | null
          anio_fundacion: number | null
          codigo_postal: string | null
          concede_premios: boolean | null
          created_at: string
          descripcion: string | null
          direccion: string | null
          email_oficial: string | null
          entidad_organizadora: string
          facebook: string | null
          historia: string | null
          id: string
          instagram: string | null
          linkedin: string | null
          logo: string | null
          mostrar_contacto: boolean | null
          naturaleza_juridica: string | null
          nombre_comercial: string | null
          nombre_festival: string
          num_asistentes: number | null
          num_companias: number | null
          ofrece_residencias: boolean | null
          periodicidad: string | null
          publica_convocatorias: boolean | null
          responsable_cargo: string
          responsable_email: string
          responsable_nombre: string
          responsable_telefono: string | null
          telefono: string | null
          tiktok: string | null
          tipo_clasico: boolean | null
          tipo_contemporaneo: boolean | null
          tipo_experimental: boolean | null
          tipo_infantil: boolean | null
          tipo_multidisciplinar: boolean | null
          tipo_musical: boolean | null
          updated_at: string
          url_ticketing_externo: string | null
          usa_ticketing_obrasdeteatro: boolean | null
          user_id: string
          verificado_solicitado: boolean | null
          web: string | null
          whatsapp: string | null
          youtube: string | null
        }
        Insert: {
          acepta_postulaciones?: boolean | null
          anio_fundacion?: number | null
          codigo_postal?: string | null
          concede_premios?: boolean | null
          created_at?: string
          descripcion?: string | null
          direccion?: string | null
          email_oficial?: string | null
          entidad_organizadora: string
          facebook?: string | null
          historia?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logo?: string | null
          mostrar_contacto?: boolean | null
          naturaleza_juridica?: string | null
          nombre_comercial?: string | null
          nombre_festival: string
          num_asistentes?: number | null
          num_companias?: number | null
          ofrece_residencias?: boolean | null
          periodicidad?: string | null
          publica_convocatorias?: boolean | null
          responsable_cargo: string
          responsable_email: string
          responsable_nombre: string
          responsable_telefono?: string | null
          telefono?: string | null
          tiktok?: string | null
          tipo_clasico?: boolean | null
          tipo_contemporaneo?: boolean | null
          tipo_experimental?: boolean | null
          tipo_infantil?: boolean | null
          tipo_multidisciplinar?: boolean | null
          tipo_musical?: boolean | null
          updated_at?: string
          url_ticketing_externo?: string | null
          usa_ticketing_obrasdeteatro?: boolean | null
          user_id: string
          verificado_solicitado?: boolean | null
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Update: {
          acepta_postulaciones?: boolean | null
          anio_fundacion?: number | null
          codigo_postal?: string | null
          concede_premios?: boolean | null
          created_at?: string
          descripcion?: string | null
          direccion?: string | null
          email_oficial?: string | null
          entidad_organizadora?: string
          facebook?: string | null
          historia?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logo?: string | null
          mostrar_contacto?: boolean | null
          naturaleza_juridica?: string | null
          nombre_comercial?: string | null
          nombre_festival?: string
          num_asistentes?: number | null
          num_companias?: number | null
          ofrece_residencias?: boolean | null
          periodicidad?: string | null
          publica_convocatorias?: boolean | null
          responsable_cargo?: string
          responsable_email?: string
          responsable_nombre?: string
          responsable_telefono?: string | null
          telefono?: string | null
          tiktok?: string | null
          tipo_clasico?: boolean | null
          tipo_contemporaneo?: boolean | null
          tipo_experimental?: boolean | null
          tipo_infantil?: boolean | null
          tipo_multidisciplinar?: boolean | null
          tipo_musical?: boolean | null
          updated_at?: string
          url_ticketing_externo?: string | null
          usa_ticketing_obrasdeteatro?: boolean | null
          user_id?: string
          verificado_solicitado?: boolean | null
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfil_festival_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_productora: {
        Row: {
          anio_fundacion: number | null
          created_at: string
          descripcion: string | null
          direccion: string | null
          email_corporativo: string | null
          facebook: string | null
          historia: string | null
          id: string
          instagram: string | null
          linkedin: string | null
          logo: string | null
          mostrar_contacto: boolean | null
          nif_cif: string | null
          nombre_comercial: string | null
          nombre_productora: string
          num_producciones: number | null
          num_proyectos_activos: number | null
          responsable_cargo: string
          responsable_email: string
          responsable_nombre: string
          responsable_telefono: string | null
          telefono: string | null
          tiktok: string | null
          tipo_audiovisual: boolean | null
          tipo_coproducciones_int: boolean | null
          tipo_distribucion: boolean | null
          tipo_eventos: boolean | null
          tipo_festivales: boolean | null
          tipo_gestion_cultural: boolean | null
          tipo_independiente: boolean | null
          tipo_musical: boolean | null
          tipo_teatral: boolean | null
          updated_at: string
          user_id: string
          verificado_solicitado: boolean | null
          web: string | null
          whatsapp: string | null
          youtube: string | null
        }
        Insert: {
          anio_fundacion?: number | null
          created_at?: string
          descripcion?: string | null
          direccion?: string | null
          email_corporativo?: string | null
          facebook?: string | null
          historia?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logo?: string | null
          mostrar_contacto?: boolean | null
          nif_cif?: string | null
          nombre_comercial?: string | null
          nombre_productora: string
          num_producciones?: number | null
          num_proyectos_activos?: number | null
          responsable_cargo: string
          responsable_email: string
          responsable_nombre: string
          responsable_telefono?: string | null
          telefono?: string | null
          tiktok?: string | null
          tipo_audiovisual?: boolean | null
          tipo_coproducciones_int?: boolean | null
          tipo_distribucion?: boolean | null
          tipo_eventos?: boolean | null
          tipo_festivales?: boolean | null
          tipo_gestion_cultural?: boolean | null
          tipo_independiente?: boolean | null
          tipo_musical?: boolean | null
          tipo_teatral?: boolean | null
          updated_at?: string
          user_id: string
          verificado_solicitado?: boolean | null
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Update: {
          anio_fundacion?: number | null
          created_at?: string
          descripcion?: string | null
          direccion?: string | null
          email_corporativo?: string | null
          facebook?: string | null
          historia?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logo?: string | null
          mostrar_contacto?: boolean | null
          nif_cif?: string | null
          nombre_comercial?: string | null
          nombre_productora?: string
          num_producciones?: number | null
          num_proyectos_activos?: number | null
          responsable_cargo?: string
          responsable_email?: string
          responsable_nombre?: string
          responsable_telefono?: string | null
          telefono?: string | null
          tiktok?: string | null
          tipo_audiovisual?: boolean | null
          tipo_coproducciones_int?: boolean | null
          tipo_distribucion?: boolean | null
          tipo_eventos?: boolean | null
          tipo_festivales?: boolean | null
          tipo_gestion_cultural?: boolean | null
          tipo_independiente?: boolean | null
          tipo_musical?: boolean | null
          tipo_teatral?: boolean | null
          updated_at?: string
          user_id?: string
          verificado_solicitado?: boolean | null
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfil_productora_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_teatro: {
        Row: {
          accesibilidad_ascensor: boolean | null
          accesibilidad_bucle: boolean | null
          accesibilidad_pmr: boolean | null
          anio_fundacion: number | null
          capacidad_total: number | null
          codigo_postal: string | null
          created_at: string
          descripcion: string | null
          descripcion_tecnica: string | null
          direccion: string
          disponible_alquiler: boolean | null
          disponible_ensayos: boolean | null
          email_oficial: string | null
          facebook: string | null
          historia: string | null
          id: string
          instagram: string | null
          linkedin: string | null
          logo: string | null
          mostrar_contacto: boolean | null
          naturaleza_juridica: string | null
          nombre_comercial: string | null
          nombre_teatro: string
          num_salas: number | null
          responsable_cargo: string
          responsable_email: string
          responsable_nombre: string
          responsable_telefono: string | null
          telefono: string | null
          tiktok: string | null
          tipo_escenario: string | null
          updated_at: string
          url_ticketing_externo: string | null
          usa_ticketing_obrasdeteatro: boolean | null
          user_id: string
          verificado_solicitado: boolean | null
          web: string | null
          whatsapp: string | null
          youtube: string | null
        }
        Insert: {
          accesibilidad_ascensor?: boolean | null
          accesibilidad_bucle?: boolean | null
          accesibilidad_pmr?: boolean | null
          anio_fundacion?: number | null
          capacidad_total?: number | null
          codigo_postal?: string | null
          created_at?: string
          descripcion?: string | null
          descripcion_tecnica?: string | null
          direccion: string
          disponible_alquiler?: boolean | null
          disponible_ensayos?: boolean | null
          email_oficial?: string | null
          facebook?: string | null
          historia?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logo?: string | null
          mostrar_contacto?: boolean | null
          naturaleza_juridica?: string | null
          nombre_comercial?: string | null
          nombre_teatro: string
          num_salas?: number | null
          responsable_cargo: string
          responsable_email: string
          responsable_nombre: string
          responsable_telefono?: string | null
          telefono?: string | null
          tiktok?: string | null
          tipo_escenario?: string | null
          updated_at?: string
          url_ticketing_externo?: string | null
          usa_ticketing_obrasdeteatro?: boolean | null
          user_id: string
          verificado_solicitado?: boolean | null
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Update: {
          accesibilidad_ascensor?: boolean | null
          accesibilidad_bucle?: boolean | null
          accesibilidad_pmr?: boolean | null
          anio_fundacion?: number | null
          capacidad_total?: number | null
          codigo_postal?: string | null
          created_at?: string
          descripcion?: string | null
          descripcion_tecnica?: string | null
          direccion?: string
          disponible_alquiler?: boolean | null
          disponible_ensayos?: boolean | null
          email_oficial?: string | null
          facebook?: string | null
          historia?: string | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logo?: string | null
          mostrar_contacto?: boolean | null
          naturaleza_juridica?: string | null
          nombre_comercial?: string | null
          nombre_teatro?: string
          num_salas?: number | null
          responsable_cargo?: string
          responsable_email?: string
          responsable_nombre?: string
          responsable_telefono?: string | null
          telefono?: string | null
          tiktok?: string | null
          tipo_escenario?: string | null
          updated_at?: string
          url_ticketing_externo?: string | null
          usa_ticketing_obrasdeteatro?: boolean | null
          user_id?: string
          verificado_solicitado?: boolean | null
          web?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfil_teatro_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_contacto: {
        Row: {
          email: string | null
          email_publico: boolean
          profile_id: string
          telefono: string | null
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          email?: string | null
          email_publico?: boolean
          profile_id: string
          telefono?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          email?: string | null
          email_publico?: boolean
          profile_id?: string
          telefono?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      membresias_cortesia: {
        Row: {
          profile_id: string; tipo: string; plan: string; desde: string; hasta: string; genero: string | null; oficio: string | null
          invitacion_id: string | null; codigo_referido: string | null; referido_por: string | null; renunciada_at: string | null; procesada: boolean
          honor_at: string | null
        }
        Insert: {
          profile_id: string; tipo: string; plan: string; desde?: string; hasta: string; genero?: string | null; oficio?: string | null
          invitacion_id?: string | null; codigo_referido?: string | null; referido_por?: string | null; renunciada_at?: string | null; procesada?: boolean
          honor_at?: string | null
        }
        Update: {
          profile_id?: string; tipo?: string; plan?: string; desde?: string; hasta?: string; genero?: string | null; oficio?: string | null
          invitacion_id?: string | null; codigo_referido?: string | null; referido_por?: string | null; renunciada_at?: string | null; procesada?: boolean
          honor_at?: string | null
        }
        Relationships: []
      }
      embajadores_referidos: {
        Row: { profile_id: string; embajador_id: string; creado_at: string }
        Insert: { profile_id: string; embajador_id: string; creado_at?: string }
        Update: { profile_id?: string; embajador_id?: string; creado_at?: string }
        Relationships: []
      }
      embajadores_recompensas: {
        Row: { id: string; embajador_id: string; escalon: number; puntos: number; otorgada_at: string; correo_enviado_at: string | null }
        Insert: { id?: string; embajador_id: string; escalon: number; puntos: number; otorgada_at?: string; correo_enviado_at?: string | null }
        Update: { id?: string; embajador_id?: string; escalon?: number; puntos?: number; otorgada_at?: string; correo_enviado_at?: string | null }
        Relationships: []
      }
      conexiones: {
        Row: {
          created_at: string
          destinatario: string
          estado: string
          id: string
          mensaje: string | null
          resuelta_at: string | null
          solicitante: string
        }
        Insert: {
          created_at?: string
          destinatario: string
          estado?: string
          id?: string
          mensaje?: string | null
          resuelta_at?: string | null
          solicitante: string
        }
        Update: {
          created_at?: string
          destinatario?: string
          estado?: string
          id?: string
          mensaje?: string | null
          resuelta_at?: string | null
          solicitante?: string
        }
        Relationships: []
      }
      solicitudes_contacto: {
        Row: {
          created_at: string
          destinatario: string
          estado: string
          id: string
          mensaje: string | null
          resuelta_at: string | null
          solicitante: string
        }
        Insert: {
          created_at?: string
          destinatario: string
          estado?: string
          id?: string
          mensaje?: string | null
          resuelta_at?: string | null
          solicitante: string
        }
        Update: {
          created_at?: string
          destinatario?: string
          estado?: string
          id?: string
          mensaje?: string | null
          resuelta_at?: string | null
          solicitante?: string
        }
        Relationships: []
      }
      profesiones: {
        Row: {
          grupo: string
          id: string
          nombre: string
          orden: number
        }
        Insert: {
          grupo: string
          id: string
          nombre: string
          orden: number
        }
        Update: {
          grupo?: string
          id?: string
          nombre?: string
          orden?: number
        }
        Relationships: []
      }
      professional_experience: {
        Row: {
          created_at: string
          descripcion: string | null
          en_curso: boolean
          fecha_fin: string | null
          fecha_inicio: string | null
          id: string
          organizacion: string | null
          profile_id: string
          tipo: string
          titulo: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          descripcion?: string | null
          en_curso?: boolean
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id?: string
          organizacion?: string | null
          profile_id: string
          tipo: string
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          descripcion?: string | null
          en_curso?: boolean
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id?: string
          organizacion?: string | null
          profile_id?: string
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_experience_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_availability: {
        Row: {
          alcance: string
          created_at: string
          estado: string
          id: string
          nota: string | null
          profile_id: string
          updated_at: string
        }
        Insert: {
          alcance?: string
          created_at?: string
          estado?: string
          id?: string
          nota?: string | null
          profile_id: string
          updated_at?: string
        }
        Update: {
          alcance?: string
          created_at?: string
          estado?: string
          id?: string
          nota?: string | null
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_availability_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_awards: {
        Row: {
          anio: number | null
          created_at: string
          descripcion: string | null
          entidad: string | null
          id: string
          nombre: string
          profile_id: string
        }
        Insert: {
          anio?: number | null
          created_at?: string
          descripcion?: string | null
          entidad?: string | null
          id?: string
          nombre: string
          profile_id: string
        }
        Update: {
          anio?: number | null
          created_at?: string
          descripcion?: string | null
          entidad?: string | null
          id?: string
          nombre?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_awards_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_gallery: {
        Row: {
          created_at: string
          descripcion: string | null
          id: string
          posicion: number
          profile_id: string
          tipo: string
          titulo: string | null
          url: string
        }
        Insert: {
          created_at?: string
          descripcion?: string | null
          id?: string
          posicion?: number
          profile_id: string
          tipo: string
          titulo?: string | null
          url: string
        }
        Update: {
          created_at?: string
          descripcion?: string | null
          id?: string
          posicion?: number
          profile_id?: string
          tipo?: string
          titulo?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_gallery_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_roles: {
        Row: {
          created_at: string | null
          id: string
          profile_id: string
          role: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          profile_id: string
          role: string
        }
        Update: {
          created_at?: string | null
          id?: string
          profile_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_roles_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_specialties: {
        Row: {
          created_at: string
          id: string
          is_primary: boolean
          profile_id: string
          specialty: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_primary?: boolean
          profile_id: string
          specialty: string
        }
        Update: {
          created_at?: string
          id?: string
          is_primary?: boolean
          profile_id?: string
          specialty?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_specialties_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_training: {
        Row: {
          created_at: string
          descripcion: string | null
          en_curso: boolean
          fecha_fin: string | null
          fecha_inicio: string | null
          id: string
          institucion: string | null
          profile_id: string
          titulo: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          descripcion?: string | null
          en_curso?: boolean
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id?: string
          institucion?: string | null
          profile_id: string
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          descripcion?: string | null
          en_curso?: boolean
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id?: string
          institucion?: string | null
          profile_id?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_training_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_galeria_fotos: {
        Row: {
          created_at: string
          credito: string | null
          id: string
          orden: number
          pie: string | null
          profile_id: string
          ruta: string
        }
        Insert: {
          created_at?: string
          credito?: string | null
          id?: string
          orden?: number
          pie?: string | null
          profile_id: string
          ruta: string
        }
        Update: {
          created_at?: string
          credito?: string | null
          id?: string
          orden?: number
          pie?: string | null
          profile_id?: string
          ruta?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfil_galeria_fotos_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_galeria_videos: {
        Row: {
          created_at: string
          id: string
          orden: number
          plataforma: string
          profile_id: string
          titulo: string | null
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          orden?: number
          plataforma: string
          profile_id: string
          titulo?: string | null
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          orden?: number
          plataforma?: string
          profile_id?: string
          titulo?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfil_galeria_videos_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_portfolio: {
        Row: {
          anio: number | null
          compania: string | null
          created_at: string
          descripcion: string | null
          enlace: string | null
          id: string
          imagen_ruta: string | null
          orden: number
          profile_id: string
          rol: string | null
          titulo: string
          updated_at: string
        }
        Insert: {
          anio?: number | null
          compania?: string | null
          created_at?: string
          descripcion?: string | null
          enlace?: string | null
          id?: string
          imagen_ruta?: string | null
          orden?: number
          profile_id: string
          rol?: string | null
          titulo: string
          updated_at?: string
        }
        Update: {
          anio?: number | null
          compania?: string | null
          created_at?: string
          descripcion?: string | null
          enlace?: string | null
          id?: string
          imagen_ruta?: string | null
          orden?: number
          profile_id?: string
          rol?: string | null
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfil_portfolio_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          acepta_privacidad: boolean
          acepta_terminos: boolean
          activo: boolean
          apellidos: string | null
          avatar_url: string | null
          bio: string | null
          ciudad: string | null
          country_code: string | null
          cover_url: string | null
          created_at: string
          deleted_at: string | null
          email: string
          extincion_solicitada_at: string | null
          id: string
          identidad_extinguida_at: string | null
          idioma: string
          info_veraz: boolean
          is_premium: boolean
          marketing_comercial: boolean
          marketing_general: boolean
          mayor_de_edad: boolean
          mostrar_actividad: boolean
          mensajes_solo_contactos: boolean
          avisos_mensajes_email: boolean
          nombre: string
          nombre_artistico: string | null
          pais: string
          perfil_publico: boolean
          phone: string | null
          plan: Database["public"]["Enums"]["plan_suscripcion"]
          postal_code: string | null
          region: string | null
          scenaia_analisis: boolean
          scenaia_recomendaciones: boolean
          slug: string | null
          social_links: Json | null
          tipo_perfil: Database["public"]["Enums"]["tipo_perfil"]
          updated_at: string
          verificado: boolean
          verificado_profesional: boolean
          website_url: string | null
          welcome_email_sent_at: string | null
        }
        Insert: {
          acepta_privacidad?: boolean
          acepta_terminos?: boolean
          activo?: boolean
          apellidos?: string | null
          avatar_url?: string | null
          bio?: string | null
          ciudad?: string | null
          country_code?: string | null
          cover_url?: string | null
          created_at?: string
          deleted_at?: string | null
          email: string
          extincion_solicitada_at?: string | null
          id: string
          identidad_extinguida_at?: string | null
          idioma?: string
          info_veraz?: boolean
          is_premium?: boolean
          marketing_comercial?: boolean
          marketing_general?: boolean
          mayor_de_edad?: boolean
          mostrar_actividad?: boolean
          mensajes_solo_contactos?: boolean
          avisos_mensajes_email?: boolean
          nombre: string
          nombre_artistico?: string | null
          pais?: string
          perfil_publico?: boolean
          phone?: string | null
          plan?: Database["public"]["Enums"]["plan_suscripcion"]
          postal_code?: string | null
          region?: string | null
          scenaia_analisis?: boolean
          scenaia_recomendaciones?: boolean
          slug?: string | null
          social_links?: Json | null
          tipo_perfil?: Database["public"]["Enums"]["tipo_perfil"]
          updated_at?: string
          verificado?: boolean
          verificado_profesional?: boolean
          website_url?: string | null
          welcome_email_sent_at?: string | null
        }
        Update: {
          acepta_privacidad?: boolean
          acepta_terminos?: boolean
          activo?: boolean
          apellidos?: string | null
          avatar_url?: string | null
          bio?: string | null
          ciudad?: string | null
          country_code?: string | null
          cover_url?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string
          extincion_solicitada_at?: string | null
          id?: string
          identidad_extinguida_at?: string | null
          idioma?: string
          info_veraz?: boolean
          is_premium?: boolean
          marketing_comercial?: boolean
          marketing_general?: boolean
          mayor_de_edad?: boolean
          mostrar_actividad?: boolean
          mensajes_solo_contactos?: boolean
          avisos_mensajes_email?: boolean
          nombre?: string
          nombre_artistico?: string | null
          pais?: string
          perfil_publico?: boolean
          phone?: string | null
          plan?: Database["public"]["Enums"]["plan_suscripcion"]
          postal_code?: string | null
          region?: string | null
          scenaia_analisis?: boolean
          scenaia_recomendaciones?: boolean
          slug?: string | null
          social_links?: Json | null
          tipo_perfil?: Database["public"]["Enums"]["tipo_perfil"]
          updated_at?: string
          verificado?: boolean
          verificado_profesional?: boolean
          website_url?: string | null
          welcome_email_sent_at?: string | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          reason: string
          reported_profile_id: string | null
          reported_work_id: string | null
          reporter_id: string
          resolved_at: string | null
          status: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          reason: string
          reported_profile_id?: string | null
          reported_work_id?: string | null
          reporter_id: string
          resolved_at?: string | null
          status?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          reason?: string
          reported_profile_id?: string | null
          reported_work_id?: string | null
          reporter_id?: string
          resolved_at?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_reported_profile_id_fkey"
            columns: ["reported_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reported_work_id_fkey"
            columns: ["reported_work_id"]
            isOneToOne: false
            referencedRelation: "works"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan: string
          profile_id: string
          status: string
          stripe_customer_id: string | null
          stripe_price_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan: string
          profile_id: string
          status: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: string
          profile_id?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      telemetry_metrics: {
        Row: {
          id: string
          metric_name: string
          metric_unit: string | null
          metric_value: number
          profile_id: string | null
          recorded_at: string
          tags: Json | null
        }
        Insert: {
          id?: string
          metric_name: string
          metric_unit?: string | null
          metric_value: number
          profile_id?: string | null
          recorded_at?: string
          tags?: Json | null
        }
        Update: {
          id?: string
          metric_name?: string
          metric_unit?: string | null
          metric_value?: number
          profile_id?: string | null
          recorded_at?: string
          tags?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "telemetry_metrics_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_orders: {
        Row: {
          buyer_id: string
          id: string
          purchased_at: string | null
          quantity: number
          status: string | null
          stripe_payment_intent_id: string | null
          ticket_id: string
          total_amount: number
        }
        Insert: {
          buyer_id: string
          id?: string
          purchased_at?: string | null
          quantity?: number
          status?: string | null
          stripe_payment_intent_id?: string | null
          ticket_id: string
          total_amount: number
        }
        Update: {
          buyer_id?: string
          id?: string
          purchased_at?: string | null
          quantity?: number
          status?: string | null
          stripe_payment_intent_id?: string | null
          ticket_id?: string
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "ticket_orders_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_orders_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          available_quantity: number | null
          created_at: string | null
          event_id: string
          id: string
          price: number
          sale_end: string | null
          sale_start: string | null
          ticket_type: string
          total_quantity: number | null
        }
        Insert: {
          available_quantity?: number | null
          created_at?: string | null
          event_id: string
          id?: string
          price?: number
          sale_end?: string | null
          sale_start?: string | null
          ticket_type: string
          total_quantity?: number | null
        }
        Update: {
          available_quantity?: number | null
          created_at?: string | null
          event_id?: string
          id?: string
          price?: number
          sale_end?: string | null
          sale_start?: string | null
          ticket_type?: string
          total_quantity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tickets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      verificaciones_profesionales: {
        Row: {
          codigo: string
          codigo_detectado: boolean | null
          created_at: string
          enlace: string
          estado: string
          id: string
          motivo: string | null
          profile_id: string
          resuelta_at: string | null
          resuelta_por: string | null
          tipo_enlace: string
        }
        Insert: {
          codigo: string
          codigo_detectado?: boolean | null
          created_at?: string
          enlace: string
          estado?: string
          id?: string
          motivo?: string | null
          profile_id: string
          resuelta_at?: string | null
          resuelta_por?: string | null
          tipo_enlace: string
        }
        Update: {
          codigo?: string
          codigo_detectado?: boolean | null
          created_at?: string
          enlace?: string
          estado?: string
          id?: string
          motivo?: string | null
          profile_id?: string
          resuelta_at?: string | null
          resuelta_por?: string | null
          tipo_enlace?: string
        }
        Relationships: []
      }
      verification_requests: {
        Row: {
          document_url: string | null
          id: string
          notes: string | null
          profile_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          submitted_at: string | null
        }
        Insert: {
          document_url?: string | null
          id?: string
          notes?: string | null
          profile_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          submitted_at?: string | null
        }
        Update: {
          document_url?: string | null
          id?: string
          notes?: string | null
          profile_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "verification_requests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      work_files: {
        Row: {
          created_at: string | null
          file_name: string | null
          file_size: number | null
          file_type: string
          file_url: string
          id: string
          is_public: boolean | null
          work_id: string
        }
        Insert: {
          created_at?: string | null
          file_name?: string | null
          file_size?: number | null
          file_type: string
          file_url: string
          id?: string
          is_public?: boolean | null
          work_id: string
        }
        Update: {
          created_at?: string | null
          file_name?: string | null
          file_size?: number | null
          file_type?: string
          file_url?: string
          id?: string
          is_public?: boolean | null
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_files_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "works"
            referencedColumns: ["id"]
          },
        ]
      }
      work_rights_requests: {
        Row: {
          id: string
          message: string | null
          requested_at: string | null
          requester_id: string
          responded_at: string | null
          response_message: string | null
          status: string | null
          work_id: string
        }
        Insert: {
          id?: string
          message?: string | null
          requested_at?: string | null
          requester_id: string
          responded_at?: string | null
          response_message?: string | null
          status?: string | null
          work_id: string
        }
        Update: {
          id?: string
          message?: string | null
          requested_at?: string | null
          requester_id?: string
          responded_at?: string | null
          response_message?: string | null
          status?: string | null
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_rights_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_rights_requests_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "works"
            referencedColumns: ["id"]
          },
        ]
      }
      works: {
        Row: {
          access_type: string | null
          author: string | null
          author_death_year: number | null
          busqueda_normalizada: string | null
          cast_size_max: number | null
          cast_size_min: number | null
          country_code: string | null
          cover_image_url: string | null
          created_at: string | null
          deleted_at: string | null
          duration_minutes: number | null
          epocas: string[]
          external_ref: string | null
          genre: string | null
          genre_normalizado: string | null
          id: string
          institution_id: string | null
          is_featured: boolean | null
          is_library_work: boolean
          is_published: boolean | null
          language: string | null
          license: string | null
          min_age: number | null
          profile_id: string | null
          rights_manager: string | null
          rights_status: string | null
          secondary_genres: string[] | null
          slug: string | null
          source_name: string | null
          source_url: string | null
          subtitle: string | null
          synopsis: string | null
          synopsis_full: string | null
          synopsis_short: string | null
          title: string
          updated_at: string | null
          view_count: number | null
          year: number | null
        }
        Insert: {
          access_type?: string | null
          author?: string | null
          author_death_year?: number | null
          busqueda_normalizada?: string | null
          cast_size_max?: number | null
          cast_size_min?: number | null
          country_code?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          deleted_at?: string | null
          duration_minutes?: number | null
          epocas?: string[]
          external_ref?: string | null
          genre?: string | null
          genre_normalizado?: string | null
          id?: string
          institution_id?: string | null
          is_featured?: boolean | null
          is_library_work?: boolean
          is_published?: boolean | null
          language?: string | null
          license?: string | null
          min_age?: number | null
          profile_id?: string | null
          rights_manager?: string | null
          rights_status?: string | null
          secondary_genres?: string[] | null
          slug?: string | null
          source_name?: string | null
          source_url?: string | null
          subtitle?: string | null
          synopsis?: string | null
          synopsis_full?: string | null
          synopsis_short?: string | null
          title: string
          updated_at?: string | null
          view_count?: number | null
          year?: number | null
        }
        Update: {
          access_type?: string | null
          author?: string | null
          author_death_year?: number | null
          busqueda_normalizada?: string | null
          cast_size_max?: number | null
          cast_size_min?: number | null
          country_code?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          deleted_at?: string | null
          duration_minutes?: number | null
          epocas?: string[]
          external_ref?: string | null
          genre?: string | null
          genre_normalizado?: string | null
          id?: string
          institution_id?: string | null
          is_featured?: boolean | null
          is_library_work?: boolean
          is_published?: boolean | null
          language?: string | null
          license?: string | null
          min_age?: number | null
          profile_id?: string | null
          rights_manager?: string | null
          rights_status?: string | null
          secondary_genres?: string[] | null
          slug?: string | null
          source_name?: string | null
          source_url?: string | null
          subtitle?: string | null
          synopsis?: string | null
          synopsis_full?: string | null
          synopsis_short?: string | null
          title?: string
          updated_at?: string | null
          view_count?: number | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "works_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "works_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      noticias_fuentes_publicas: {
        Row: {
          dominio: string | null
          id: string | null
          nombre: string | null
          pais_code: string | null
          url_web: string | null
        }
        Insert: {
          dominio?: string | null
          id?: string | null
          nombre?: string | null
          pais_code?: string | null
          url_web?: string | null
        }
        Update: {
          dominio?: string | null
          id?: string | null
          nombre?: string | null
          pais_code?: string | null
          url_web?: string | null
        }
        Relationships: []
      }
      noticias_publicas: {
        Row: {
          categoria_etiqueta: string | null
          categoria_id: string | null
          fecha_original: string | null
          fuente_dominio: string | null
          fuente_nombre: string | null
          fuente_url_web: string | null
          id: string | null
          pais_code: string | null
          publicado_at: string | null
          resumen: string | null
          titular: string | null
          url_original: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      contacto_de: {
        Args: { p_perfil: string }
        Returns: { email: string | null; telefono: string | null; whatsapp: string | null; estado: string; tiene_privado: boolean }[]
      }
      solicitar_contacto: { Args: { p_perfil: string; p_mensaje?: string | null }; Returns: string }
      responder_solicitud_contacto: { Args: { p_id: string; p_aceptar: boolean }; Returns: boolean }
      cancelar_solicitud_contacto: { Args: { p_perfil: string }; Returns: boolean }
      mis_solicitudes_contacto: {
        Args: never
        Returns: {
          id: string; direccion: string; estado: string; mensaje: string | null; created_at: string
          otro_id: string; otro_nombre: string; otro_slug: string | null; otro_avatar: string | null; otro_publico: boolean
          email: string | null; telefono: string | null; whatsapp: string | null
        }[]
      }
      estado_conexion: { Args: { p_perfil: string }; Returns: { estado: string; solicitud: string | null }[] }
      mi_cupo_castings: { Args: never; Returns: { publicados_mes: number; en_revision: number }[] }
      boletin_registrar_alta_ip: { Args: { p_ip_hash: string; p_maximo?: number }; Returns: boolean }
      registrar_actividad: { Args: never; Returns: undefined }
      puede_escribir: { Args: { p_perfil: string }; Returns: string }
      enviar_mensaje: { Args: { p_perfil: string; p_texto: string }; Returns: { conversacion: string | null; resultado: string }[] }
      mis_conversaciones: {
        Args: never
        Returns: {
          id: string; otro_id: string; otro_nombre: string; otro_slug: string | null; otro_avatar: string | null; otro_publico: boolean
          ultimo_texto: string | null; ultimo_mio: boolean | null; ultimo_at: string; sin_leer: number; bloqueado: boolean
        }[]
      }
      mensajes_de: {
        Args: { p_conversacion: string; p_limite?: number }
        Returns: { id: string; mio: boolean; texto: string; created_at: string; leido: boolean }[]
      }
      marcar_conversacion_leida: { Args: { p_conversacion: string }; Returns: number }
      mensajes_sin_leer: { Args: never; Returns: number }
      registrar_visita: { Args: { p_perfil: string; p_huella: string }; Returns: boolean }
      registrar_apariciones: { Args: { p_perfiles: string[] }; Returns: number }
      mis_estadisticas_perfil: {
        Args: never
        Returns: { visitas_30: number; visitas_prev: number; apariciones_30: number; apariciones_prev: number; desde: string | null }[]
      }
      mis_visitas_por_mes: { Args: never; Returns: { mes: string; visitas: number }[] }
      invitacion_publica: { Args: { p_token: string }; Returns: { nombre: string; genero: string; oficio: string; estado: string }[] }
      aceptar_invitacion_embajador: { Args: { p_token: string }; Returns: string }
      canjear_referido: { Args: { p_codigo: string }; Returns: string }
      renunciar_cortesia: { Args: never; Returns: boolean }
      mi_cortesia: {
        Args: never
        Returns: { tipo: string; plan: string; hasta: string; genero: string | null; codigo_referido: string | null; activa: boolean; referidos: number }[]
      }
      embajadores_activos: { Args: { p_perfiles: string[] }; Returns: { profile_id: string; genero: string | null }[] }
      embajadores_distintivos: { Args: { p_perfiles: string[] }; Returns: { profile_id: string; genero: string | null; honor: boolean }[] }
      mi_embajador: {
        Args: never
        Returns: {
          codigo_referido: string | null; genero: string | null; plan: string; hasta: string; honor: boolean; activa: boolean
          registrados: number; activos: number; puntos: number; escalon: number
        }[]
      }
      plan_tras_cortesia: { Args: { p_perfil: string }; Returns: string }
      elenco_invitacion_publica: { Args: { p_token: string }; Returns: { nombre: string; tipo: string; oficio: string; estado: string }[] }
      aceptar_invitacion_elenco: { Args: { p_token: string }; Returns: string }
      elenco_activar_bono: { Args: never; Returns: string }
      mi_elenco: {
        Args: never
        Returns: {
          tipo: string; aceptada_at: string; bono_estado: string; bono_limite: string
          bono_desde: string | null; bono_hasta: string | null; registrados: number; activos: number; puntos: number
          escalon: number; semanas_cartelera: number; plan_vigente: string | null; cortesia_hasta: string | null
        }[]
      }
      elenco_distintivos: { Args: { p_perfiles: string[] }; Returns: { profile_id: string }[] }
      elenco_fundador_por_codigo: { Args: { p_codigo: string }; Returns: { codigo: string; nombre: string; slug: string | null }[] }
      mi_codigo_elenco: { Args: never; Returns: string | null }
      elenco_codigo_disponible: { Args: { p_codigo: string }; Returns: { codigo: string; libre: boolean; motivo: string | null }[] }
      elenco_atribuir_codigo: { Args: { p_perfil: string; p_codigo: string }; Returns: string }
      elenco_publico: {
        Args: never
        Returns: { codigo: string; nombre: string; slug: string | null; avatar_url: string | null; tipo: string; escalon: number }[]
      }
      bloquear: { Args: { p_perfil: string }; Returns: boolean | null }
      desbloquear: { Args: { p_perfil: string }; Returns: boolean | null }
      reclamar_aviso_mensaje: { Args: { p_conversacion: string }; Returns: string | null }
      actividad_de: { Args: { p_perfil: string }; Returns: string | null }
      solicitar_conexion: { Args: { p_perfil: string; p_mensaje?: string | null }; Returns: string }
      responder_conexion: { Args: { p_id: string; p_aceptar: boolean }; Returns: boolean }
      cancelar_conexion: { Args: { p_perfil: string }; Returns: boolean }
      eliminar_conexion: { Args: { p_perfil: string }; Returns: boolean }
      mis_conexiones: {
        Args: never
        Returns: {
          id: string; direccion: string; estado: string; mensaje: string | null; created_at: string
          otro_id: string; otro_nombre: string; otro_slug: string | null; otro_avatar: string | null; otro_publico: boolean
        }[]
      }
      mis_seguimientos: {
        Args: never
        Returns: {
          direccion: string; created_at: string
          otro_id: string; otro_nombre: string; otro_slug: string | null; otro_avatar: string | null; otro_publico: boolean
        }[]
      }
      codigo_verificacion: { Args: { p_profile: string }; Returns: string }
      requisitos_verificacion: { Args: { p_profile: string }; Returns: Json }
      resolver_verificacion: { Args: { p_aprobar: boolean; p_id: string; p_motivo?: string }; Returns: undefined }
      solicitar_verificacion: { Args: { p_enlace: string; p_tipo: string }; Returns: string }
      registrar_clic_compra: { Args: { p_opcion: string }; Returns: string | null }
      cartelera_destacar: {
        Args: { p_espectaculo: string; p_desde: string }
        Returns: { id: string; espectaculo_id: string; desde: string; hasta: string; ambito: string; origen: string; created_at: string }
      }
      cartelera_quitar_destacado: { Args: { p_id: string }; Returns: undefined }
      espectaculo_visible: { Args: { p_espectaculo: string }; Returns: boolean }
      espectaculo_editable: { Args: { p_espectaculo: string }; Returns: boolean }
      actividad_por_pais: {
        Args: never
        Returns: {
          tipo: string
          pais: string
          total: number
        }[]
      }
      accounting_cuota_ia_del_plan: {
        Args: { p_plan: string }
        Returns: Record<string, unknown>
      }
      accounting_expire_stale_reservations: { Args: never; Returns: number }
      accounting_release_reservation: {
        Args: { p_reservation_id: string }
        Returns: {
          authorized_limit_snapshot: number | null
          created_at: string
          estimated_cost: number
          expires_at: string
          id: string
          profile_id: string
          request_id: string | null
          settled_at: string | null
          settled_cost: number | null
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "credit_reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      accounting_settle_reservation: {
        Args: { p_real_cost: number; p_reservation_id: string }
        Returns: {
          authorized_limit_snapshot: number | null
          created_at: string
          estimated_cost: number
          expires_at: string
          id: string
          profile_id: string
          request_id: string | null
          settled_at: string | null
          settled_cost: number | null
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "credit_reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      accounting_verify_and_reserve: {
        Args: {
          p_estimated_cost: number
          p_profile_id: string
          p_request_id?: string
          p_ttl_seconds: number
        }
        Returns: {
          authorized: boolean
          authorized_limit_snapshot: number
          available_capacity: number
          created_at: string
          current_consumption: number
          denial_reason: string
          estimated_cost: number
          expires_at: string
          period_start: string
          reservation_id: string
          reserved_consumption: number
          settled_consumption: number
          status: string
        }[]
      }
      bandeja_postulaciones: {
        Args: {
          p_casting?: string
          p_cursor_applied_at?: string
          p_cursor_id?: string
          p_limite?: number
          p_status?: string
        }
        Returns: {
          applicant_id: string
          applied_at: string | null
          casting_id: string
          cover_letter: string | null
          id: string
          notes: string | null
          portfolio_url: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          status: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "casting_applications"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      buscar_castings_publicos: {
        Args: {
          p_categorias?: string[]
          p_ciudad?: string
          p_limite?: number
          p_pais?: string
        }
        Returns: {
          categorias: string[]
          ciudad: string
          entidad_organizadora: string
          fecha_apertura: string
          fecha_cierre: string
          id: string
          nombre_proyecto: string
          pais: string
          tipo_remuneracion: string
          titulo: string
        }[]
      }
      caducar_noticias_candidatas: { Args: never; Returns: number }
      cerrar_castings_vencidos: { Args: never; Returns: undefined }
      cerrar_convocatorias_vencidas: { Args: never; Returns: undefined }
      cola_reportes: {
        Args: {
          p_cursor_created_at?: string
          p_cursor_id?: string
          p_limite?: number
        }
        Returns: {
          casting_estado: string
          casting_id: string
          casting_titulo: string
          created_at: string
          id: string
          motivo: string
          organizador: string
          reportante: string
        }[]
      }
      contacto_del_casting: {
        Args: { p_casting_id: string }
        Returns: {
          email_recepcion: string
          telefono_contacto: string
          url_externa: string
        }[]
      }
      convocatorias_publicadas_en_mes: {
        Args: { p_profile: string }
        Returns: number
      }
      cupo_mensual_convocatorias_agotado: {
        Args: { p_profile: string }
        Returns: boolean
      }
      es_mi_casting: { Args: { p_casting: string }; Returns: boolean }
      es_moderador: { Args: never; Returns: boolean }
      extinguish_personal_identity: {
        Args: { p_profile_id: string }
        Returns: undefined
      }
      f_unaccent: { Args: { "": string }; Returns: string }
      mis_convocatorias_publicadas_en_mes: { Args: never; Returns: number }
      mis_postulaciones: {
        Args: {
          p_cursor_applied_at?: string
          p_cursor_id?: string
          p_limite?: number
        }
        Returns: {
          applied_at: string
          casting_entidad: string
          casting_estado: string
          casting_fecha_apertura: string
          casting_fecha_cierre: string
          casting_id: string
          casting_titulo: string
          cover_letter: string
          id: string
          portfolio_url: string
          status: string
        }[]
      }
      noticias_normalizar_url: { Args: { p_url: string }; Returns: string }
      paises_con_castings: {
        Args: never
        Returns: {
          pais: string
        }[]
      }
      plan_de_pago: { Args: never; Returns: boolean }
      puede_publicar_formaciones: {
        Args: { p_profile?: string }
        Returns: boolean
      }
      plan_destacado_o_superior: {
        Args: { p_profile?: string }
        Returns: boolean
      }
      se_postulo_a_mis_castings: {
        Args: { p_perfil: string }
        Returns: boolean
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      plan_suscripcion: "gratuito" | "premium" | "destacado" | "empresas"
      tipo_perfil:
        | "actor"
        | "director"
        | "dramaturgo"
        | "compania"
        | "productora"
        | "teatro"
        | "festival"
        | "escuela"
        | "institucion"
        | "profesional"
        | "publico"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      plan_suscripcion: ["gratuito", "premium", "destacado", "empresas"],
      tipo_perfil: [
        "actor",
        "director",
        "dramaturgo",
        "compania",
        "productora",
        "teatro",
        "festival",
        "escuela",
        "institucion",
        "profesional",
        "publico",
      ],
    },
  },
} as const
