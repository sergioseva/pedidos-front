/** Una linea del estado de cuenta con lo que se marco vendido y devuelto. */
export class LineaLiquidacionModel {
    isbn: string;
    nombreLibro: string;
    autor: string;
    editorial: string;
    precio: number;
    cantidadVendida = 0;
    cantidadDevuelta = 0;
}

export class LiquidacionModel {
    comercioId: number;
    lineas: LineaLiquidacionModel[] = [];
    observaciones: string;
    /** Si el comercio pago en el acto se emite el recibo; si no, el remito de venta queda impago. */
    registrarPago = false;
    medioPago: string;
    /** Cuanto paga en el acto, si no es todo: vacio es el neto completo. */
    montoPago: number = null;
    /** Descuento en plata que se le hace al comercio, restado del neto. Vacio: ninguno. */
    descuento: number = null;
}

/** Documentos que emitio una liquidacion. */
export class LiquidacionResultadoModel {
    remitoRetiroId: number;
    remitoVentaId: number;
    reciboId: number;
    totalTapa: number;
    comision: number;
    descuento: number;
    netoAPagar: number;
}
