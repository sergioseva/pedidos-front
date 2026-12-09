import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { LibroModel } from '../../models/libro.model';
import { LibrosService } from '../../providers/libros.service';
import { PedidosService } from '../../providers/pedidos.service';
import { PedidoItemModel } from '../../models/pedido.item';
import { PrintPedidoService } from '../../providers/print-pedido.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-libros',
  templateUrl: './libros.component.html',
  styleUrls: ['./libros.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class LibrosComponent implements OnInit, OnDestroy {
  libros: LibroModel[];
  filteredLibros: LibroModel[];
  cantItemsPedido = 0;
  pedidoFinalizado = false;
  loading = false;
  searchPerformed = false;
  currentPage = 1;
  totalItems = 0;
  totalPages = 0;
  pageSize = 20;
  visiblePages: number[] = [];
  private lastTermino = '';

  // Inline add/edit state
  isAdding = false;
  newLibro: any = {};
  editingLibro: LibroModel | null = null;
  editData: any = {};

  // Sorting state
  sortColumn = '';
  sortDirection: 'asc' | 'desc' | '' = '';

  // Column filters
  filters: any = {
    descripcion: '',
    autor: '',
    editorial: '',
    isbn: '',
    observaciones: ''
  };

  private filterSubject = new Subject<void>();
  private filterSubscription: Subscription;

  constructor(private librosService: LibrosService,
              private pedidosService: PedidosService,
              public printService: PrintPedidoService) {
  }

  ngOnInit() {
    this.pedidosService.currentPedido.subscribe(pedido => {
      this.cantItemsPedido = pedido.pedidoItems.length;
      this.pedidoFinalizado = pedido.finalizado;
    });
    this.filterSubscription = this.filterSubject.pipe(
      debounceTime(400)
    ).subscribe(() => {
      this.loadPage(1);
    });
  }

  ngOnDestroy() {
    if (this.filterSubscription) {
      this.filterSubscription.unsubscribe();
    }
  }

  buscarLibros(termino: string) {
    this.lastTermino = termino;
    this.totalItems = 0;
    this.loadPage(1);
  }

  loadPage(page: number) {
    this.currentPage = page;
    this.loading = true;
    const serverFilters: {[key: string]: string} = {};
    Object.keys(this.filters).forEach(key => {
      if (this.filters[key]) {
        serverFilters[key] = this.filters[key];
      }
    });
    const sort = this.sortColumn && this.sortDirection
      ? `${this.sortColumn},${this.sortDirection}`
      : 'descripcion,asc';
    this.librosService.buscarLibros(this.lastTermino, page - 1, this.pageSize, serverFilters, sort).subscribe(
      (data: any) => {
        this.libros = data.content;
        this.totalItems = data.page.totalElements;
        this.totalPages = data.page.totalPages;
        this.updateVisiblePages();
        this.applyFiltersAndSort();
        this.loading = false;
        this.searchPerformed = true;
      },
      () => {
        this.loading = false;
      }
    );
  }

  nextGroup() {
    const firstOfNextGroup = Math.floor((this.currentPage - 1) / 10) * 10 + 11;
    this.loadPage(Math.min(firstOfNextGroup, this.totalPages));
  }

  prevGroup() {
    const firstOfPrevGroup = (Math.floor((this.currentPage - 1) / 10) - 1) * 10 + 1;
    this.loadPage(Math.max(firstOfPrevGroup, 1));
  }

  private updateVisiblePages() {
    const groupStart = Math.floor((this.currentPage - 1) / 10) * 10 + 1;
    const groupEnd = Math.min(groupStart + 9, this.totalPages);
    this.visiblePages = [];
    for (let i = groupStart; i <= groupEnd; i++) {
      this.visiblePages.push(i);
    }
  }

  // --- Filtering ---
  onFilterChange() {
    this.filterSubject.next();
  }

  // --- Sorting ---
  toggleSort(column: string) {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : this.sortDirection === 'desc' ? '' : 'asc';
      if (this.sortDirection === '') {
        this.sortColumn = '';
      }
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.loadPage(1);
  }

  applyFiltersAndSort() {
    this.filteredLibros = this.libros ? this.libros.slice() : [];
    if (this.sortColumn && this.sortDirection) {
      const dir = this.sortDirection === 'asc' ? 1 : -1;
      this.filteredLibros.sort((a: any, b: any) => {
        const valA = (a[this.sortColumn] || '').toString().toLowerCase();
        const valB = (b[this.sortColumn] || '').toString().toLowerCase();
        return valA < valB ? -dir : valA > valB ? dir : 0;
      });
    }
  }

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', {maximumFractionDigits: 0}).format(value);
  }

  // --- Inline Add ---
  startAdd() {
    this.isAdding = true;
    this.newLibro = { descripcion: '', autor: '', precio: '', editorial: '', isbn: '', observaciones: '' };
  }

  cancelAdd() {
    this.isAdding = false;
    this.newLibro = {};
  }

  saveNew() {
    this.librosService.insertLibro(this.newLibro)
      .subscribe(
        (resp: any) => {
          this.libros = [resp, ...(this.libros || [])];
          this.applyFiltersAndSort();
          this.isAdding = false;
          this.newLibro = {};
        },
        err => { }
      );
  }

  // --- Inline Edit ---
  startEdit(libro: LibroModel) {
    this.editingLibro = libro;
    this.editData = { ...libro };
  }

  cancelEdit() {
    this.editingLibro = null;
    this.editData = {};
  }

  saveEdit() {
    this.librosService.updateLibro(this.editData)
      .subscribe(
        resp => {
          const idx = this.libros.findIndex(l => l.id === this.editData.id);
          if (idx >= 0) {
            Object.assign(this.libros[idx], this.editData);
          }
          this.applyFiltersAndSort();
          this.editingLibro = null;
          this.editData = {};
        },
        err => { }
      );
  }

  // --- Delete ---
  confirmDelete(libro: LibroModel) {
    Swal.fire({
      title: 'Confirmar',
      text: 'Esta seguro que desea eliminar este libro?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Si, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.value) {
        this.librosService.deleteLibro(libro)
          .subscribe(
            resp => {
              this.libros = this.libros.filter(l => l !== libro);
              this.applyFiltersAndSort();
            },
            err => { }
          );
      }
    });
  }

  // --- Add to Pedido ---
  agregarAlPedido(libro: LibroModel) {
    if (this.pedidoFinalizado) {
      Swal.fire({
        title: 'Pedido Finalizado',
        text: 'El pedido ya fue finalizado. Pulse Reiniciar para generar uno nuevo.',
        icon: 'warning'
      });
      return;
    }
    const pi = new PedidoItemModel;
    pi.codigoLuongo = libro.codigoLuongo ? String(libro.codigoLuongo) : null;
    pi.libro = libro.descripcion;
    pi.autor = libro.autor;
    pi.editorial = libro.editorial;
    pi.precio = libro.precio;
    pi.isbn = libro.isbn;
    pi.cantidad = 1;
    this.pedidosService.addPedidoItem(pi);
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'Libro agregado al pedido',
      showConfirmButton: false,
      timer: 1500
    });
  }
}
