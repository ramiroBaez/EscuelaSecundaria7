import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { construirLibro } from "./construirLibro";
import type { Hoja, Libro } from "./tipos";

/** Genera el archivo y lo vuelve a leer, como haría Excel. */
async function releer(...hojas: Hoja[]) {
  const libro: Libro = {
    nombreArchivo: "x.xlsx",
    emitidoPor: "Ana Díaz",
    emitidoEn: new Date("2026-03-11T01:30:00Z"),
    hojas,
  };
  const leido = new ExcelJS.Workbook();
  await leido.xlsx.load(await construirLibro(libro).xlsx.writeBuffer());
  return leido;
}

const hoja: Hoja = {
  nombre: "Prueba",
  titulo: "Planilla de prueba",
  contexto: ["Ciclo lectivo 2026"],
  columnas: [
    { titulo: "Apellido", tipo: "texto", total: "contar" },
    { titulo: "DNI", tipo: "codigo", total: "distintos" },
    { titulo: "Ingreso", tipo: "fecha" },
    { titulo: "1° Trimestre", tipo: "numero", grupo: "Períodos" },
    { titulo: "2° Trimestre", tipo: "numero", grupo: "Períodos" },
    { titulo: "Faltas", tipo: "numero", total: "sumar" },
    { titulo: "Nota final", tipo: "numero", total: "promediar" },
  ],
  filas: [
    ["=CMD|'/c calc'!A1", "00123", "2026-03-10", 8, "TEP", 2, 7],
    ["Ramos", "00123", null, null, null, 3, 9],
  ],
  notas: ["Nota al pie"],
};

// Filas: 1 institución, 2 título, 3 contexto, 4 emisión, 5 vacía, 6 grupo, 7 encabezado.
const ENCABEZADO = 7;

describe("construirLibro", () => {
  it("arma el bloque superior, los encabezados agrupados y los estilos", async () => {
    const ws = (await releer(hoja)).getWorksheet("Prueba")!;

    expect(ws.getCell("A2").value).toBe("Planilla de prueba");
    expect(ws.getCell("A4").value).toBe("Generado el 10/03/2026 a las 22:30 por Ana Díaz");
    expect(ws.getCell("G2").master.address).toBe("A2");
    expect(ws.getCell("E6").master.address).toBe("D6");
    expect(ws.getCell("D6").value).toBe("Períodos");

    const encabezado = ws.getCell(ENCABEZADO, 1);
    expect(encabezado.value).toBe("Apellido");
    expect(encabezado.font.bold).toBe(true);
    expect(encabezado.fill).toMatchObject({ type: "pattern", fgColor: { argb: "FF1F4E78" } });
    expect(encabezado.border.bottom?.style).toBe("thin");
    // Zebra solo en las filas pares.
    expect(ws.getCell("A8").fill).toMatchObject({ pattern: "none" });
    expect(ws.getCell("A9").fill).toMatchObject({ pattern: "solid", fgColor: { argb: "FFF2F6FA" } });
  });

  it("guarda tipos nativos y neutraliza las fórmulas de los datos", async () => {
    const ws = (await releer(hoja)).getWorksheet("Prueba")!;

    expect(ws.getCell("A8").value).toBe("'=CMD|'/c calc'!A1");
    expect(ws.getCell("A8").type).toBe(ExcelJS.ValueType.String);
    expect(ws.getCell("B8").value).toBe("00123");
    expect(ws.getCell("B8").numFmt).toBe("@");
    expect(ws.getCell("C8").value).toEqual(new Date("2026-03-10T00:00:00Z"));
    expect(ws.getCell("C8").numFmt).toBe("dd/mm/yyyy");
    expect(ws.getCell("D8").value).toBe(8);
    expect(ws.getCell("E8").value).toBe("TEP");
    expect(ws.getCell("C9").value).toBeNull();
  });

  it("pone los totales con fórmulas reales y su resultado", async () => {
    const ws = (await releer(hoja)).getWorksheet("Prueba")!;
    const totales = ws.getRow(11);

    expect(totales.getCell(1).value).toMatchObject({ formula: "COUNTA(A8:A9)", result: 2 });
    expect(totales.getCell(2).value).toMatchObject({ formula: 'SUMPRODUCT((B8:B9<>"")/COUNTIF(B8:B9,B8:B9&""))', result: 1 });
    expect(totales.getCell(6).value).toMatchObject({ formula: "SUM(F8:F9)", result: 5 });
    expect(totales.getCell(7).value).toMatchObject({ formula: 'IF(COUNT(G8:G9)=0,"",AVERAGE(G8:G9))', result: 8 });
    expect(ws.getCell("A13").value).toBe("Nota al pie");
  });

  it("inmoviliza el encabezado, filtra solo los datos y prepara la impresión", async () => {
    const ws = (await releer(hoja)).getWorksheet("Prueba")!;

    expect(ws.views[0]).toMatchObject({ state: "frozen", ySplit: ENCABEZADO });
    expect(ws.autoFilter).toBe("A7:G9");
    expect(ws.pageSetup).toMatchObject({ orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 });
    expect(ws.pageSetup.printTitlesRow).toBe("6:7");
    expect(ws.getColumn(1).width).toBeGreaterThanOrEqual(10);
    expect(ws.getColumn(1).width).toBeLessThanOrEqual(75);
  });

  it("calcula los porcentajes con fórmula por fila y en el total", async () => {
    const ws = (
      await releer({
        nombre: "Aprobación",
        titulo: "Aprobación",
        contexto: [],
        columnas: [
          { titulo: "Materia", tipo: "texto" },
          { titulo: "Inscriptos", tipo: "numero", total: "sumar" },
          { titulo: "Aprobados", tipo: "numero", total: "sumar" },
          { titulo: "%", tipo: "porcentaje", cociente: [2, 1] },
        ],
        filas: [["Historia", 4, 3, 0.75]],
      })
    ).getWorksheet("Aprobación")!;

    expect(ws.getCell("D6").value).toMatchObject({ formula: "IF(B6=0,0,C6/B6)", result: 0.75 });
    expect(ws.getCell("D6").numFmt).toBe("0%");
    expect(ws.getCell("D8").value).toMatchObject({ formula: "IF(B8=0,0,C8/B8)", result: 0.75 });
    expect(ws.pageSetup.orientation).toBe("portrait");
  });

  it("sin datos lo dice y no inventa totales", async () => {
    const ws = (await releer({ ...hoja, filas: [], notas: [] })).getWorksheet("Prueba")!;

    expect(ws.getCell("A8").value).toBe("No hay registros con los filtros elegidos.");
    expect(ws.rowCount).toBe(8);
  });
});
