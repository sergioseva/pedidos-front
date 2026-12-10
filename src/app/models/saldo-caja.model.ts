/**
 * Una cuenta (efectivo, banco, Mercado Pago) en un periodo: con cuanto arranco, cuanto se movio y
 * con cuanto deberia terminar. saldoInicial/saldoFinal vienen null si no hay ningun cierre de caja
 * anterior guardado del que partir. Las tarjetas se acreditan en el banco, asi que caen en BANCO.
 */
export interface SaldoCuentaModel {
  cuenta: string;
  saldoInicial: number | null;
  movimientos: number;
  saldoFinal: number | null;
  contado?: number | null;
  diferencia?: number | null;
}

export interface SaldosCajaModel {
  /** yyyy-MM del cierre del que parten los saldos; null si no hay ninguno anterior. */
  cierreBase: string | null;
  cuentas: SaldoCuentaModel[];
  /** Lo movido sin medio de pago: no cae en ninguna cuenta. */
  sinCuenta: number;
}

export const CUENTAS_CAJA: { valor: string; etiqueta: string }[] = [
  { valor: 'EFECTIVO', etiqueta: 'Efectivo' },
  { valor: 'BANCO', etiqueta: 'Banco Francés (incluye tarjetas)' },
  { valor: 'MERCADOPAGO', etiqueta: 'Mercado Pago' }
];

export function etiquetaCuenta(cuenta: string): string {
  const encontrada = CUENTAS_CAJA.find(c => c.valor === cuenta);
  return encontrada ? encontrada.etiqueta : cuenta;
}

/** 'yyyy-MM' -> 'noviembre 2025', para decir de que cierre parte el saldo. */
export function etiquetaMesCierre(mes: string): string {
  if (!mes) {
    return '';
  }
  const [anio, numero] = mes.split('-').map(Number);
  const nombre = new Date(anio, numero - 1, 1).toLocaleDateString('es-AR', { month: 'long' });
  return `${nombre} ${anio}`;
}
