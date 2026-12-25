import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

const KEY = 'am-admin-token';

/** Jeton admin gardé en sessionStorage : il disparaît à la fermeture du navigateur. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly token = signal<string | null>(sessionStorage.getItem(KEY));
  readonly loggedIn = computed(() => !!this.token());

  getToken() { return this.token(); }

  setToken(t: string | null) {
    if (t) sessionStorage.setItem(KEY, t); else sessionStorage.removeItem(KEY);
    this.token.set(t);
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.getToken();
  const isAdminCall = req.url.startsWith('/api/admin') || req.url.startsWith('/api/auth/logout');
  const r = token && isAdminCall ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(r).pipe(catchError(err => {
    if (err.status === 401 && req.url.startsWith('/api/admin')) {
      auth.setToken(null);
      router.navigate(['/admin/connexion']);
    }
    return throwError(() => err);
  }));
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.loggedIn() ? true : inject(Router).createUrlTree(['/admin/connexion']);
};
