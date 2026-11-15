import { describe, expect, it } from 'vitest';
import { PERMISOS_POR_ROL } from '../../../Backend/src/constants/roles';
import { ACCESO } from './accesos';
import { CONDUCCION, GESTION, ROLES, SOLO_ADMIN } from './roles';

describe('coherencia de roles y accesos front <-> back', () => {
  it('los nombres de roles del Frontend coinciden exactamente con las claves de PERMISOS_POR_ROL del Backend', () => {
    const rolesFront = Object.values(ROLES).sort();
    const rolesBack = Object.keys(PERMISOS_POR_ROL).sort();
    expect(rolesFront).toEqual(rolesBack);
  });

  it('las agrupaciones CONDUCCION, GESTION y SOLO_ADMIN son consistentes', () => {
    expect(SOLO_ADMIN).toEqual([ROLES.ADMINISTRADOR]);
    expect(GESTION).toEqual([ROLES.ADMINISTRADOR, ...CONDUCCION]);
  });

  it('todas las secciones de ACCESO incluyen a Administrador y solo contienen roles válidos', () => {
    const validos = new Set<string>(Object.values(ROLES));
    for (const rolesSeccion of Object.values(ACCESO)) {
      expect(rolesSeccion).toContain(ROLES.ADMINISTRADOR);
      for (const rol of rolesSeccion) {
        expect(validos.has(rol)).toBe(true);
      }
    }
  });
});
