/** Fecha de hoy en formato ISO `YYYY-MM-DD`, en hora local (no en UTC). */
export function hoyISO(): string {
  const ahora = new Date();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");
  return `${ahora.getFullYear()}-${mes}-${dia}`;
}

/** Edad cumplida a `hoy`, a partir de una fecha de nacimiento `YYYY-MM-DD`. */
export function calcularEdad(fechaNacimiento: string, hoy: string = hoyISO()): number {
  const [anioNac, mesNac, diaNac] = fechaNacimiento.split("-").map(Number);
  const [anioHoy, mesHoy, diaHoy] = hoy.split("-").map(Number);
  const cumplio = mesHoy > mesNac || (mesHoy === mesNac && diaHoy >= diaNac);
  return anioHoy - anioNac - (cumplio ? 0 : 1);
}
