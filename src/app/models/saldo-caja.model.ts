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
  /** yyyy-MM del cierre del que parten los saldos, o null. */
  cierreBase: string | null;
  /** yyyy-MM-dd del saldo inicial del que parten los saldos, o null. */
  saldoInicialFecha: string | null;
  /** yyyy-MM-dd desde cuando cuentan los movimientos: el inicio del periodo, o el saldo inicial si cae adentro. */
  desde: string;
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

/** Lo que habia en cada cuenta al empezar un dia: el punto de partida para controlar la caja. */
export interface SaldoInicialCajaModel {
  id?: number;
  /** yyyy-MM-dd */
  fecha: string;
  efectivo: number;
  banco: number;
  mercadopago: number;
  observaciones?: string;
}

/** 'yyyy-MM-dd' -> 'dd/MM/yyyy' sin pasar por Date (que lo leeria como UTC y correria un dia). */
export function fechaCorta(fecha: string): string {
  if (!fecha) {
    return '';
  }
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

/** De donde parte el saldo, en palabras; '' si no hay punto de partida. */
export function etiquetaPuntoDePartida(cierreBase: string | null, saldoInicialFecha: string | null): string {
  if (saldoInicialFecha) {
    return `el saldo inicial cargado al ${fechaCorta(saldoInicialFecha)}`;
  }
  if (cierreBase) {
    return `lo contado en el cierre de caja de ${etiquetaMesCierre(cierreBase)}`;
  }
  return '';
}
