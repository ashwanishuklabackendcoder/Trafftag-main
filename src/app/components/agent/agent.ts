import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../config/api.config';

export interface AgentTransaction {
  id: number;
  customerNickname: string;
  planName: string;
  saleAmount: number;
  commissionType: string;
  commissionRate: number;
  commissionAmount: number;
  bonusAlertsAwarded: number;
  status: string;
  createdAt: string;
  paidAt?: string;
}

export type AgentTab = 'dashboard' | 'sales' | 'payouts' | 'profile';

@Component({
  selector: 'app-agent',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  templateUrl: './agent.html',
  styleUrl: './agent.css'
})
export class Agent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  isLoading = signal(true);
  errorMessage = signal('');
  activeTab = signal<AgentTab>('dashboard');
  isMobileSidebarOpen = signal(false);

  agentCode = signal('');
  nickname = signal('');
  email = signal('');
  phoneNumber = signal('');
  
  totalSalesCount = signal(0);
  totalEarnings = signal(0);
  pendingEarnings = signal(0);
  paidEarnings = signal(0);
  approvedEarnings = signal(0);

  commissionType = signal('Percentage');
  commissionValue = signal(15);
  customerBonusAlerts = signal(5);

  transactions = signal<AgentTransaction[]>([]);
  copySuccess = signal(false);

  userInitials = computed(() => {
    const n = this.nickname() || 'Agent';
    const parts = n.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return n.slice(0, 2).toUpperCase();
  });

  ngOnInit() {
    this.route.params.subscribe(params => {
      const subpage = params['subpage'];
      if (subpage === 'sales' || subpage === 'payouts' || subpage === 'profile') {
        this.activeTab.set(subpage);
      } else {
        this.activeTab.set('dashboard');
      }
    });

    this.loadAgentStats();
  }

  toggleMobileSidebar() {
    this.isMobileSidebarOpen.update(v => !v);
  }

  selectTab(tab: AgentTab) {
    this.activeTab.set(tab);
    this.isMobileSidebarOpen.set(false);
    this.router.navigate(['/agent', tab]);
  }

  loadAgentStats() {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.http.get<any>(`${API_BASE_URL}/api/v1/agents/my-stats`).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res?.success && res?.data) {
          const d = res.data;
          this.agentCode.set(d.agentCode || '');
          this.nickname.set(d.nickname || '');
          this.email.set(d.email || '');
          this.phoneNumber.set(d.phoneNumber || '');
          this.totalSalesCount.set(d.totalSalesCount || 0);
          this.totalEarnings.set(d.totalEarnings || 0);
          this.pendingEarnings.set(d.pendingEarnings || 0);
          this.paidEarnings.set(d.paidEarnings || 0);
          this.approvedEarnings.set(d.approvedEarnings || 0);
          this.commissionType.set(d.commissionType || 'Percentage');
          this.commissionValue.set(d.commissionValue || 15);
          this.customerBonusAlerts.set(d.customerBonusAlerts || 5);
          this.transactions.set(d.transactions || []);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.message || 'Failed to load Agent profile data.');
      }
    });
  }

  copyAgentCode() {
    if (!this.agentCode()) return;
    navigator.clipboard.writeText(this.agentCode());
    this.copySuccess.set(true);
    setTimeout(() => this.copySuccess.set(false), 2000);
  }

  copyReferralLink() {
    const link = `${window.location.origin}/pricing?agent=${this.agentCode()}`;
    navigator.clipboard.writeText(link);
    this.copySuccess.set(true);
    setTimeout(() => this.copySuccess.set(false), 2000);
  }

  logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    this.router.navigate(['/login']);
  }
}
