import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * La migración del «plazo por confirmar». El trigger vive en Postgres, así que
 * aquí se comprueban las reglas que escribe (no se ejecuta contra una base).
 */
const sql = readFileSync(join(process.cwd(), 'supabase/migrations/20261222100000_convocatorias_plazo_por_confirmar.sql'), 'utf8')

describe('migración convocatorias_plazo_por_confirmar', () => {
  it('sin fecha solo se admite en pendiente_revision o rechazado: nunca publicada', () => {
    expect(sql).toMatch(/new\.deadline is null then[\s\S]*?new\.estado is distinct from 'pendiente_revision' and new\.estado is distinct from 'rechazado'[\s\S]*?raise exception/)
    expect(sql).toMatch(/check \(origen <> 'redaccion' or deadline is not null or estado in \('pendiente_revision', 'rechazado'\)\)/)
  })

  it('los lotes BDNS- siguen exigiendo fecha al insertar', () => {
    expect(sql).toMatch(/tg_op = 'INSERT' and coalesce\(new\.lote, ''\) like 'BDNS-%'/)
  })

  it('la autopublicación BDNS y la fecha futura al publicar no cambian', () => {
    expect(sql).toContain("v_autopublicar := coalesce(new.lote, '') like 'BDNS-%' and new.pais_code = 'ES'")
    expect(sql).toContain('La fecha límite de una convocatoria de la Redacción debe ser futura.')
  })

  it('es aditiva: no borra ni modifica datos', () => {
    expect(sql).not.toMatch(/\b(delete from|drop table|truncate|update public\.calls)\b/i)
  })
})
