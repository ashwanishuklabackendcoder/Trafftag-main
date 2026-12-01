import { Component, signal, inject } from '@angular/core';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../config/api.config';
import { NavbarComponent } from '../navbar/navbar';
import { FooterComponent } from '../footer/footer';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink, CommonModule, NavbarComponent, FooterComponent],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  email = signal('');
  password = signal('');
  showPassword = signal(false);
  
  isSubmitting = signal(false);
  errorMessage = signal('');

  constructor() {
    this.route.queryParams.subscribe(params => {
      if (params['qrCode']) {
        localStorage.setItem('pendingQrCode', params['qrCode']);
      }
    });
  }

  togglePasswordVisibility() {
    this.showPassword.update(show => !show);
  }

  submitLogin() {
    if (!this.email() || !this.password()) {
      this.errorMessage.set('Please fill out all required fields.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    const body = {
      email: this.email(),
      password: this.password()
    };

    this.http.post<any>(`${API_BASE_URL}/api/v1/auth/login`, body)
      .subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          const token = res?.token || res?.accessToken || res?.data?.token || res?.data?.accessToken;
          if (token) {
            localStorage.setItem('accessToken', token);
          }
          const refreshToken = res?.refreshToken || res?.data?.refreshToken;
          if (refreshToken) {
            localStorage.setItem('refreshToken', refreshToken);
          }
          
          localStorage.setItem('otpEmail', this.email());

          const targetToken = token || localStorage.getItem('accessToken') || '';
          let userRole = 'Customer';
          if (targetToken) {
            try {
              const payload = JSON.parse(atob(targetToken.split('.')[1]));
              const r = payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || payload.role;
              const roles = Array.isArray(r) ? r : [r];
              if (roles.includes('Admin') || roles.includes('Administrator')) userRole = 'Admin';
              else if (roles.includes('Agent')) userRole = 'Agent';
            } catch (e) {}
          }
          
          if (this.email().toLowerCase() === 'admin@trafftag.com' || userRole === 'Admin') {
            this.router.navigate(['/admin']);
          } else if (userRole === 'Agent') {
            this.router.navigate(['/agent']);
          } else {
            this.router.navigate(['/portal']);
          }
        },
        error: (err) => {
          this.isSubmitting.set(false);
          const msg = err?.error?.message || err?.error?.Message || err?.error || 'Invalid credentials or connection issue.';
          
          if (typeof msg === 'string') {
            const lowerMsg = msg.toLowerCase();
            if (lowerMsg.includes('not verified') || lowerMsg.includes('verify') || lowerMsg.includes('otp')) {
              this.errorMessage.set(msg + ' Redirecting to verification page...');
              localStorage.setItem('otpEmail', this.email());
              setTimeout(() => {
                this.router.navigate(['/verify-otp']);
              }, 2000);
            } else {
              this.errorMessage.set(msg);
            }
          } else {
            this.errorMessage.set('Invalid credentials or connection issue.');
          }
        }
      });
  }
}
