import { Injectable } from '@angular/core';
import { NavigationExtras, Router } from '@angular/router';
import { PendienteFacturarModel } from '../models/factura.model';

/**
 * Imprimir no es ir a otra pantalla: la URL queda como estaba. Antes se perdian los parametros (el
 * detalle o los filtros abiertos) y "Atras" volvia al documento impreso.
 */
export const SIN_TOCAR_LA_URL: NavigationExtras = { queryParamsHandling: 'preserve', skipLocationChange: true };

@Injectable({
  providedIn: 'root'
})
export class PrintRemitoService {
  isPrinting = false;

  /**
   * Lo que va a imprimir PendientesFacturarImpresoComponent: un subconjunto elegido por el
   * operador, no "todo lo pendiente de la cuenta". A diferencia de los demas documentos, que se
   * recargan del backend por id, aca no hay un id de por si -- la seleccion es de la pantalla y
   * se pierde si no se guarda en algun lado antes de navegar al outlet de impresion.
   */
  cuentaPendientesFacturar: string = null;
  pendientesFacturarSeleccionados: PendienteFacturarModel[] = [];

  /**
   * Encabezado grande del remito de venta: `PrintLayoutComponent` no conoce el tipo del remito
   * (la ruta solo lleva el id), asi que `RemitoImpresoComponent` lo completa aca una vez que
   * carga el remito. Null deja el encabezado generico "REMITO" para los demas tipos.
   */
  tituloRemito: string = null;

  constructor(private router: Router) { }

  imprimirRemito(remitoId: number) {
    this.isPrinting = true;
    this.tituloRemito = null;
    this.router.navigate(['/',
    { outlets: {
      'print': ['print', 'printremito', remitoId]
    }}], SIN_TOCAR_LA_URL);
  }

  /**
   * Un recibo se imprime por el remito de venta al que pertenece y su numero: con pagos
   * parciales un remito tiene varios. Sin numero sale el ultimo pago registrado.
   */
  imprimirRecibo(remitoVentaId: number, reciboId: number = null) {
    this.isPrinting = true;
    const ruta: any[] = ['print', 'printrecibo', remitoVentaId];
    if (reciboId != null) {
      ruta.push(reciboId);
    }
    this.router.navigate(['/',
    { outlets: {
      'print': ruta
    }}], SIN_TOCAR_LA_URL);
  }

  /**
   * El desarme espera a que el navegador termine de imprimir.
   *
   * Antes se apagaba `isPrinting` y se vaciaba el outlet inmediatamente despues de window.print().
   * Eso abre una ventana peligrosa: quitar el componente del outlet saca el documento del DOM al
   * instante, mientras que la clase `isPrinting` que tapa la pantalla solo desaparece cuando
   * Angular corre deteccion de cambios. Si el navegador arma la vista previa dentro de esa
   * ventana, no encuentra ni el documento ni la pantalla y sale una hoja en blanco. Con
   * 'afterprint' el DOM queda intacto durante toda la impresion.
   *
   * El temporizador es un seguro: si 'afterprint' no llega (algun navegador no lo emite), la
   * aplicacion no puede quedarse con la pantalla tapada para siempre.
   */
  /** Estado de cuenta de un comercio: todo lo que tiene en su poder, sin recortes por fecha. */
  imprimirEstadoCuenta(comercioId: number) {
    this.isPrinting = true;
    this.router.navigate(['/',
    { outlets: {
      'print': ['print', 'printestadocuenta', comercioId]
    }}], SIN_TOCAR_LA_URL);
  }

  /** cuenta es la etiqueta para mostrar (distribuidora + titular), items ya filtrados por la pantalla. */
  imprimirPendientesFacturar(cuenta: string, items: PendienteFacturarModel[]) {
    this.isPrinting = true;
    this.cuentaPendientesFacturar = cuenta;
    this.pendientesFacturarSeleccionados = items;
    this.router.navigate(['/',
    { outlets: {
      'print': ['print', 'printpendientesfacturar']
    }}], SIN_TOCAR_LA_URL);
  }

  onDataReady() {
    setTimeout(() => {
      let terminado = false;
      const finalizar = () => {
        if (terminado) {
          return;
        }
        terminado = true;
        window.removeEventListener('afterprint', finalizar);
        this.isPrinting = false;
        this.router.navigate([{ outlets: { print: null }}], SIN_TOCAR_LA_URL);
      };

      window.addEventListener('afterprint', finalizar);
      setTimeout(finalizar, 60000);
      window.print();
    });
  }

}
