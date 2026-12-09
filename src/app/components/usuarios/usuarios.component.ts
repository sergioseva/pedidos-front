import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { UsuariosService } from 'src/app/providers/usuarios.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-usuarios',
  templateUrl: './usuarios.component.html',
  styleUrls: ['./usuarios.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class UsuariosComponent implements OnInit {
  usuarios: any[] = [];

  constructor(private usuariosService: UsuariosService) { }

  ngOnInit() {
    this.cargarUsuarios();
  }

  cargarUsuarios() {
    this.usuariosService.getUsuarios().subscribe(
      (usuarios: any[]) => {
        this.usuarios = usuarios;
      }
    );
  }

  buscarUsuario(termino: string) {
    if (!termino || termino.trim() === '') {
      this.cargarUsuarios();
      return;
    }
    const term = termino.toLowerCase();
    this.usuariosService.getUsuarios().subscribe(
      (usuarios: any[]) => {
        this.usuarios = usuarios.filter(u =>
          u.name.toLowerCase().includes(term) ||
          u.username.toLowerCase().includes(term) ||
          u.email.toLowerCase().includes(term)
        );
      }
    );
  }

  borrarUsuario(usuario: any, i: number) {
    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea borrar al usuario ${usuario.username}`,
      icon: 'question',
      showConfirmButton: true,
      showCancelButton: true
    }).then(resp => {
      if (resp.value) {
        this.usuariosService.deleteUsuario(usuario.id).subscribe(
          () => { this.usuarios.splice(i, 1); },
          err => {
            Swal.fire({
              title: 'Usuario',
              text: 'Error al procesar la operacion',
              icon: 'error'
            });
          }
        );
      }
    });
  }

  getRolLabel(role: string): string {
    if (role === 'ROLE_ADMIN') { return 'Admin'; }
    if (role === 'ROLE_CONTABLE') { return 'Contable'; }
    return 'Usuario';
  }

  getRolBadgeClass(role: string): string {
    if (role === 'ROLE_ADMIN') { return 'badge-admin'; }
    if (role === 'ROLE_CONTABLE') { return 'badge-contable'; }
    return 'badge-user';
  }
}
