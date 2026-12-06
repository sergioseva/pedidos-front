/** Una fila del estado de cuenta: cuantos ejemplares de un titulo tiene un comercio en consignacion. */
export class ConsignacionEstadoCuentaModel {
    comercioId: number;
    comercio: string;
    isbn: string;
    nombreLibro: string;
    autor: string;
    editorial: string;
    entregado: number;
    devuelto: number;
    vendido: number;
    /** Saldo en la calle: entregado - devuelto - vendido. */
    cantidad: number;
    precio: number;
    subtotal: number;
    /**
     * De que cuenta de proveedor es este titulo (si la hay); se completa aparte, con
     * cuentasProveedorDeConsignacion, porque esta fila viene de una consulta agregada que no la
     * trae. Vacio para un libro de stock propio.
     */
    cuentaProveedorId?: number;
    margenPct?: number;
}
