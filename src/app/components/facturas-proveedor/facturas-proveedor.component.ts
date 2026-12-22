import { Component, ElementRef, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import Swal from 'sweetalert2';
import { FacturaService } from '../../providers/factura.service';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { DistribuidoraService } from '../../providers/distribuidora.service';
import { FacturaModel, TIPOS_FACTURA, TIPO_FACTURA_CONSIGNACION, TIPO_FACTURA_COMPRA, etiquetaTipoFactura }
  from '../../models/factura.model';
import { CuentaProveedorModel, etiquetaCuentaProveedor } from '../../models/cuenta-proveedor.model';
import { DistribuidoraModel } from '../../models/distribuidora.model';
import { MEDIOS_PAGO, etiquetaMedioPago } from '../../models/medio-pago.model';
import { UrlEstadoService } from '../../services/url-estado.service';
import { copiarLink } from '../shared/copiar-link/copiar-link.component';

@Component({
  selector: 'app-facturas-proveedor',
  templateUrl: './facturas-proveedor.component.html',
  styleUrls: ['./facturas-proveedor.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class FacturasProveedorComponent implements OnInit {
  @ViewChild('panelFactura') panelFactura: ElementRef<HTMLElement>;

  facturas: FacturaModel[] = [];
  cuentas: (CuentaProveedorModel & { descripcion: string })[] = [];
  distribuidoras: DistribuidoraModel[] = [];
  tipos = TIPOS_FACTURA;
  tipoConsignacion = TIPO_FACTURA_CONSIGNACION;
  tipoCompra = TIPO_FACTURA_COMPRA;
  mediosPago = MEDIOS_PAGO;

  tipoFiltro: string = null;
  cuentaFiltro: CuentaProveedorModel = null;
  distribuidoraFiltro: DistribuidoraModel = null;
  /** Filtros que pidio el link, hasta que lleguen las listas para elegir el objeto. */
  private cuentaDelLink: number = null;
  private distribuidoraDelLink: number = null;
  /** La factura que senala el link (?factura=N): su fila se resalta y se lleva a la vista. */
  facturaResaltada: number = null;
  loading = false;
  error = false;
  errMessage: string;

  showNuevaFactura = false;
  guardando = false;
  /** Id de la factura que se esta editando, o null si el panel esta armando una nueva. */
  editandoId: number = null;
  /** La factura a la que se le carga una nota de credito desde su fila, o null. */
  notaParaFactura: FacturaModel = null;
  nueva = {
    tipo: null, cuentaProveedorId: null,
    numero: '', fecha: '', vencimiento: '', monto: null, notaCredito: false, aplicada: false
  };

  constructor(private facturaService: FacturaService,
              private cuentaProveedorService: CuentaProveedorService,
              private distribuidoraService: DistribuidoraService,
              private datePipe: DatePipe,
              private urlEstado: UrlEstadoService) { }

  /** Un link copiado de esta pantalla trae los filtros y la factura senalada. */
  ngOnInit() {
    const p = this.urlEstado.leer();
    this.tipoFiltro = this.tipos.some((t: any) => (t.valor ?? t) === p['tipo']) ? p['tipo'] : null;
    this.cuentaDelLink = Number(p['cuenta']) || null;
    this.distribuidoraDelLink = Number(p['distribuidora']) || null;
    this.facturaResaltada = Number(p['factura']) || null;
    this.cuentaProveedorService.getCuentasProveedor().subscribe((cuentas: CuentaProveedorModel[]) => {
      this.cuentas = cuentas.map((c: any) => ({ ...c, descripcion: etiquetaCuentaProveedor(c) }));
      if (this.cuentaDelLink) {
        this.cuentaFiltro = this.cuentas.find(c => c.id === this.cuentaDelLink) || null;
        this.cuentaDelLink = null;
      }
    });
    this.distribuidoraService.getDistribuidoras().subscribe((distribuidoras: DistribuidoraModel[]) => {
      this.distribuidoras = distribuidoras;
      if (this.distribuidoraDelLink) {
        this.distribuidoraFiltro = distribuidoras.find(d => d.id === this.distribuidoraDelLink) || null;
        this.distribuidoraDelLink = null;
      }
    });
    this.cargar();
  }

  /** El filtro elegido, o el que pidio el link si la lista todavia no llego. */
  private get cuentaId(): number {
    return this.cuentaFiltro ? this.cuentaFiltro.id : this.cuentaDelLink;
  }

  private get distribuidoraId(): number {
    return this.distribuidoraFiltro ? this.distribuidoraFiltro.id : this.distribuidoraDelLink;
  }

  private guardarEnUrl(): void {
    this.urlEstado.escribir({
      tipo: this.tipoFiltro,
      cuenta: this.cuentaId,
      distribuidora: this.distribuidoraId,
      factura: this.facturaResaltada
    });
  }

  /** Copia el link que lleva a esta factura: los mismos filtros, con su fila senalada. */
  copiarLinkDe(factura: FacturaModel): void {
    this.facturaResaltada = factura.id;
    this.guardarEnUrl();
    const url = new URL(window.location.href);
    url.searchParams.set('factura', String(factura.id));
    copiarLink(url.toString());
  }

  cargar() {
    this.guardarEnUrl();
    this.loading = true;
    this.facturaService.buscar(this.cuentaId, this.distribuidoraId, this.tipoFiltro).subscribe(
      (facturas) => {
        this.facturas = facturas;
        this.loading = false;
        this.error = false;
        if (this.facturaResaltada && facturas.some(f => f.id === this.facturaResaltada)) {
          setTimeout(() => document.getElementById('factura-' + this.facturaResaltada)?.scrollIntoView({ block: 'center' }));
        }
      },
      (err) => {
        this.loading = false;
        this.error = true;
        this.errMessage = (err.error && err.error.message) || 'Error al consultar las facturas';
      });
  }

  /**
   * Deuda de lo que esta filtrado en pantalla: lo pendiente de pagar (ya neto de las notas de
   * credito aplicadas a cada factura), menos las notas que todavia no se aplicaron a ninguna. Una
   * nota aplicada no se resta aparte: ya bajo su factura, o ya se uso en un pago. Se calcula
   * sobre lo que ya trajo el filtro actual, asi que siempre coincide con la grilla de abajo.
   */
  get deudaTotal(): number {
    const pendiente = this.facturas
      .filter(f => !f.notaCredito && !f.pagada)
      .reduce((total, f) => total + (f.monto ?? 0) - (f.descuentoNotasCredito ?? 0), 0);
    const notasSinAplicar = this.facturas
      .filter(f => f.notaCredito && !f.aplicadaAFacturaId)
      .reduce((total, f) => total + (f.monto ?? 0), 0);
    return Math.round((pendiente - notasSinAplicar) * 100) / 100;
  }

  /** Lo que sale de Caja al pagarla: el monto menos sus notas de credito aplicadas. */
  montoAPagar(factura: FacturaModel): number {
    return Math.round(((factura.monto ?? 0) - (factura.descuentoNotasCredito ?? 0)) * 100) / 100;
  }

  toggleNuevaFactura() {
    this.showNuevaFactura = !this.showNuevaFactura;
    this.editandoId = null;
    this.notaParaFactura = null;
    if (this.showNuevaFactura) {
      this.nueva = {
        tipo: this.tipoFiltro,
        cuentaProveedorId: this.cuentaFiltro ? this.cuentaFiltro.id : null,
        numero: '', fecha: this.datePipe.transform(new Date(), 'yyyy-MM-dd'), vencimiento: '', monto: null,
        notaCredito: false, aplicada: false
      };
      this.scrollAlPanel();
    }
  }

  /**
   * Abre el mismo panel que "Nueva Factura" pero para corregir numero, fechas, monto o tipo. La
   * cuenta de proveedor se muestra pero no se puede tocar: es estructural, y el backend ni la
   * recibe en la edicion. El tipo si se puede cambiar aca (ver FacturaService#update).
   */
  editarFactura(factura: FacturaModel) {
    this.editandoId = factura.id;
    this.notaParaFactura = null;
    this.nueva = {
      tipo: factura.tipo,
      cuentaProveedorId: factura.cuentaProveedor ? factura.cuentaProveedor.id : null,
      numero: factura.numero,
      fecha: this.datePipe.transform(factura.fecha, 'yyyy-MM-dd'),
      vencimiento: factura.vencimiento ? this.datePipe.transform(factura.vencimiento, 'yyyy-MM-dd') : '',
      monto: factura.monto,
      notaCredito: factura.notaCredito,
      aplicada: factura.aplicada
    };
    this.showNuevaFactura = true;
    this.scrollAlPanel();
  }

  /**
   * Atajo desde la fila de una factura: el mismo panel, ya armado como nota de credito de esa
   * cuenta y ese tipo, con el monto propuesto en lo que queda por pagar (se puede cambiar). Al
   * guardar queda aplicada a la factura, en un solo paso en el backend.
   */
  nuevaNotaCredito(factura: FacturaModel) {
    this.editandoId = null;
    this.notaParaFactura = factura;
    const resto = this.montoAPagar(factura);
    this.nueva = {
      tipo: factura.tipo,
      cuentaProveedorId: factura.cuentaProveedor ? factura.cuentaProveedor.id : null,
      numero: '', fecha: this.datePipe.transform(new Date(), 'yyyy-MM-dd'), vencimiento: '',
      monto: resto > 0 ? resto : null,
      notaCredito: true, aplicada: false
    };
    this.showNuevaFactura = true;
    this.scrollAlPanel();
  }

  /** Lo que quedaria por pagar de la factura con la nota que se esta cargando. */
  get restoConNota(): number {
    if (!this.notaParaFactura) {
      return 0;
    }
    return Math.round((this.montoAPagar(this.notaParaFactura) - (this.nueva.monto ?? 0)) * 100) / 100;
  }

  /**
   * El panel aparece arriba de la grilla: si se lo abre con "editar" en una factura mas abajo en
   * una lista larga, queda fuera de lo que se ve y parece que el lapiz no hizo nada. El *ngIf
   * recien crea el elemento en este mismo ciclo, asi que el scroll tiene que esperar al siguiente
   * tick para encontrarlo ya en el DOM.
   */
  private scrollAlPanel() {
    setTimeout(() => {
      this.panelFactura?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  }

  get puedeGuardar(): boolean {
    return !!this.nueva.tipo && !!this.nueva.cuentaProveedorId && !!this.nueva.numero
      && !!this.nueva.monto && this.nueva.monto > 0
      && (!this.notaParaFactura || this.restoConNota >= -0.005);
  }

  guardarFactura() {
    if (!this.puedeGuardar || this.guardando) {
      return;
    }
    this.guardando = true;
    const peticion = this.editandoId
      ? this.facturaService.actualizarFactura(this.editandoId, this.nueva)
      : this.notaParaFactura
        ? this.facturaService.crearNotaCredito(this.notaParaFactura.id,
          { numero: this.nueva.numero, fecha: this.nueva.fecha, monto: this.nueva.monto })
        : this.facturaService.crearFactura(this.nueva as any);
    peticion.subscribe(
      () => {
        this.guardando = false;
        this.showNuevaFactura = false;
        this.editandoId = null;
        this.notaParaFactura = null;
        this.cargar();
      },
      (err) => {
        this.guardando = false;
        Swal.fire({
          title: 'Factura',
          text: (err.error && err.error.message) || 'Error al guardar la factura',
          icon: 'error'
        });
      });
  }

  /**
   * Pide la fecha y despues el medio de pago, en dos pasos: asi se descuenta de la Caja por ese
   * medio en particular, igual que un retiro de socio. Si es de COMPRA, al confirmar se registra
   * tambien el gasto de mercaderia (mismo paso, en el backend).
   */
  /** Las notas de credito cubren toda la factura: no queda nada por pagar. */
  saldadaConNotas(factura: FacturaModel): boolean {
    return !factura.notaCredito && (factura.descuentoNotasCredito ?? 0) > 0 && this.montoAPagar(factura) <= 0.005;
  }

  marcarPagada(factura: FacturaModel) {
    if (this.saldadaConNotas(factura)) {
      this.marcarSaldada(factura);
      return;
    }
    const conNotas = (factura.descuentoNotasCredito ?? 0) > 0;
    const aPagar = this.formatPrecio(this.montoAPagar(factura));
    const avisos: string[] = [];
    if (conNotas) {
      avisos.push(`Se pagan ${aPagar}: el monto menos las notas de crédito aplicadas `
        + `(${this.formatPrecio(factura.descuentoNotasCredito)}).`);
    }
    if (factura.tipo === this.tipoCompra) {
      avisos.push(`Se va a registrar un gasto de "Mercadería" por ${conNotas ? aPagar : 'el mismo monto'}.`);
    }
    Swal.fire({
      title: 'Marcar como pagada',
      text: avisos.length ? avisos.join(' ') : undefined,
      input: 'date',
      inputValue: this.datePipe.transform(new Date(), 'yyyy-MM-dd'),
      showCancelButton: true,
      confirmButtonText: 'Siguiente'
    }).then(respFecha => {
      if (!respFecha.value) {
        return;
      }
      const fechaPago = respFecha.value;
      Swal.fire({
        title: '¿Con qué medio se pagó?',
        text: 'Se descuenta de la Caja por ese medio.',
        input: 'select',
        inputOptions: this.mediosPago.reduce((opciones, m) => ({ ...opciones, [m.valor]: m.etiqueta }), {}),
        inputPlaceholder: 'Seleccione...',
        showCancelButton: true,
        confirmButtonText: 'Confirmar'
      }).then(respMedio => {
        if (!respMedio.value) {
          return;
        }
        this.facturaService.marcarPagada(factura.id, fechaPago, respMedio.value).subscribe(
          () => this.cargar(),
          () => Swal.fire({ title: 'Factura', text: 'Error al registrar el pago', icon: 'error' })
        );
      });
    });
  }

  /** Sin medio de pago: no sale plata, asi que no toca Caja ni registra gasto. */
  private marcarSaldada(factura: FacturaModel) {
    Swal.fire({
      title: 'Marcar como saldada',
      text: 'Las notas de crédito cubren toda la factura: no hay nada que pagar, así que no se descuenta '
        + 'de Caja ni se registra un gasto. ¿Con qué fecha queda saldada?',
      input: 'date',
      inputValue: this.datePipe.transform(new Date(), 'yyyy-MM-dd'),
      showCancelButton: true,
      confirmButtonText: 'Marcar saldada'
    }).then(resp => {
      if (!resp.value) {
        return;
      }
      this.facturaService.marcarPagada(factura.id, resp.value, null).subscribe(
        () => this.cargar(),
        () => Swal.fire({ title: 'Factura', text: 'Error al marcarla como saldada', icon: 'error' })
      );
    });
  }

  borrarFactura(factura: FacturaModel) {
    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea borrar la factura "${factura.numero}"`,
      icon: 'question',
      showConfirmButton: true,
      showCancelButton: true
    }).then(resp => {
      if (resp.value) {
        this.facturaService.deleteFactura(factura.id).subscribe(
          () => this.cargar(),
          (err) => {
            Swal.fire({
              title: 'Factura',
              // El backend la rechaza si ya tiene libros asignados, o si ya esta pagada.
              text: (err.error && err.error.message) || 'Error al borrar la factura',
              icon: 'error'
            });
          }
        );
      }
    });
  }

  /**
   * Elige de que factura de la misma cuenta se descuenta la nota: pendiente (se pagara la
   * diferencia) o ya pagada (corrige ese pago en Caja, el caso de las notas cargadas antes de
   * esto). Las opciones se piden al servidor por cuenta, no se sacan de la grilla: la grilla
   * puede estar filtrada por tipo y no mostrar la factura que corresponde.
   */
  aplicarNotaCredito(nota: FacturaModel) {
    if (!nota.cuentaProveedor) {
      Swal.fire({ title: 'Nota de crédito', text: 'La nota de crédito no tiene cuenta de proveedor.', icon: 'error' });
      return;
    }
    this.facturaService.buscar(nota.cuentaProveedor.id).subscribe((facturas: FacturaModel[]) => {
      const candidatas = facturas.filter(f => !f.notaCredito
        && (f.id === nota.aplicadaAFacturaId || this.montoAPagar(f) >= (nota.monto ?? 0) - 0.005));
      if (!candidatas.length) {
        Swal.fire({
          title: 'Nota de crédito',
          text: 'No hay facturas de esa cuenta con monto suficiente para descontarle esta nota.',
          icon: 'info'
        });
        return;
      }
      Swal.fire({
        title: '¿A qué factura se aplicó?',
        text: 'Se descuenta del pago de esa factura: en Caja sale el monto menos la nota.',
        input: 'select',
        inputOptions: candidatas.reduce((opciones, f) => ({ ...opciones, [f.id]: this.etiquetaCandidata(f) }), {}),
        inputValue: nota.aplicadaAFacturaId ? String(nota.aplicadaAFacturaId) : undefined,
        inputPlaceholder: 'Seleccione...',
        showCancelButton: true,
        confirmButtonText: 'Aplicar'
      }).then(resp => {
        if (!resp.value) {
          return;
        }
        this.facturaService.aplicarNotaCredito(nota.id, Number(resp.value)).subscribe(
          () => this.cargar(),
          (err) => this.errorNota(err)
        );
      });
    });
  }

  private etiquetaCandidata(f: FacturaModel): string {
    const estado = f.pagada
      ? `pagada ${this.datePipe.transform(f.fechaPago, 'dd/MM/yyyy', '-0300')} (${this.medioDeFactura(f)})`
      : 'pendiente';
    return `${f.numero} · ${this.formatPrecio(this.montoAPagar(f))} · ${estado}`;
  }

  /** Deja la nota libre: la factura vuelve a salir de Caja por su monto completo. */
  quitarNotaCredito(nota: FacturaModel) {
    Swal.fire({
      title: '¿Quitar la nota de crédito?',
      text: `Deja de descontarse de la factura ${nota.aplicadaAFacturaNumero || ''}`
        + (nota.aplicadaAFacturaPagada ? ', que ya está pagada: en Caja vuelve a salir su monto completo.' : '.'),
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Quitar'
    }).then(resp => {
      if (!resp.value) {
        return;
      }
      this.facturaService.quitarNotaCredito(nota.id).subscribe(
        () => this.cargar(),
        (err) => this.errorNota(err)
      );
    });
  }

  private errorNota(err: any) {
    Swal.fire({
      title: 'Nota de crédito',
      text: (err.error && err.error.message) || 'Error al guardar',
      icon: 'error'
    });
  }

  etiquetaDeTipo(tipo: string): string {
    return etiquetaTipoFactura(tipo);
  }

  /** Una factura pagada sin medio es una que saldaron sus notas de credito. */
  medioDeFactura(factura: FacturaModel): string {
    if (!factura.pagada) {
      return '';
    }
    return factura.medioPago ? this.etiquetaDeMedio(factura.medioPago) : 'Saldada con notas de crédito';
  }

  etiquetaDeMedio(medioPago: string): string {
    return etiquetaMedioPago(medioPago);
  }

  /** El destinatario de la factura, sea del tipo que sea: siempre una cuenta de proveedor. */
  destinatario(factura: FacturaModel): string {
    if (!factura.cuentaProveedor) {
      return '';
    }
    return factura.cuentaProveedor.distribuidora?.descripcion
      + (factura.cuentaProveedor.titular ? ' (' + factura.cuentaProveedor.titular + ')' : '');
  }

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value || 0);
  }
}
