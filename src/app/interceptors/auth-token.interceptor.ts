import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../api/api-url';
import { AuthService } from '../services/auth.service';

// Only the backend's authentication entry point emits this message. Other
// 401/403 responses (e.g. bad credentials, permissions or CSRF) are not logout signals.
const AUTHENTICATION_REQUIRED = 'Authentication required. Please sign in.';

export const authTokenInterceptor: HttpInterceptorFn = (request, next) => {
  const isApiRequest =
    request.url.startsWith(API_BASE_URL) || request.url.startsWith('/api');

  if (!isApiRequest) {
    return next(request);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const userAtRequest = auth.currentUser();

  return next(request.clone({ withCredentials: true })).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        error.error?.message === AUTHENTICATION_REQUIRED &&
        userAtRequest !== null &&
        auth.currentUser() === userAtRequest
      ) {
        // Clear local state first, so simultaneous failures cannot redirect twice.
        auth.clearLocalSession();
        void router.navigate(['/login'], {
          replaceUrl: true,
          state: { notice: 'Your session has expired. Please sign in again.' },
        });
      }

      return throwError(() => error);
    }),
  );
};
