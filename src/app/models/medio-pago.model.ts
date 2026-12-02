/** Cerrado: el desplegable de la pantalla no admite texto libre, el backend tampoco. */
export const MEDIO_EFECTIVO = 'EFECTIVO';
export const MEDIO_TARJETA_CREDITO = 'TARJETA_CREDITO';
export const MEDIO_TARJETA_DEBITO = 'TARJETA_DEBITO';
export const MEDIO_TRANSFERENCIA_MERCADOPAGO = 'TRANSFERENCIA_MERCADOPAGO';
export const MEDIO_TRANSFERENCIA_BBVA = 'TRANSFERENCIA_BBVA';

/** En este orden en todos lados: efectivo primero, que es el mas usado. */
export const MEDIOS_PAGO: { valor: string; etiqueta: string }[] = [
  { valor: MEDIO_EFECTIVO, etiqueta: 'Efectivo' },
  { valor: MEDIO_TARJETA_CREDITO, etiqueta: 'Tarjeta de credito' },
  { valor: MEDIO_TARJETA_DEBITO, etiqueta: 'Tarjeta de debito' },
  { valor: MEDIO_TRANSFERENCIA_MERCADOPAGO, etiqueta: 'Transferencia Mercado Pago' },
  { valor: MEDIO_TRANSFERENCIA_BBVA, etiqueta: 'Transferencia BBVA' }
];

/** Nombre para mostrar de un medio de pago; '' si no matchea ninguno conocido. */
export function etiquetaMedioPago(medioPago: string): string {
  const encontrado = MEDIOS_PAGO.find(m => m.valor === medioPago);
  return encontrado ? encontrado.etiqueta : (medioPago || '');
}
