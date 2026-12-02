/** Socios conocidos: el desplegable no admite texto libre, el backend tampoco. */
export const SOCIO_GABRIEL = 'GABRIEL';
export const SOCIO_SERGIO = 'SERGIO';
export const SOCIO_NATALIA = 'NATALIA';

export const SOCIOS: { valor: string; etiqueta: string }[] = [
  { valor: SOCIO_SERGIO, etiqueta: 'Sergio' },
  { valor: SOCIO_NATALIA, etiqueta: 'Natalia' },
  { valor: SOCIO_GABRIEL, etiqueta: 'Gabriel' }
];

export const TIPO_RETIRO = 'RETIRO';
export const TIPO_APORTE = 'APORTE';
export const TIPO_PAGO_POR_CUENTA_DE = 'PAGO_POR_CUENTA_DE';
export const TIPO_COMPENSACION = 'COMPENSACION';

export const TIPOS_MOVIMIENTO: { valor: string; etiqueta: string }[] = [
  { valor: TIPO_RETIRO, etiqueta: 'Retiro' },
  { valor: TIPO_APORTE, etiqueta: 'Aporte' },
  { valor: TIPO_PAGO_POR_CUENTA_DE, etiqueta: 'Pago por cuenta de otro socio' },
  { valor: TIPO_COMPENSACION, etiqueta: 'Compensacion' }
];

export function etiquetaSocio(socio: string): string {
  const encontrado = SOCIOS.find(s => s.valor === socio);
  return encontrado ? encontrado.etiqueta : (socio || '');
}

export function etiquetaTipoMovimiento(tipo: string): string {
  const encontrado = TIPOS_MOVIMIENTO.find(t => t.valor === tipo);
  return encontrado ? encontrado.etiqueta : (tipo || '');
}

/**
 * Un movimiento en la cuenta corriente de un socio. El monto llega del backend ya con el signo
 * puesto (negativo en un retiro): la pantalla nunca lo recalcula, solo lo muestra y lo suma.
 */
export class MovimientoSocioModel {
  id: number;
  fecha: Date;
  socio: string;
  tipo: string;
  monto: number;
  detalle: string;
  contraparte: string;
  /** Solo en RETIRO y APORTE: son los dos tipos que mueven la caja del negocio. */
  medioPago: string;
}

/** El saldo de un socio: positivo si el negocio le debe, negativo si retiro de mas. */
export class SaldoSocioModel {
  socio: string;
  saldo: number;
}
