import ExcelJS from "exceljs";
import { fechaLocalISO, formatFecha } from "../../reportes/pdf/comun";
import { fechaExcel, neutralizarFormula } from "./celdas";
import type { Columna, Hoja, Libro, ValorCelda } from "./tipos";

/** Único lugar que conoce `exceljs` y el formato visual de las planillas. */

export const MIME_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const INSTITUCION = 'Esc. de Educ. Secundaria N°7 "Ernesto Che Guevara"';

const relleno = (argb: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const FONDO_ENCABEZADO = relleno("FF1F4E78");
const FONDO_GRUPO = relleno("FF2E75B6");
const FONDO_ZEBRA = relleno("FFF2F6FA");
const FONDO_TOTAL = relleno("FFDDEBF7");
const linea: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FFBFBFBF" } };
const BORDES: Partial<ExcelJS.Borders> = { top: linea, left: linea, bottom: linea, right: linea };
const FUENTE = { name: "Calibri", size: 11 };

const ALINEACION: Record<Columna["tipo"], "left" | "center" | "right"> = {
  texto: "left",
  codigo: "center",
  fecha: "center",
  numero: "right",
  porcentaje: "right",
};

const letra = (columna: number): string =>
  columna > 26 ? letra(Math.floor((columna - 1) / 26)) + letra(((columna - 1) % 26) + 1) : String.fromCharCode(64 + columna);

function valorNativo(columna: Columna, valor: ValorCelda): string | number | Date | null {
  if (valor === null || valor === "") return null;
  if (columna.tipo === "fecha") return fechaExcel(String(valor)) ?? neutralizarFormula(String(valor));
  if (columna.tipo === "codigo") return neutralizarFormula(String(valor));
  return typeof valor === "number" ? valor : neutralizarFormula(valor);
}

function formatoDe(tipo: Columna["tipo"]): string | undefined {
  if (tipo === "codigo") return "@";
  if (tipo === "fecha") return "dd/mm/yyyy";
  if (tipo === "porcentaje") return "0%";
  return undefined;
}

const numeros = (filas: ValorCelda[][], i: number) =>
  filas.map((fila) => fila[i]).filter((v): v is number => typeof v === "number");
const sumar = (valores: number[]) => valores.reduce((total, v) => total + v, 0);

/** Fórmula de la fila de totales, con su resultado para quien no recalcula al abrir. */
function formulaTotal(columna: Columna, i: number, filas: ValorCelda[][], rango: string) {
  if (columna.total === "sumar") {
    return { formula: `SUM(${rango})`, result: sumar(numeros(filas, i)), numFmt: "0" };
  }
  if (columna.total === "promediar") {
    const valores = numeros(filas, i);
    return {
      formula: `IF(COUNT(${rango})=0,"",AVERAGE(${rango}))`,
      result: valores.length ? sumar(valores) / valores.length : "",
      numFmt: columna.tipo === "porcentaje" ? "0%" : "0.00",
    };
  }
  const textos = filas.map((fila) => String(fila[i] ?? "")).filter(Boolean);
  if (columna.total === "distintos") {
    return {
      formula: `SUMPRODUCT((${rango}<>"")/COUNTIF(${rango},${rango}&""))`,
      result: new Set(textos).size,
      numFmt: '"Estudiantes: "0',
    };
  }
  return { formula: `COUNTA(${rango})`, result: textos.length, numFmt: '"Total: "0' };
}

function anchos(hoja: Hoja): number[] {
  const calculados = hoja.columnas.map((columna, i) => {
    const contenidos = hoja.filas.map((fila) => (columna.tipo === "fecha" ? 10 : String(fila[i] ?? "").length));
    // Del encabezado importa la palabra más larga: el resto baja de línea.
    const encabezado = Math.max(...columna.titulo.split(" ").map((palabra) => palabra.length), Math.ceil(columna.titulo.length / 2));
    return Math.min(45, Math.max(10, encabezado, ...contenidos) + 3);
  });
  // El título y los datos de la emisión necesitan un ancho mínimo en total.
  const falta = 70 - sumar(calculados);
  if (falta > 0 && calculados.length) calculados[0] += falta;
  return calculados;
}

function agregarHoja(libro: ExcelJS.Workbook, hoja: Hoja, emision: string) {
  const ws = libro.addWorksheet(hoja.nombre);
  const columnas = hoja.columnas.length;
  anchos(hoja).forEach((ancho, i) => {
    ws.getColumn(i + 1).width = ancho;
  });

  /** Una línea de texto que ocupa todo el ancho de la tabla. */
  const linea_ = (texto: string, fuente: Partial<ExcelJS.Font> = {}, centrada = false) => {
    const fila = ws.addRow([neutralizarFormula(texto)]);
    if (columnas > 1) ws.mergeCells(fila.number, 1, fila.number, columnas);
    const celda = fila.getCell(1);
    celda.font = { ...FUENTE, ...fuente };
    celda.alignment = { horizontal: centrada ? "center" : "left", vertical: "middle", wrapText: true };
    return fila;
  };

  linea_(INSTITUCION, { bold: true, size: 14 }, true);
  linea_(hoja.titulo, { bold: true, size: 13 }, true);
  for (const texto of hoja.contexto) linea_(texto, {}, true);
  linea_(emision, { italic: true, size: 9 }, true);
  ws.addRow([]);

  const pintarEncabezado = (fila: ExcelJS.Row, fondo: (i: number) => ExcelJS.Fill) => {
    hoja.columnas.forEach((_columna, i) => {
      const celda = fila.getCell(i + 1);
      celda.font = { ...FUENTE, bold: true, color: { argb: "FFFFFFFF" } };
      celda.fill = fondo(i);
      celda.border = BORDES;
      celda.alignment = { horizontal: ALINEACION[hoja.columnas[i].tipo], vertical: "middle", wrapText: true };
    });
  };

  let primerEncabezado = ws.rowCount + 1;
  if (hoja.columnas.some((c) => c.grupo)) {
    const fila = ws.addRow(hoja.columnas.map((c) => (c.grupo ? neutralizarFormula(c.grupo) : null)));
    pintarEncabezado(fila, (i) => (hoja.columnas[i].grupo ? FONDO_GRUPO : FONDO_ENCABEZADO));
    for (let i = 0; i < columnas; ) {
      let fin = i;
      while (hoja.columnas[i].grupo && hoja.columnas[fin + 1]?.grupo === hoja.columnas[i].grupo) fin++;
      if (fin > i) ws.mergeCells(fila.number, i + 1, fila.number, fin + 1);
      if (hoja.columnas[i].grupo) fila.getCell(i + 1).alignment = { horizontal: "center", vertical: "middle" };
      i = fin + 1;
    }
    primerEncabezado = fila.number;
  }

  const encabezado = ws.addRow(hoja.columnas.map((c) => neutralizarFormula(c.titulo)));
  pintarEncabezado(encabezado, () => FONDO_ENCABEZADO);

  const primera = encabezado.number + 1;
  const ultima = encabezado.number + hoja.filas.length;

  hoja.filas.forEach((valores, indice) => {
    const fila = ws.addRow([]);
    hoja.columnas.forEach((columna, i) => {
      const celda = fila.getCell(i + 1);
      if (columna.cociente) {
        const [n, d] = columna.cociente.map((c) => `${letra(c + 1)}${fila.number}`);
        celda.value = { formula: `IF(${d}=0,0,${n}/${d})`, result: Number(valores[i] ?? 0) };
      } else {
        celda.value = valorNativo(columna, valores[i] ?? null);
      }
      const formato = formatoDe(columna.tipo);
      if (formato) celda.numFmt = formato;
      celda.font = FUENTE;
      celda.border = BORDES;
      celda.alignment = { horizontal: ALINEACION[columna.tipo], vertical: "top", wrapText: columna.tipo === "texto" };
      if (indice % 2 === 1) celda.fill = FONDO_ZEBRA;
    });
  });

  if (hoja.filas.length === 0) {
    linea_("No hay registros con los filtros elegidos.", { italic: true }, true);
  } else if (hoja.columnas.some((c) => c.total)) {
    ws.addRow([]); // separa los totales del rango del filtro
    const totales = ws.addRow([]);
    hoja.columnas.forEach((columna, i) => {
      const celda = totales.getCell(i + 1);
      celda.font = { ...FUENTE, bold: true };
      celda.fill = FONDO_TOTAL;
      celda.border = BORDES;
      celda.alignment = { horizontal: ALINEACION[columna.tipo] };
      if (columna.total) {
        const { numFmt, ...formula } = formulaTotal(columna, i, hoja.filas, `${letra(i + 1)}${primera}:${letra(i + 1)}${ultima}`);
        celda.value = formula;
        celda.numFmt = numFmt;
      } else if (columna.cociente) {
        const [n, d] = columna.cociente;
        const divisor = sumar(numeros(hoja.filas, d));
        celda.value = {
          formula: `IF(${letra(d + 1)}${totales.number}=0,0,${letra(n + 1)}${totales.number}/${letra(d + 1)}${totales.number})`,
          result: divisor ? sumar(numeros(hoja.filas, n)) / divisor : 0,
        };
        celda.numFmt = "0%";
      } else if (i === 0) {
        celda.value = "Total";
      }
    });
  }

  if (hoja.notas?.length) {
    ws.addRow([]);
    for (const nota of hoja.notas) linea_(nota);
  }

  ws.views = [{ state: "frozen", ySplit: encabezado.number }];
  ws.autoFilter = {
    from: { row: encabezado.number, column: 1 },
    to: { row: Math.max(ultima, encabezado.number), column: columnas },
  };
  ws.pageSetup = {
    paperSize: 9, // A4
    orientation: columnas > 6 ? "landscape" : "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    printTitlesRow: `${primerEncabezado}:${encabezado.number}`,
    margins: { left: 0.4, right: 0.4, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
  };
}

export function construirLibro({ hojas, emitidoPor, emitidoEn }: Libro): ExcelJS.Workbook {
  const libro = new ExcelJS.Workbook();
  libro.creator = emitidoPor;
  libro.created = emitidoEn;

  const hora = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(emitidoEn);
  const emision = `Generado el ${formatFecha(fechaLocalISO(emitidoEn))} a las ${hora} por ${emitidoPor}`;

  for (const hoja of hojas) agregarHoja(libro, hoja, emision);
  return libro;
}
