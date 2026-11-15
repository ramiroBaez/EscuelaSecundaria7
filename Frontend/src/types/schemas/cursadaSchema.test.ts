import { describe, expect, it } from 'vitest';
import { cursadaSchema } from './cursadaSchema';

describe('cursadaSchema', () => {
  const valido = { materiaId: '1', aulaId: '2', tipo: 'Curricular' as const };

  it('acepta tipos Curricular y Extracurricular', () => {
    expect(cursadaSchema.safeParse(valido).success).toBe(true);
    expect(cursadaSchema.safeParse({ ...valido, tipo: 'Extracurricular' }).success).toBe(true);
  });

  it('rechaza materiaId vacío, aulaId vacío o tipo inválido', () => {
    const sinMat = cursadaSchema.safeParse({ ...valido, materiaId: '' });
    expect(sinMat.success).toBe(false);
    if (!sinMat.success) expect(sinMat.error.issues[0].message).toBe('La materia es obligatoria');

    const sinAula = cursadaSchema.safeParse({ ...valido, aulaId: '' });
    expect(sinAula.success).toBe(false);
    if (!sinAula.success) expect(sinAula.error.issues[0].message).toBe('El aula es obligatoria');

    const malTipo = cursadaSchema.safeParse({ ...valido, tipo: 'Obligatoria' });
    expect(malTipo.success).toBe(false);
    if (!malTipo.success) expect(malTipo.error.issues[0].message).toBe('El tipo de cursada es obligatorio');
  });
});
