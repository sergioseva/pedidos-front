import { Component, OnInit, TemplateRef, ChangeDetectionStrategy } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import Swal from 'sweetalert2';
import { RemitosService } from 'src/app/providers/remitos.service';
import { ComercioService } from 'src/app/providers/comercio.service';
import { ComercioModel } from 'src/app/models/comercio.model';
import { ConsignacionEstadoCuentaModel } from 'src/app/models/consignacion-estado-cuenta.model';
import { LiquidacionModel, LiquidacionResultadoModel } from 'src/app/models/liquidacion.model';
import { PrintRemitoService } from 'src/app/providers/print-remito.service';
import { MEDIOS_PAGO, MEDIO_EFECTIVO } from 'src/app/models/medio-pago.model';
import { CuentaProveedorService } from 'src/app/providers/cuenta-proveedor.service';
import { CuentaProveedorModel, etiquetaCuentaProveedor } from 'src/app/models/cuenta-proveedor.model';

/** Una fila del estado de cuenta mas lo que el operador marco todavia sin confirmar. */
export interface FilaLiquidable extends ConsignacionEstadoCuentaModel {
  vendidos: number;
  devueltos: number;
}

/** Un comercio con sus lineas, ya sumadas. */
interface GrupoComercio {
  comercioId: number;
  comercio: string;
  comision: number;
  filas: FilaLiquidable[];
  unidades: number;
  total: number;
}
import { UrlEstadoService } from '../../services/url-estado.service';

@Component({
  selector: 'app-estado-cuenta-consignacion',
  templateUrl: './estado-cuenta-consignacion.component.html',
  styleUrls: ['./estado-cuenta-consignacion.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class EstadoCuentaConsignacionComponent implements OnInit {

  comercios: ComercioModel[] = [];
  comercioSeleccionado: ComercioModel;
  /** Titulo a buscar, para poder preguntar quien tiene un libro sin elegir negocio. */
  libro = '';
  grupos: GrupoComercio[] = [];
  loading = false;
  error = false;
  errMessage: string;
  searchPerformed = false;

  /**
   * Lo marcado sin confirmar, por negocio y libro. Vive aca y no en `grupos` porque la busqueda
   * por titulo filtra en el servidor: buscar otro titulo reemplaza las filas visibles, y sin este
   * mapa lo marcado en el titulo anterior -- que ya no esta en la respuesta -- se perdia.
   */
  private marcas = new Map<string, { vendidos: number; devueltos: number }>();

  /** Grupo que se esta liquidando en el modal. */
  grupoALiquidar: GrupoComercio;
  observaciones = '';
  registrarPago = false;
  mediosPago = MEDIOS_PAGO;
  medioPago = MEDIO_EFECTIVO;
  /** Cuanto paga en el acto si no es todo; vacio es el neto entero. */
  montoPago: number = null;
  /** Descuento en plata (no porcentaje) que se le hace al comercio al liquidar. */
  descuento: number = null;
  /** Lo que se cobro en la ultima liquidacion, para avisar si quedo saldo. */
  montoPagadoAlLiquidar: number = null;
  liquidando = false;
  descargando = false;
  actualizandoPrecios = false;
  modalRef: BsModalRef;
  /**
   * Los comprobantes de la ultima liquidacion se ofrecen desde la pantalla, no desde el modal.
   * Imprimir con el modal abierto sale en blanco, y ademas una liquidacion emite hasta tres
   * papeles: el panel queda a la vista hasta que se lo cierra y se pueden imprimir de a uno.
   */
  resultado: LiquidacionResultadoModel;
  comercioLiquidado: string;

  /** Para el selector opcional de cuenta de proveedor en cada fila. */
  cuentasProveedor: (CuentaProveedorModel & { descripcion: string })[] = [];

  constructor(private rs: RemitosService,
              private comercioService: ComercioService,
              private cuentaProveedorService: CuentaProveedorService,
              public printService: PrintRemitoService,
              private modalService: BsModalService,
              private urlEstado: UrlEstadoService) { }

  /**
   * Un link copiado de esta pantalla trae el negocio y/o el libro buscado, y busca solo. Lo que
   * se marco como vendido o devuelto no viaja: es una liquidacion a medio hacer, no algo que se
   * comparte.
   */
  ngOnInit() {
    const p = this.urlEstado.leer();
    const negocioDelLink = Number(p['negocio']) || null;
    this.libro = p['libro'] || '';
    this.comercioService.getResumenConsignacion()
      .subscribe(comercios => {
        this.comercios = comercios.map(c => this.conEtiqueta(c));
        if (negocioDelLink) {
          this.comercioSeleccionado = this.comercios.find(c => c.id === negocioDelLink) || null;
        }
        if (negocioDelLink || this.libro.trim()) {
          this.buscar();
        }
      });
    this.cuentaProveedorService.getCuentasProveedor().subscribe(
      (cuentas: CuentaProveedorModel[]) => {
        this.cuentasProveedor = cuentas.map((c: any) => ({ ...c, descripcion: etiquetaCuentaProveedor(c) }));
      },
      () => this.cuentasProveedor = []);
    // No se carga nada al entrar: con muchos negocios y muchos titulos, listar todo es una espera
    // larga para algo que despues hay que filtrar igual. Primero se elige negocio o se busca libro.
  }

  /**
   * El desplegable dice cuantos ejemplares tiene cada negocio, para elegir sabiendo cual tiene
   * algo pendiente. ng-select muestra una propiedad, asi que la etiqueta se arma aca.
   */
  private conEtiqueta(comercio: any): any {
    const unidades = comercio.unidades || 0;
    const detalle = unidades === 1 ? '1 libro' : `${unidades} libros`;
    return { ...comercio, etiqueta: `${comercio.descripcion} — ${detalle}` };
  }

  /** Tras liquidar o cambiar precios, los numeros del desplegable quedaron viejos. */
  private refrescarComercios() {
    this.comercioService.getResumenConsignacion()
      .subscribe(comercios => {
        this.comercios = comercios.map(c => this.conEtiqueta(c));
        if (this.comercioSeleccionado) {
          const actualizado = this.comercios.find(c => c.id === this.comercioSeleccionado.id);
          if (actualizado) {
            this.comercioSeleccionado = actualizado;
          }
        }
      });
  }

  /** Sin negocio ni titulo no hay nada que traer, y traerlo todo es justamente lo que se evita. */
  get hayFiltro(): boolean {
    return !!this.comercioSeleccionado || !!(this.libro && this.libro.trim());
  }

  buscar() {
    this.urlEstado.escribir({
      negocio: this.comercioSeleccionado ? this.comercioSeleccionado.id : null,
      libro: this.libro ? this.libro.trim() : null
    });
    this.grupos = [];
    if (!this.hayFiltro) {
      this.searchPerformed = false;
      return;
    }
    this.loading = true;
    const comercioId = this.comercioSeleccionado ? this.comercioSeleccionado.id : null;
    this.rs.estadoCuentaConsignacion(comercioId, this.libro).subscribe(
      (filas: ConsignacionEstadoCuentaModel[]) => {
        this.grupos = this.agrupar(filas);
        this.cargarCuentasProveedor();
        this.loading = false;
        this.error = false;
        this.searchPerformed = true;
      },
      (err) => {
        this.loading = false;
        this.error = true;
        this.errMessage = (err.error && err.error.message) || 'Error al consultar las consignaciones';
      });
  }

  /** Al tocar "Consignaciones actuales" estando aca: con libros marcados se pregunta antes de descartarlos. */
  confirmarReinicio(): boolean | Promise<boolean> {
    if (!this.marcas.size) {
      return true;
    }
    return Swal.fire({
      title: '¿Empezar de nuevo?',
      text: 'Hay libros marcados sin liquidar. Si seguís, se pierden las marcas.',
      icon: 'question',
      confirmButtonText: 'Empezar de nuevo',
      cancelButtonText: 'Seguir con lo marcado',
      showCancelButton: true
    }).then(r => !!r.value);
  }

  /** Reinicio explicito de la pantalla: a diferencia de re-buscar, aca si se descarta lo marcado. */
  limpiar() {
    this.urlEstado.escribir({});
    this.comercioSeleccionado = null;
    this.libro = '';
    this.grupos = [];
    this.searchPerformed = false;
    this.marcas.clear();
  }

  /** Misma clave que el backend usa para el saldo: negocio, ISBN y titulo. */
  private claveMarca(comercioId: number, isbn: string, nombreLibro: string): string {
    const norm = (v: string) => (v || '').trim().toLowerCase();
    return `${comercioId}|${norm(isbn)}|${norm(nombreLibro)}`;
  }

  private marcarEnMapa(comercioId: number, isbn: string, nombreLibro: string, vendidos: number, devueltos: number) {
    const clave = this.claveMarca(comercioId, isbn, nombreLibro);
    if ((vendidos || 0) > 0 || (devueltos || 0) > 0) {
      this.marcas.set(clave, { vendidos: vendidos || 0, devueltos: devueltos || 0 });
    } else {
      this.marcas.delete(clave);
    }
  }

  /** El backend ya devuelve las filas ordenadas por comercio, asi que un solo recorrido alcanza. */
  private agrupar(filas: ConsignacionEstadoCuentaModel[]): GrupoComercio[] {
    const grupos: GrupoComercio[] = [];
    (filas || []).forEach(fila => {
      let grupo = grupos.find(g => g.comercioId === fila.comercioId);
      if (!grupo) {
        grupo = {
          comercioId: fila.comercioId,
          comercio: fila.comercio,
          comision: this.comisionDe(fila.comercioId),
          filas: [], unidades: 0, total: 0
        };
        grupos.push(grupo);
      }
      const marca = this.marcas.get(this.claveMarca(fila.comercioId, fila.isbn, fila.nombreLibro));
      const vendidos = marca ? Math.min(marca.vendidos, fila.cantidad) : 0;
      const devueltos = marca ? Math.min(marca.devueltos, fila.cantidad - vendidos) : 0;
      grupo.filas.push({ ...fila, vendidos, devueltos });
      grupo.unidades += fila.cantidad;
      grupo.total += fila.subtotal;
    });
    return grupos;
  }

  private comisionDe(comercioId: number): number {
    const comercio = this.comercios.find(c => c.id === comercioId);
    return comercio && comercio.comision ? comercio.comision : 0;
  }

  // --- Marcado ---

  /**
   * Vendidos y devueltos comparten el mismo saldo, asi que el tope de cada uno es lo que queda
   * despues del otro. Sin esto se podria marcar 5 y 5 sobre un saldo de 5 y el backend rechazaria
   * la liquidacion entera recien al confirmar.
   */
  maxVendidos(fila: FilaLiquidable): number {
    return fila.cantidad - (fila.devueltos || 0);
  }

  maxDevueltos(fila: FilaLiquidable): number {
    return fila.cantidad - (fila.vendidos || 0);
  }

  onCantidadChange(fila: FilaLiquidable) {
    fila.vendidos = this.acotar(fila.vendidos, fila.cantidad);
    fila.devueltos = this.acotar(fila.devueltos, fila.cantidad - fila.vendidos);
    this.marcarEnMapa(fila.comercioId, fila.isbn, fila.nombreLibro, fila.vendidos, fila.devueltos);
  }

  private acotar(valor: number, max: number): number {
    const n = Math.floor(Number(valor) || 0);
    return Math.min(Math.max(n, 0), Math.max(max, 0));
  }

  /** Marca todo el saldo de un grupo como devuelto, que es el caso mas comun al levantar. */
  devolverTodo(grupo: GrupoComercio) {
    grupo.filas.forEach(f => {
      f.vendidos = 0;
      f.devueltos = f.cantidad;
      this.marcarEnMapa(f.comercioId, f.isbn, f.nombreLibro, f.vendidos, f.devueltos);
    });
  }

  limpiarMarcas(grupo: GrupoComercio) {
    grupo.filas.forEach(f => {
      f.vendidos = 0;
      f.devueltos = 0;
      this.marcarEnMapa(f.comercioId, f.isbn, f.nombreLibro, 0, 0);
    });
  }

  // --- Precios ---

  /**
   * Guarda el precio al salir del campo, no en cada tecla. El precio nuevo queda en la entrega
   * como valor vigente pero sin pisar el original, asi que el remito ya emitido no cambia.
   */
  cambiarPrecio(grupo: GrupoComercio, fila: FilaLiquidable, precio: number) {
    const nuevo = Number(precio);
    if (!(nuevo >= 0) || nuevo === fila.precio) {
      fila.precio = fila.precio;
      return;
    }
    const anterior = fila.precio;
    fila.precio = nuevo;
    fila.subtotal = fila.cantidad * nuevo;

    this.rs.actualizarPrecioConsignacion(grupo.comercioId, fila.isbn, fila.nombreLibro, nuevo).subscribe(
      () => this.recalcularGrupo(grupo),
      (err) => {
        // Si el servidor lo rechaza, la pantalla no puede quedar mostrando un precio que no se guardo.
        fila.precio = anterior;
        fila.subtotal = fila.cantidad * anterior;
        this.recalcularGrupo(grupo);
        Swal.fire({
          title: 'Precio',
          text: (err.error && err.error.message) || 'No se pudo actualizar el precio',
          icon: 'error'
        });
      });
  }

  actualizarPreciosDesdeCatalogo(grupo: GrupoComercio) {
    if (this.actualizandoPrecios) {
      return;
    }
    this.actualizandoPrecios = true;
    this.rs.actualizarPreciosDesdeCatalogo(grupo.comercioId).subscribe(
      (r: any) => {
        this.actualizandoPrecios = false;
        this.buscar();
        Swal.fire({
          title: 'Precios',
          html: `Se actualizaron <strong>${r.actualizados}</strong> titulos desde el catalogo.` +
            (r.sinCoincidencia > 0
              ? `<br><br>Quedaron <strong>${r.sinCoincidencia}</strong> sin coincidencia de ISBN` +
                ' en el catalogo: esos hay que corregirlos a mano.'
              : ''),
          icon: r.sinCoincidencia > 0 ? 'warning' : 'success'
        });
      },
      () => {
        this.actualizandoPrecios = false;
        Swal.fire({ title: 'Precios', text: 'No se pudieron actualizar', icon: 'error' });
      });
  }

  private recalcularGrupo(grupo: GrupoComercio) {
    grupo.total = grupo.filas.reduce((acc, f) => acc + (f.subtotal || 0), 0);
  }

  // --- Cuenta de proveedor (libros consignados antes de que existiera esta cuenta) ---

  private normTitulo(isbn: string, nombreLibro: string): string {
    const norm = (v: string) => (v || '').trim().toLowerCase();
    return `${norm(isbn)}|${norm(nombreLibro)}`;
  }

  /**
   * El estado de cuenta es una consulta agregada que no trae la cuenta de proveedor: se completa
   * aparte, un pedido por cada comercio presente en los resultados (uno solo salvo que se este
   * buscando por titulo sin elegir negocio).
   */
  private cargarCuentasProveedor() {
    Array.from(new Set(this.grupos.map(g => g.comercioId))).forEach(comercioId => {
      this.rs.getCuentasProveedorDeConsignacion(comercioId).subscribe(
        (cuentas: any[]) => {
          const grupo = this.grupos.find(g => g.comercioId === comercioId);
          if (!grupo) {
            return;
          }
          (cuentas || []).forEach(c => {
            const fila = grupo.filas.find(f => this.normTitulo(f.isbn, f.nombreLibro) === this.normTitulo(c.isbn, c.nombreLibro));
            if (fila) {
              fila.cuentaProveedorId = c.cuentaProveedorId;
              fila.margenPct = c.margenPct;
            }
          });
        },
        () => { /* sin cuenta vigente para mostrar, el titulo queda como stock propio */ });
    });
  }

  /**
   * Corrige la cuenta de un libro ya consignado, sin reabrir el remito de entrega -- para los
   * libros consignados antes de que existiera esta cuenta, o antes de saber de cual era.
   */
  cambiarCuentaProveedor(fila: FilaLiquidable, cuentaProveedorId: number) {
    const anteriorCuenta = fila.cuentaProveedorId;
    const anteriorMargen = fila.margenPct;
    const cuenta = this.cuentasProveedor.find(c => c.id === cuentaProveedorId);

    fila.cuentaProveedorId = cuentaProveedorId || null;
    fila.margenPct = fila.cuentaProveedorId ? (cuenta ? cuenta.margen : null) : null;

    this.rs.actualizarCuentaProveedorConsignacion(
        fila.comercioId, fila.isbn, fila.nombreLibro, fila.cuentaProveedorId, fila.margenPct).subscribe(
      () => {},
      (err) => {
        fila.cuentaProveedorId = anteriorCuenta;
        fila.margenPct = anteriorMargen;
        Swal.fire({
          title: 'Cuenta de proveedor',
          text: (err.error && err.error.message) || 'No se pudo actualizar la cuenta de proveedor',
          icon: 'error'
        });
      });
  }

  // --- Totales de lo marcado ---

  vendidosDe(grupo: GrupoComercio): number {
    return grupo.filas.reduce((acc, f) => acc + (f.vendidos || 0), 0);
  }

  devueltosDe(grupo: GrupoComercio): number {
    return grupo.filas.reduce((acc, f) => acc + (f.devueltos || 0), 0);
  }

  totalTapaDe(grupo: GrupoComercio): number {
    return grupo.filas.reduce((acc, f) => acc + (f.vendidos || 0) * (f.precio || 0), 0);
  }

  /** Tapa menos la comision: lo que se puede descontar como mucho. */
  netoSinDescuentoDe(grupo: GrupoComercio): number {
    return this.totalTapaDe(grupo) * (100 - (grupo.comision || 0)) / 100;
  }

  /** Lo que se le cobra al comercio: tapa, menos comision, menos el descuento en plata. */
  netoAPagarDe(grupo: GrupoComercio): number {
    return Math.max(0, this.netoSinDescuentoDe(grupo) - this.montoDescuento);
  }

  get hayDescuento(): boolean {
    return this.descuento != null && (this.descuento as any) !== '' && Number(this.descuento) !== 0;
  }

  get montoDescuento(): number {
    return this.hayDescuento ? Number(this.descuento) : 0;
  }

  /** El descuento no puede ser negativo ni comerse mas que el neto. */
  descuentoValido(grupo: GrupoComercio): boolean {
    if (!this.hayDescuento) {
      return true;
    }
    const d = Number(this.descuento);
    return d > 0 && d <= this.netoSinDescuentoDe(grupo) + 0.005;
  }

  get hayMontoPago(): boolean {
    return this.montoPago != null && (this.montoPago as any) !== '';
  }

  /** Un pago en el acto puede ser parcial, pero no cero ni mas que el neto. Vacio es todo. */
  montoPagoValido(grupo: GrupoComercio): boolean {
    if (!this.registrarPago || !this.hayMontoPago) {
      return true;
    }
    const monto = Number(this.montoPago);
    return monto > 0 && monto <= this.netoAPagarDe(grupo) + 0.005;
  }

  /** Lo que quedo debiendo el comercio despues de la liquidacion recien hecha. */
  get saldoAlLiquidar(): number {
    if (!this.resultado || !this.resultado.remitoVentaId || this.montoPagadoAlLiquidar == null) {
      return 0;
    }
    const saldo = this.resultado.netoAPagar - this.montoPagadoAlLiquidar;
    return saldo > 0.005 ? saldo : 0;
  }

  hayMarcas(grupo: GrupoComercio): boolean {
    return this.vendidosDe(grupo) > 0 || this.devueltosDe(grupo) > 0;
  }

  // --- Liquidacion ---

  abrirLiquidacion(grupo: GrupoComercio, template: TemplateRef<any>) {
    this.grupoALiquidar = grupo;
    this.observaciones = '';
    this.registrarPago = false;
    this.medioPago = MEDIO_EFECTIVO;
    this.montoPago = null;
    this.descuento = null;
    this.montoPagadoAlLiquidar = null;
    this.resultado = null;
    this.comercioLiquidado = null;
    this.modalRef = this.modalService.show(template, { class: 'modal-lg', backdrop: 'static', keyboard: false });
  }

  cerrarModal() {
    if (this.modalRef) {
      this.modalRef.hide();
    }
  }

  confirmarLiquidacion() {
    const grupo = this.grupoALiquidar;
    const liquidacion = new LiquidacionModel();
    liquidacion.comercioId = grupo.comercioId;
    liquidacion.observaciones = this.observaciones;
    liquidacion.registrarPago = this.registrarPago;
    liquidacion.medioPago = this.registrarPago ? this.medioPago : null;
    liquidacion.montoPago = this.registrarPago && this.hayMontoPago ? Number(this.montoPago) : null;
    liquidacion.descuento = this.vendidosDe(grupo) > 0 && this.hayDescuento ? Number(this.descuento) : null;
    liquidacion.lineas = grupo.filas
      .filter(f => (f.vendidos || 0) > 0 || (f.devueltos || 0) > 0)
      .map(f => ({
        isbn: f.isbn,
        nombreLibro: f.nombreLibro,
        autor: f.autor,
        editorial: f.editorial,
        precio: f.precio,
        cantidadVendida: f.vendidos || 0,
        cantidadDevuelta: f.devueltos || 0
      }));

    this.liquidando = true;
    this.rs.liquidarConsignacion(liquidacion).subscribe(
      (resultado) => {
        this.liquidando = false;
        this.resultado = resultado;
        this.montoPagadoAlLiquidar = !resultado.reciboId ? null
          : (liquidacion.montoPago != null ? liquidacion.montoPago : resultado.netoAPagar);
        this.comercioLiquidado = grupo.comercio;
        // Ya se confirmaron: no deben reaplicarse sobre el saldo nuevo que se va a releer.
        liquidacion.lineas.forEach(l => this.marcas.delete(this.claveMarca(grupo.comercioId, l.isbn, l.nombreLibro)));
        // El modal se cierra: los comprobantes se imprimen desde el panel de la pantalla.
        this.cerrarModal();
        // El saldo cambio: hay que releerlo, no descontarlo a mano en la pantalla.
        this.buscar();
        this.refrescarComercios();
      },
      (err) => {
        this.liquidando = false;
        Swal.fire({
          title: 'Liquidacion',
          text: (err.error && err.error.message) || 'Error al liquidar',
          icon: 'error'
        });
      });
  }

  cerrarPanelComprobantes() {
    this.resultado = null;
    this.comercioLiquidado = null;
  }

  /**
   * Estado de cuenta del negocio, para entregarle el detalle de lo que tiene. Se imprime con las
   * mismas fechas que tiene la pantalla, asi el papel coincide con lo que se esta mirando.
   */
  imprimirEstadoCuenta(grupo: GrupoComercio) {
    this.printService.imprimirEstadoCuenta(grupo.comercioId);
  }

  /**
   * Baja el mismo detalle en .xlsx. Los bytes se piden con el header del token y se guardan con
   * un object URL temporal: un enlace comun no podria llevar la autorizacion.
   */
  exportarExcel(grupo: GrupoComercio) {
    if (this.descargando) {
      return;
    }
    this.descargando = true;
    this.rs.descargarReporteConsignacion(grupo.comercioId, '', '').subscribe(
      (blob: Blob) => {
        const limpio = (grupo.comercio || 'negocio').replace(/[^a-zA-Z0-9]+/g, '_');
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `consignacion_${limpio}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        this.descargando = false;
      },
      () => {
        this.descargando = false;
        Swal.fire({
          title: 'Exportar',
          text: 'No se pudo generar el reporte',
          icon: 'error'
        });
      });
  }

  imprimirRemito(remitoId: number) {
    this.printService.imprimirRemito(remitoId);
  }

  imprimirRecibo(remitoVentaId: number, reciboId: number = null) {
    this.printService.imprimirRecibo(remitoVentaId, reciboId);
  }

  // --- Totales generales ---

  get totalGeneral(): number {
    return this.grupos.reduce((acc, g) => acc + g.total, 0);
  }

  get unidadesGenerales(): number {
    return this.grupos.reduce((acc, g) => acc + g.unidades, 0);
  }

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', {maximumFractionDigits: 0}).format(value || 0);
  }
}
