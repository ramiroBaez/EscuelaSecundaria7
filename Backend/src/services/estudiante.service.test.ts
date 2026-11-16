import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import { ALCANCE_TOTAL } from "./alcance.service";
import * as service from "./estudiante.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const estudianteFindMany = vi.mocked(prisma.estudiante.findMany);
const estudianteFindFirst = vi.mocked(prisma.estudiante.findFirst);
const estudianteFindUniqueOrThrow = vi.mocked(prisma.estudiante.findUniqueOrThrow);
const estudianteCreate = vi.mocked(prisma.estudiante.create);
const estudianteUpdate = vi.mocked(prisma.estudiante.update);
const estudianteDelete = vi.mocked(prisma.estudiante.delete);
const estudianteCount = vi.mocked(prisma.estudiante.count);
const domicilioFindMany = vi.mocked(prisma.domicilio.findMany);
const domicilioCreate = vi.mocked(prisma.domicilio.create);
const domicilioDelete = vi.mocked(prisma.domicilio.delete);
const contactoUpdateMany = vi.mocked(prisma.contactoEmergencia.updateMany);
const contactoCreateMany = vi.mocked(prisma.contactoEmergencia.createMany);

const alcanceRestringido = { cursosIds: [1], cursadasIds: [2], estudiantesDni: [45000001] };

const payloadAlta = {
  dni: 45000001,
  cuil: "27-45000001-3",
  nombre: "Lucía",
  apellido: "Gómez",
  fechaNacimiento: "2010-05-12",
  nacionalidad: "Argentina",
  edad: 16,
  folio: 1,
  libro: 1,
  estado: "Regular" as const,
  telefono: "1122334455",
  email: "lucia@ees7.edu.ar",
  activo: true,
  domicilio: { calle: "Mitre", numero: 123 },
  contactosEmergencia: [
    {
      dni: 25000001,
      cuil: "27-25000001-3",
      nombre: "María",
      apellido: "Gómez",
      telefono: "1122334455",
      email: "maria@ees7.edu.ar",
    },
  ],
};

beforeEach(() => {
  estudianteFindMany.mockReset().mockResolvedValue([]);
  estudianteFindFirst.mockReset().mockResolvedValue(null);
  estudianteFindUniqueOrThrow.mockReset();
  estudianteCreate.mockReset().mockResolvedValue({ id: 1 } as never);
  estudianteUpdate.mockReset().mockResolvedValue({ id: 1, dni: 45000001 } as never);
  estudianteDelete.mockReset().mockResolvedValue({ id: 1, domicilioId: 10 } as never);
  estudianteCount.mockReset().mockResolvedValue(0);
  domicilioFindMany.mockReset().mockResolvedValue([]);
  domicilioCreate.mockReset().mockResolvedValue({ id: 20 } as never);
  domicilioDelete.mockReset().mockResolvedValue({ id: 10 } as never);
  contactoUpdateMany.mockReset().mockResolvedValue({ count: 1 });
  contactoCreateMany.mockReset().mockResolvedValue({ count: 1 });
});

describe("estudiante.service", () => {
  it("getAll con alcance restringido aplica filtroEstudiante", async () => {
    await service.getAll(alcanceRestringido);

    expect(estudianteFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { dni: { in: [45000001] } } }),
    );
  });

  it("getById fuera de alcance o inexistente lanza NoEncontradoError (404)", async () => {
    estudianteFindFirst.mockResolvedValue(null);

    await expect(service.getById(99, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
  });

  it("create reutiliza un Domicilio existente con la misma calle y número", async () => {
    // "MITRE " y "Mitre" son la misma calle.
    domicilioFindMany.mockResolvedValue([{ id: 10, calle: "MITRE " }] as never);

    await service.create(payloadAlta);

    expect(domicilioFindMany).toHaveBeenCalledWith({
      where: { numero: 123 },
      select: { id: true, calle: true },
    });
    expect(domicilioCreate).not.toHaveBeenCalled();
    expect(estudianteCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          domicilioId: 10,
          contactosEmergencia: {
            create: [expect.objectContaining({ nombre: "María", activo: true })],
          },
        }),
      }),
    );
  });

  it("create crea un Domicilio nuevo cuando no existe coincidencia", async () => {
    domicilioFindMany.mockResolvedValue([]);
    domicilioCreate.mockResolvedValue({ id: 33 } as never);

    await service.create(payloadAlta);

    expect(domicilioCreate).toHaveBeenCalledWith({
      data: payloadAlta.domicilio,
      select: { id: true },
    });
    expect(estudianteCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ domicilioId: 33 }),
      }),
    );
  });

  it("update con contactosEmergencia da de baja los activos anteriores y crea los nuevos", async () => {
    estudianteFindFirst.mockResolvedValue({ id: 1 } as never);
    estudianteFindUniqueOrThrow
      .mockResolvedValueOnce({ domicilioId: 10 } as never)
      .mockResolvedValueOnce({ id: 1, dni: 45000001 } as never);

    await service.update(
      1,
      {
        contactosEmergencia: [
          {
            dni: 24000001,
            cuil: "20-24000001-3",
            nombre: "Carlos",
            apellido: "Gómez",
            telefono: "1199887766",
            email: "carlos@ees7.edu.ar",
          },
        ],
      },
      ALCANCE_TOTAL,
    );

    expect(contactoUpdateMany).toHaveBeenCalledWith({
      where: { estudianteDni: 45000001, activo: true },
      data: { activo: false },
    });
    expect(contactoCreateMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          nombre: "Carlos",
          estudianteDni: 45000001,
          activo: true,
        }),
      ],
    });
  });

  it("desactivar y remove cortan con 404 si el estudiante está fuera de alcance", async () => {
    estudianteFindFirst.mockResolvedValue(null);

    await expect(service.desactivar(5, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
    await expect(service.remove(5, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
    expect(estudianteUpdate).not.toHaveBeenCalled();
    expect(estudianteDelete).not.toHaveBeenCalled();
  });

  it("desactivar marca activo: false y remove borra el estudiante y su domicilio si quedó vacío", async () => {
    estudianteFindFirst.mockResolvedValue({ id: 5 } as never);
    await service.desactivar(5, alcanceRestringido);
    expect(estudianteUpdate).toHaveBeenCalledWith({ where: { id: 5 }, data: { activo: false } });
    // La baja pasa a Discontinuo las inscripciones vigentes (Regular o Libre), en la misma transacción.
    expect(vi.mocked(prisma.inscripcion.updateMany)).toHaveBeenCalledWith({
      where: { estudianteDni: expect.anything(), estado: { in: ["Regular", "Libre"] } },
      data: { estado: "Discontinuo" },
    });

    estudianteCount.mockResolvedValue(0);
    await service.remove(5, alcanceRestringido);
    expect(estudianteDelete).toHaveBeenCalledWith({ where: { id: 5 } });
    expect(domicilioDelete).toHaveBeenCalledWith({ where: { id: 10 } });
  });
});
