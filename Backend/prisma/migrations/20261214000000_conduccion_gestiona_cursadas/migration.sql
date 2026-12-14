-- El equipo de conducción pasa a crear y editar cursadas (p38 y p39). Es un cambio de
-- datos para las bases que ya existen; el seed ya lo toma de `constants/roles.ts`.
-- "_RolPermiso": "A" es el permiso y "B" el rol.
INSERT INTO "_RolPermiso" ("A", "B")
SELECT p."id", r."id"
FROM "Permiso" p
CROSS JOIN "Rol" r
WHERE p."codigo" IN ('p38', 'p39')
  AND r."nombre" IN ('Directivo', 'Vicedirectivo', 'Secretario', 'Prosecretario')
ON CONFLICT DO NOTHING;
