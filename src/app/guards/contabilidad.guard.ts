import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Para las rutas del menu de Contabilidad: deja entrar a un admin o a un contable, no solo a un admin. */
@Injectable({
  providedIn: 'root'
})
export class ContabilidadGuard implements CanActivate {

  constructor(private auth: AuthService,
              private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    if (!this.auth.estaAutenticado()) {
      // Sin sesion, al login y de vuelta a esta misma direccion: un link compartido no se pierde.
      this.router.navigate(['/login'], { queryParams: { return: state.url } });
      return false;
    }
    if (this.auth.tieneAccesoContabilidad()) {
      return true;
    }
    this.router.navigate(['/home']);
    return false;
  }
}
