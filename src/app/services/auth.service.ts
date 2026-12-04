import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { UsuarioModel } from '../models/usuario.model';

import { map } from 'rxjs/operators';
import { BehaviorSubject } from 'rxjs';
import jwt_decode from 'jwt-decode';
import { ConfigService } from '../providers/config.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private url = '/api';
  private loggedIn = new BehaviorSubject<boolean>(false); // {1}
  private adminSubject = new BehaviorSubject<boolean>(false);
  /** Admin o contable: ve y usa el menu de Contabilidad sin ser necesariamente admin. */
  private contabilidadSubject = new BehaviorSubject<boolean>(false);
  private userNameSubject = new BehaviorSubject<string>('');

  get isLoggedIn() {
    return this.loggedIn.asObservable(); // {2}
  }

  get isAdmin$() {
    return this.adminSubject.asObservable();
  }

  get tieneAccesoContabilidad$() {
    return this.contabilidadSubject.asObservable();
  }

  get userName$() {
    return this.userNameSubject.asObservable();
  }

  userToken: string;

  // Crear nuevo usuario
  // https://www.googleapis.com/identitytoolkit/v3/relyingparty/signupNewUser?key=[API_KEY]


  // Login
  // https://www.googleapis.com/identitytoolkit/v3/relyingparty/verifyPassword?key=[API_KEY]


  constructor( private http: HttpClient,private config: ConfigService ) {
    this.leerToken();
    this.url = config.baseUrl;
    const savedName = localStorage.getItem('userName');
    if (savedName) {
      this.userNameSubject.next(savedName);
    }
    this.aplicarRoles(this.leerRolesGuardados());
    if (this.estaAutenticado()) {
      this.extractUserFromToken();
    }
  }


  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRoles');
    localStorage.removeItem('userName');
    this.loggedIn.next(false);
    this.adminSubject.next(false);
    this.contabilidadSubject.next(false);
    this.userNameSubject.next('');
  }

  login( usuario: UsuarioModel ) {

    const authData = {
      usernameOrEmail : usuario.username,
      password : usuario.password
    };

    return this.http.post(
      `${ this.url }/auth/login`,
      authData
    ).pipe(
      map( resp => {
        this.guardarToken( resp['accessToken'] );
        this.loggedIn.next(true);
        this.extractUserFromToken();
        return resp;
      })
    );

  }

  nuevoUsuario( usuario: UsuarioModel ) {

    const authData = {
      ...usuario,
      returnSecureToken: true
    };

    return this.http.post(
      `${ this.url }/auth/signup`,
      authData
    ).pipe(
      map( resp => {
        this.guardarToken( resp['idToken'] );
        return resp;
      })
    );

  }


  private guardarToken( idToken: string ) {

    this.userToken = idToken;
    localStorage.setItem('token', idToken);

    let hoy = new Date();
    hoy.setSeconds( 3600 );

    localStorage.setItem('expira', hoy.getTime().toString() );


  }

  leerToken() {

    if ( localStorage.getItem('token') ) {
      this.userToken = localStorage.getItem('token');
    } else {
      this.userToken = '';
    }

    return this.userToken;

  }


  estaAutenticado(): boolean {
    let exp: boolean;
    console.log('esta auntenticado?');
    if ( this.userToken.length < 2 ) {
      this.loggedIn.next(false);
      return false;
      }
    exp = !this.isTokenExpired(this.userToken);
    this.loggedIn.next(exp);
    return exp;
  }


  isTokenExpired(token: string): boolean {
    const date = this.getTokenExpirationDate(token);
    if(date === undefined) return false;
    return !(date.valueOf() > new Date().valueOf());
  }

  getTokenExpirationDate(token: string): Date {
    const decoded: any = jwt_decode(token);

    if (decoded.exp === undefined) return null;

    const date = new Date(0);
    date.setUTCSeconds(decoded.exp);
    return date;
  }

  extractUserFromToken() {
    try {
      const decoded: any = jwt_decode(this.userToken);

      const name = decoded.name || decoded.sub || '';
      localStorage.setItem('userName', name);
      this.userNameSubject.next(name);

      this.aplicarRoles(decoded.roles || []);
    } catch (e) {
      console.error('Error decoding token', e);
    }
  }

  private leerRolesGuardados(): string[] {
    try {
      return JSON.parse(localStorage.getItem('userRoles')) || [];
    } catch (e) {
      return [];
    }
  }

  private aplicarRoles(roles: string[]) {
    localStorage.setItem('userRoles', JSON.stringify(roles));
    this.adminSubject.next(roles.includes('ROLE_ADMIN'));
    this.contabilidadSubject.next(roles.includes('ROLE_ADMIN') || roles.includes('ROLE_CONTABLE'));
  }

  isAdmin(): boolean {
    return this.leerRolesGuardados().includes('ROLE_ADMIN');
  }

  isContable(): boolean {
    return this.leerRolesGuardados().includes('ROLE_CONTABLE');
  }

  /** Para rutas y menus que un admin o un contable pueden ver, sin ser lo mismo que "es admin". */
  tieneAccesoContabilidad(): boolean {
    return this.isAdmin() || this.isContable();
  }

}
