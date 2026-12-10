import { SaldoCuentaModel } from './saldo-caja.model';

/**
 * Lo contado (si ya se cargo algo para este mes) contra lo que el sistema calcula que deberia
 * haber en cada cuenta. Nada de lo calculado se guarda: se recalcula siempre.
 *
 * Lo calculado es un saldo: arranca de lo contado en el cierre anterior (`cierreBase`). Sin cierre
 * anterior `saldoTeorico` y `diferencia` vienen null. Los dolares se cuentan pero no se calculan
 * (son plata aparte), asi que no entran en el total contado ni en la diferencia.
 */
export class CierreCajaModel {
  mes: string;
  efectivo: number;
  banco: number;
  mercadopago: number;
  dolares: number;
  observaciones: string;
  guardado: boolean;
  cierreBase: string | null;
  saldoInicialFecha: string | null;
  /** yyyy-MM-dd desde cuando se compara: el dia 1, o el saldo inicial si cae dentro del mes. */
  desde: string;
  cuentas: SaldoCuentaModel[];
  sinCuenta: number;
  totalContado: number;
  saldoTeorico: number | null;
  diferencia: number | null;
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
