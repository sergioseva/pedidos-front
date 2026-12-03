export class DistribuidoraModel {
    id: number;
    descripcion: string;
    nroCuenta: string;
    /** De la que se compra en firme (queda en stock propio): no aparece como cuenta de proveedor. */
    compraEnFirme = false;
    constructor(id?, descripcion?, nroCuenta?, compraEnFirme?: boolean) {
        this.id = id;
        this.descripcion = descripcion;
        this.nroCuenta = nroCuenta;
        this.compraEnFirme = compraEnFirme ?? false;
    }
}
