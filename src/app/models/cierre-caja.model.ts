/**
 * Lo contado (si ya se cargo algo para este mes) contra lo que el sistema calcula que deberia
 * haber. `saldoTeorico` y `diferencia` nunca se guardan: se recalculan siempre.
 */
export class CierreCajaModel {
  mes: string;
  efectivo: number;
  banco: number;
  mercadopago: number;
  dolares: number;
  observaciones: string;
  guardado: boolean;
  totalContado: number;
  saldoTeorico: number;
  diferencia: number;
}

/** Lo que la pantalla manda al guardar. `mes` va como 'yyyy-MM-dd' (primer dia del mes). */
export class CierreCajaRequestModel {
  mes: string;
  efectivo: number;
  banco: number;
  mercadopago: number;
  dolares: number;
  observaciones: string;
}
