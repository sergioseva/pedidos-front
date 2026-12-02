export class VentaItemModel {
    libro: string;
    autor: string;
    editorial: string;
    isbn: string;
    precio = 0;
    cantidad = 1;
    /**
     * Cuenta de proveedor del libro, cuando es de una distribuidora que lo vende primero y lo
     * factura despues: la libreria no compra stock, asi que no hay remito ni factura todavia,
     * solo esta marca para poder facturarlo mas adelante. Vacio para un libro de stock propio.
     */
    cuentaProveedor: { id: number } = null;
    /** Porcentaje que la libreria se queda (0-100). Se completa con el default al elegir la cuenta. */
    margenPct: number = null;
}
