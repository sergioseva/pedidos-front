import { Component } from '@angular/core';
import Swal from 'sweetalert2';

/**
 * Copia un link al portapapeles y avisa. Si el navegador no deja copiar (fuera de https, o sin
 * permiso), muestra el link para copiarlo a mano en vez de fallar callado.
 */
export function copiarLink(link: string = window.location.href): void {
  const avisar = (ok: boolean) => Swal.fire({
    toast: true,
    position: 'top-end',
    icon: ok ? 'success' : 'info',
    title: ok ? 'Link copiado' : link,
    text: ok ? undefined : 'No se pudo copiar solo: copialo desde acá.',
    showConfirmButton: !ok,
    timer: ok ? 2000 : undefined
  });
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(link).then(() => avisar(true), () => avisar(false));
  } else {
    avisar(false);
  }
}

/**
 * Copia el link de lo que se esta viendo. Las pantallas que lo usan mantienen sus filtros y lo
 * abierto en la URL (UrlEstadoService), asi que el link es la direccion actual tal cual.
 */
@Component({
  selector: 'app-copiar-link',
  template: `
    <button type="button" class="btn btn-action-secondary btn-sm" (click)="copiar()"
            title="Copia el link de lo que estás viendo, para mandarlo">
      <i class="fa fa-link" style="margin-right: 0.375rem;"></i>Copiar link
    </button>`,
  standalone: false
})
export class CopiarLinkComponent {

  copiar(): void {
    copiarLink();
  }
}
