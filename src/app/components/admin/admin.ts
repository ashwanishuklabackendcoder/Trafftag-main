import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { CommonModule, DatePipe } from '@angular/common';
import { API_BASE_URL } from '../../config/api.config';
import { QrDecalService } from '../../services/qr-decal.service';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  plan: string;
  status: 'Active' | 'Suspended';
  joinedDate: string;
}

interface AdminTag {
  serial: string;
  uniqueCode: string;
  qrValue?: string;
  batchNumber?: string;
  tagType?: string;
  ownerEmail: string;
  plate: string;
  status: string;
  scansCount: number;
  isDownloaded?: boolean;
  downloadedAt?: string;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, DatePipe],
  templateUrl: './admin.html',
  styleUrls: ['./admin.css']
})
export class Admin implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);
  private qrDecalService = inject(QrDecalService);

  activeTab = signal<'dashboard' | 'users' | 'memberships' | 'tags' | 'enquiries' | 'gateways' | 'profile' | 'menus' | 'agents'>('dashboard');
  isMobileSidebarOpen = signal(false);

  // Menus Management
  adminMenus = signal<any[]>([]);

  // Agent & Commission Management
  agentSettings = signal({
    commissionType: 'Percentage',
    commissionValue: 15,
    customerBonusAlerts: 5
  });
  isSavingAgentSettings = signal(false);
  agentSettingsSuccessMsg = signal('');
  agentSettingsErrorMsg = signal('');

  adminAgents = signal<any[]>([]);
  isLoadingAgents = signal(false);

  adminCommissions = signal<any[]>([]);
  isLoadingCommissions = signal(false);
  markingCommissionId = signal<number | null>(null);

  // Resend OTP variables
  otpResendLoading = signal(false);
  otpResendSuccess = signal(false);

  // System Stats
  totalUsersCount = signal(1240);
  activeUsersCount = signal(982);
  totalVehiclesCount = signal(1843);
  totalTagsCount = signal(3102);
  membershipRevenue = signal(4580);
  ordersTodayCount = signal(24);
  ticketsTodayCount = signal(8);
  notificationsTodayCount = signal(134);

  // Users List
  users = signal<AdminUser[]>([
    { id: 'u1', name: 'Sarah Jenkins', email: 'sarah.j@example.com', phone: '+1 555-304-2911', role: 'Customer', plan: 'Free Plan', status: 'Active', joinedDate: '2026-05-10' },
    { id: 'u2', name: 'Marcus Brody', email: 'marcus.b@fleet.com', phone: '+1 555-890-4109', role: 'Fleet Manager', plan: 'Premium Fleet', status: 'Active', joinedDate: '2026-02-14' },
    { id: 'u3', name: 'Liam O\'Connor', email: 'liam.oc@example.com', phone: '+1 555-718-2044', role: 'Customer', plan: 'Premium Monthly', status: 'Suspended', joinedDate: '2026-06-22' },
    { id: 'u4', name: 'Clara Oswald', email: 'clara@support.trafftag.com', phone: '+1 555-901-3820', role: 'Support Agent', plan: 'Free Plan', status: 'Active', joinedDate: '2026-01-08' }
  ]);

  // QR Tags list
  tags = signal<AdminTag[]>([]);

  // Enquiries & Support tickets
  enquiries = signal([
    { id: 'ENQ-201', name: 'John Doe', email: 'john@example.com', phone: '+1 555-019-2831', subject: 'Custom fleet pricing request', message: 'Hi, we have 45 taxis in our fleet and we want custom high-durability tags.', status: 'Pending', date: '2026-07-16' },
    { id: 'ENQ-202', name: 'Alice Smith', email: 'alice@gmail.com', phone: '+1 555-098-1122', subject: 'Sticker shipping inquiry', message: 'Does shipping take longer than 3 days to Texas?', status: 'Resolved', date: '2026-07-15' },
    { id: 'ENQ-203', name: 'Bob Johnson', email: 'bob.j@corp.com', phone: '+1 555-123-4567', subject: 'Refund request', message: 'I purchased the annual premium, but my car was sold. Can I get a partial refund?', status: 'Pending', date: '2026-07-14' }
  ]);

  // Gateways status
  gateways = signal([
    { name: 'Primary Database (PostgreSQL)', status: 'online', latency: '12ms', cpu: '14%', load: 'Normal' },
    { name: 'Cache Cluster (Redis)', status: 'online', latency: '2ms', cpu: '8%', load: 'Low' },
    { name: 'Message Queue (RabbitMQ)', status: 'online', latency: '5ms', cpu: '11%', load: 'Normal' },
    { name: 'Assets Storage (AWS S3)', status: 'online', latency: '45ms', cpu: 'N/A', load: 'Normal' },
    { name: 'Email Gateway (SendGrid)', status: 'online', latency: '120ms', cpu: 'N/A', load: 'Normal' },
    { name: 'SMS Gateway (Twilio)', status: 'online', latency: '98ms', cpu: 'N/A', load: 'Normal' }
  ]);

  // Generate tag modal fields
  showGenerateModal = signal(false);
  bulkQuantity = signal(10);
  prefix = signal('TT');
  tagType = signal('Vehicle');

  // Search & Filter state
  userSearchQuery = signal('');
  userRoleFilter = signal('all');
  userPlanFilter = signal('all');
  userStatusFilter = signal('all');

  tagSearchQuery = signal('');
  tagStatusFilter = signal('all');
  tagDownloadFilter = signal<'not_downloaded' | 'downloaded' | 'all'>('not_downloaded');

  // Computed filtered users
  filteredUsers = computed(() => {
    const query = this.userSearchQuery().toLowerCase();
    const role = this.userRoleFilter();
    const plan = this.userPlanFilter();
    const status = this.userStatusFilter();

    return this.users().filter(u => {
      const matchesSearch = !query || 
        u.name.toLowerCase().includes(query) || 
        u.email.toLowerCase().includes(query) ||
        (u.phone && u.phone.includes(query));

      const matchesRole = role === 'all' || u.role.toLowerCase() === role.toLowerCase();
      const matchesPlan = plan === 'all' || u.plan.toLowerCase().includes(plan.toLowerCase());
      const matchesStatus = status === 'all' || u.status.toLowerCase() === status.toLowerCase();

      return matchesSearch && matchesRole && matchesPlan && matchesStatus;
    });
  });

  // Computed filtered tags
  filteredTags = computed(() => {
    const query = this.tagSearchQuery().toLowerCase();
    const status = this.tagStatusFilter();
    const downloadFilter = this.tagDownloadFilter();

    return this.tags().filter(t => {
      const matchesSearch = !query || 
        t.serial.toLowerCase().includes(query) || 
        t.ownerEmail.toLowerCase().includes(query) || 
        t.plate.toLowerCase().includes(query) ||
        (t.uniqueCode && t.uniqueCode.toLowerCase().includes(query));

      const matchesStatus = status === 'all' || t.status.toLowerCase() === status.toLowerCase();

      const matchesDownload = 
        downloadFilter === 'all' ||
        (downloadFilter === 'downloaded' && !!t.isDownloaded) ||
        (downloadFilter === 'not_downloaded' && !t.isDownloaded);

      return matchesSearch && matchesStatus && matchesDownload;
    });
  });

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const sub = params.get('subpage');
      if (sub && ['dashboard', 'users', 'memberships', 'tags', 'enquiries', 'gateways', 'profile', 'menus', 'agents'].includes(sub)) {
        this.activeTab.set(sub as any);
      } else {
        this.router.navigate(['/admin', 'dashboard'], { replaceUrl: true });
      }
    });

    this.loadStats();
    this.loadPlans();
    this.loadMenus();
    this.loadAgentSettings();
  }

  loadMenus() {
    this.http.get<any[]>(`${API_BASE_URL}/api/admin/menus`).subscribe({
      next: (res) => {
        if (res) this.adminMenus.set(res);
      }
    });
  }

  toggleMenuVisibility(menuKey: string, currentVis: boolean) {
    this.http.put<any>(`${API_BASE_URL}/api/admin/menus/${menuKey}/visibility`, { isVisible: !currentVis }).subscribe({
      next: () => {
        this.loadMenus();
      }
    });
  }

  loadStats() {
    this.http.get<any>(`${API_BASE_URL}/api/Admin/dashboard/stats`).subscribe({
      next: (res) => {
        if (res) {
          this.totalUsersCount.set(res.totalUsers);
          this.totalVehiclesCount.set(res.totalVehicles);
          this.totalTagsCount.set(res.totalQrsGenerated);
          this.membershipRevenue.set(res.totalPaymentsCollected || 0);
          this.notificationsTodayCount.set(res.totalEmailsSent);
          
          this.activeUsersCount.set(res.totalUsers); 
        }
      },
      error: (err) => console.error('Failed to load admin stats', err)
    });

    this.loadTagsInventory();
  }

  loadTagsInventory() {
    const filter = this.tagDownloadFilter();
    const queryParam = filter ? `?downloadStatus=${filter}&limit=2000` : '?limit=2000';
    this.http.get<any[]>(`${API_BASE_URL}/api/Admin/qr/inventory${queryParam}`).subscribe({
      next: (res) => {
        if (res) {
          this.tags.set(res);
        }
      },
      error: (err) => console.error('Failed to load tags inventory', err)
    });
  }

  onDownloadFilterChange(filter: 'not_downloaded' | 'downloaded' | 'all') {
    this.tagDownloadFilter.set(filter);
    this.loadTagsInventory();
  }

  isResettingDownloads = signal<boolean>(false);

  resetDownloadStatus(batchNumber?: string) {
    if (!confirm('Are you sure you want to reset tags back to "Not Downloaded"?')) return;

    this.isResettingDownloads.set(true);
    const token = localStorage.getItem('accessToken');
    const headers: any = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const body: any = batchNumber ? { batchNumber } : {};

    this.http.post<any>(`${API_BASE_URL}/api/Admin/qr/reset-downloads`, body, { headers }).subscribe({
      next: (res) => {
        this.isResettingDownloads.set(false);
        alert(res.message || 'Status successfully reset!');
        this.loadTagsInventory();
      },
      error: (err) => {
        this.isResettingDownloads.set(false);
        alert('Failed to reset status: ' + (err.error?.message || err.message));
      }
    });
  }

  selectTab(tab: 'dashboard' | 'users' | 'memberships' | 'tags' | 'enquiries' | 'gateways' | 'profile' | 'menus' | 'agents') {
    if (tab === 'agents') {
      this.loadAgentSettings();
      this.loadAgents();
      this.loadCommissions();
    }
    this.activeTab.set(tab);
    this.isMobileSidebarOpen.set(false);
    this.router.navigate(['/admin', tab]);
  }

  resendOtp() {
    this.otpResendLoading.set(true);
    this.otpResendSuccess.set(false);
    setTimeout(() => {
      this.otpResendLoading.set(false);
      this.otpResendSuccess.set(true);
      setTimeout(() => this.otpResendSuccess.set(false), 5000);
    }, 1200);
  }

  toggleMobileSidebar() {
    this.isMobileSidebarOpen.update(v => !v);
  }

  showPreActivateModal = signal(false);
  isPreActivating = signal(false);
  tagToPreActivate = signal<string | null>(null);
  selectedPlanIdToPreActivate = signal<number>(1);

  openPreActivateModal(serial: string) {
    this.tagToPreActivate.set(serial);
    if (this.activePlans().length > 0) {
      this.selectedPlanIdToPreActivate.set(this.activePlans()[0].planId);
    }
    this.showPreActivateModal.set(true);
  }

  submitPreActivate() {
    const serial = this.tagToPreActivate();
    if (!serial) return;
    this.isPreActivating.set(true);
    const headers = { Authorization: `Bearer ${localStorage.getItem('accessToken')}` };
    this.http.post(`${API_BASE_URL}/api/Admin/qr/${encodeURIComponent(serial)}/pre-activate`, { planId: this.selectedPlanIdToPreActivate() }, { headers }).subscribe({
      next: (res: any) => {
        this.isPreActivating.set(false);
        this.showPreActivateModal.set(false);
        if (res.success || res.message) {
          alert(res.message || 'Tag pre-activated successfully!');
          this.loadStats();
        }
      },
      error: (err) => {
        this.isPreActivating.set(false);
        alert('Failed to pre-activate tag. Is it already assigned?');
      }
    });
  }

  apiBaseUrl = API_BASE_URL;
  downloadingTagId = signal<string | null>(null);
  // Server Bulk Export (Option B) Signals
  showExportModal = signal<boolean>(false);
  availableBatches = signal<any[]>([]);
  exportBatchSelection = signal<string>('all_pending');
  exportTagType = signal<string>('all');
  exportLimit = signal<number>(5000);
  exportJob = signal<any | null>(null);
  isExporting = signal<boolean>(false);
  private exportPollTimer: any = null;
  selectedTags = signal<Set<string>>(new Set());
  isBulkDownloading = signal<boolean>(false);

  toggleTagSelection(serial: string) {
    const current = new Set(this.selectedTags());
    if (current.has(serial)) {
      current.delete(serial);
    } else {
      current.add(serial);
    }
    this.selectedTags.set(current);
  }

  toggleAllSelection(event: any) {
    if (event.target.checked) {
      const allSerials = new Set(this.filteredTags().map(t => t.serial));
      this.selectedTags.set(allSerials);
    } else {
      this.selectedTags.set(new Set());
    }
  }

  quickSelectCount = signal<number>(100);

  quickSelectTags() {
    const count = this.quickSelectCount();
    if (count <= 0) return;
    
    const tagsToSelect = this.filteredTags().slice(0, count);
    const newSelection = new Set(tagsToSelect.map(t => t.serial));
    this.selectedTags.set(newSelection);
  }

  markTagsDownloadStatus(serials: string[], isDownloaded: boolean = true) {
    if (!serials || serials.length === 0) return;
    const token = localStorage.getItem('accessToken');
    const headers: any = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    this.http.post<any>(`${API_BASE_URL}/api/Admin/qr/mark-download-status`, { serials, isDownloaded }, { headers }).subscribe({
      next: () => {
        const now = new Date().toISOString();
        this.tags.update(list => list.map(t => {
          if (serials.includes(t.serial)) {
            return {
              ...t,
              isDownloaded,
              downloadedAt: isDownloaded ? now : undefined
            };
          }
          return t;
        }));
      },
      error: (err) => {
        console.error('Failed to update download status on backend', err);
        alert('Warning: Could not save download status to database. Please make sure the backend is running.');
      }
    });
  }

  async bulkDownloadSelectedPdfs() {
    const tagsToDownload = this.filteredTags().filter(t => this.selectedTags().has(t.serial));
    if (tagsToDownload.length === 0) return;

    this.isBulkDownloading.set(true);
    const downloadedBlobs: {tag: AdminTag, blob: Blob}[] = [];

    // Fetch images in concurrent batches of 10 for high speed
    const batchChunkSize = 10;
    for (let i = 0; i < tagsToDownload.length; i += batchChunkSize) {
      const slice = tagsToDownload.slice(i, i + batchChunkSize);
      const chunkPromises = slice.map(tag => 
        new Promise<{tag: AdminTag, blob: Blob} | null>((resolve) => {
          this.http.get(`${API_BASE_URL}/api/v1/qrtags/${encodeURIComponent(tag.serial)}/image`, {
            responseType: 'blob'
          }).subscribe({
            next: (blob: Blob) => {
              if (blob && blob.size > 0 && blob.type.startsWith('image/')) {
                resolve({tag, blob});
              } else {
                resolve(null);
              }
            },
            error: (err) => {
              console.error(`Failed to fetch image for tag ${tag.serial}`, err);
              resolve(null);
            }
          });
        })
      );
      const results = await Promise.all(chunkPromises);
      for (const res of results) {
        if (res) downloadedBlobs.push(res);
      }
    }

    if (downloadedBlobs.length > 0) {
      const tags = downloadedBlobs.map(b => b.tag);
      const blobs = downloadedBlobs.map(b => b.blob);
      await this.qrDecalService.generateBulkPdfWithFrame(tags, blobs);
      const serials = tags.map(t => t.serial);
      const now = new Date().toISOString();
      this.tags.update(list => list.map(t => {
        if (serials.includes(t.serial)) {
          return { ...t, isDownloaded: true, downloadedAt: now };
        }
        return t;
      }));
      this.markTagsDownloadStatus(serials, true);
      this.selectedTags.set(new Set());
    }

    this.isBulkDownloading.set(false);
  }


  openExportModal() {
    this.showExportModal.set(true);
    this.exportJob.set(null);
    this.isExporting.set(false);
    this.loadAvailableBatches();
  }

  closeExportModal() {
    if (this.exportPollTimer) {
      clearInterval(this.exportPollTimer);
      this.exportPollTimer = null;
    }
    this.showExportModal.set(false);
  }

  loadAvailableBatches() {
    this.http.get<any[]>(`${API_BASE_URL}/api/Admin/qr/batches`).subscribe({
      next: (batches) => this.availableBatches.set(batches || []),
      error: (err) => console.error('Failed to load batches', err)
    });
  }

  startServerExport() {
    this.isExporting.set(true);
    const selection = this.exportBatchSelection();

    const payload: any = {
      tagType: this.exportTagType(),
      limit: this.exportLimit(),
      chunkSize: 5000
    };

    if (selection === 'all_pending') {
      payload.downloadStatus = 'not_downloaded';
    } else if (selection === 'selected') {
      payload.specificSerials = Array.from(this.selectedTags());
    } else if (selection === 'all') {
      payload.downloadStatus = 'all';
    } else {
      payload.batchNumber = selection;
    }

    this.http.post<any>(`${API_BASE_URL}/api/Admin/qr/export-batch`, payload).subscribe({
      next: (job) => {
        this.exportJob.set(job);
        this.pollExportJob(job.jobId);
      },
      error: (err) => {
        this.isExporting.set(false);
        alert('Failed to start export job: ' + (err.error?.message || err.message));
      }
    });
  }

  private pollExportJob(jobId: string) {
    if (this.exportPollTimer) clearInterval(this.exportPollTimer);

    this.exportPollTimer = setInterval(() => {
      this.http.get<any>(`${API_BASE_URL}/api/Admin/qr/export-job/${jobId}`).subscribe({
        next: (job) => {
          this.exportJob.set(job);
          if (job.status === 'Completed' || job.status === 'Failed') {
            clearInterval(this.exportPollTimer);
            this.exportPollTimer = null;
            this.isExporting.set(false);

            if (job.status === 'Completed') {
              this.loadTagsInventory();
            }
          }
        },
        error: (err) => {
          clearInterval(this.exportPollTimer);
          this.exportPollTimer = null;
          this.isExporting.set(false);
          console.error('Failed to poll export job status', err);
        }
      });
    }, 1200);
  }

  downloadQrPdf(tag: AdminTag) {
    this.downloadingTagId.set(tag.serial);
    const scanUrl = tag.qrValue || (window.location.origin + '/scan/' + tag.uniqueCode);
    
    // Create a dummy vehicle to pass to QrDecalService
    const dummyVehicle = {
      id: tag.uniqueCode,
      make: tag.plate === 'N/A' ? 'Unassigned' : 'TraffTag',
      model: 'Tag',
      plate: tag.plate === 'N/A' ? 'PENDING' : tag.plate,
      tagId: tag.serial,
      image: ''
    };

    const markAsDownloaded = () => {
      const now = new Date().toISOString();
      this.tags.update(list => list.map(t => {
        if (t.serial === tag.serial) {
          return { ...t, isDownloaded: true, downloadedAt: now };
        }
        return t;
      }));
      this.markTagsDownloadStatus([tag.serial], true);
    };

    this.http.get(`${API_BASE_URL}/api/v1/qrtags/${encodeURIComponent(tag.serial)}/image`, {
      responseType: 'blob'
    }).subscribe({
      next: (blob: Blob) => {
        if (blob && blob.size > 0 && blob.type.startsWith('image/')) {
          this.qrDecalService.generateAndDownloadPdfWithFrame(dummyVehicle, blob, tag.serial)
            .then(() => {
              this.downloadingTagId.set(null);
              markAsDownloaded();
            })
            .catch(() => this.downloadingTagId.set(null));
        } else {
          this.qrDecalService.generateAndDownloadCanvasQr(dummyVehicle, tag.serial, scanUrl)
            .then(() => {
              this.downloadingTagId.set(null);
              markAsDownloaded();
            })
            .catch(() => this.downloadingTagId.set(null));
        }
      },
      error: () => {
        this.qrDecalService.generateAndDownloadCanvasQr(dummyVehicle, tag.serial, scanUrl)
          .then(() => {
            this.downloadingTagId.set(null);
            markAsDownloaded();
          })
          .catch(() => this.downloadingTagId.set(null));
      }
    });
  }

  generateTagsBulk() {
    const qty = Number(this.bulkQuantity());
    const payload = {
      Count: qty,
      BaseUrl: window.location.origin + '/scan/',
      TagType: this.tagType()
    };

    this.http.post<any>(`${API_BASE_URL}/api/Admin/qr/generate`, payload).subscribe({
      next: (res) => {
        // Update total tags count
        this.totalTagsCount.update(val => val + qty);
        this.showGenerateModal.set(false);
        this.loadStats();

        alert(`Successfully generated ${qty} tags for Batch ${res.batchNumber}! You can now download them as PDFs from the inventory list.`);
      },
      error: (err) => {
        console.error('Failed to bulk generate tags', err);
        alert('Failed to generate tags.');
      }
    });
  }

  toggleUserStatus(userId: string) {
    this.users.update(list => {
      return list.map(u => {
        if (u.id === userId) {
          const nextStatus = u.status === 'Active' ? 'Suspended' : ('Active' as const);
          return { ...u, status: nextStatus };
        }
        return u;
      });
    });
  }

  updateTagStatus(serial: string, nextStatus: 'Active' | 'Inactive' | 'Lost/Stolen') {
    this.tags.update(list => {
      return list.map(t => {
        if (t.serial === serial) {
          return { ...t, status: nextStatus };
        }
        return t;
      });
    });
  }

  resolveEnquiry(enqId: string) {
    this.enquiries.update(list =>
      list.map(e => e.id === enqId ? { ...e, status: 'Resolved' } : e)
    );
  }

  // --- Memberships Logic ---
  activePlans = signal<any[]>([]);
  membershipTypes = signal<any[]>([]);
  showPlanModal = signal(false);
  isCreatingPlan = signal(false);
  newPlan = signal<any>({
    name: '',
    price: 0,
    credits: 0,
    validityDays: 30,
    membershipTypeId: 1
  });

  loadPlans() {
    const headers = { Authorization: `Bearer ${localStorage.getItem('accessToken')}` };
    this.http.get<{success: boolean, data: any[]}>(`${API_BASE_URL}/api/v1/memberships/plans/admin`, { headers }).subscribe({
      next: (res) => {
        if (res.success && Array.isArray(res.data)) {
          const sorted = [...res.data].sort((a: any, b: any) => (Number(a.price) || 0) - (Number(b.price) || 0));
          this.activePlans.set(sorted);
        }
      },
      error: (err) => console.error('Failed to load plans', err)
    });
    
    this.http.get<{success: boolean, data: any[]}>(`${API_BASE_URL}/api/v1/memberships/types`, { headers }).subscribe({
      next: (res) => {
        if (res.success) {
          this.membershipTypes.set(res.data);
          if (res.data.length > 0) {
            this.newPlan.update(p => ({ ...p, membershipTypeId: res.data[0].id }));
          }
        }
      },
      error: (err) => console.error('Failed to load membership types', err)
    });
  }

  togglePlanStatus(planId: number) {
    const headers = { Authorization: `Bearer ${localStorage.getItem('accessToken')}` };
    this.http.put(`${API_BASE_URL}/api/v1/memberships/plans/${planId}/toggle-status`, {}, { headers }).subscribe({
      next: (res) => {
        this.loadPlans();
      },
      error: (err) => {
        console.error('Failed to toggle plan status', err);
        alert('Failed to toggle plan status.');
      }
    });
  }

  isEditingPlan = signal(false);

  editPlan(plan: any) {
    this.isEditingPlan.set(true);
    this.newPlan.set({ ...plan });
    this.showPlanModal.set(true);
  }

  savePlan() {
    if (this.isEditingPlan()) {
      this.updatePlan();
    } else {
      this.createPlan();
    }
  }

  updatePlan() {
    this.isCreatingPlan.set(true);
    const headers = { Authorization: `Bearer ${localStorage.getItem('accessToken')}` };
    const plan = this.newPlan();
    this.http.put(`${API_BASE_URL}/api/v1/memberships/plans/${plan.planId}`, plan, { headers }).subscribe({
      next: (res) => {
        this.isCreatingPlan.set(false);
        this.showPlanModal.set(false);
        alert('Plan updated successfully!');
        this.loadPlans();
      },
      error: (err) => {
        this.isCreatingPlan.set(false);
        console.error('Failed to update plan', err);
        alert('Failed to update plan.');
      }
    });
  }

  deletePlan(planId: number) {
    if (!confirm('Are you sure you want to permanently delete this plan?')) return;
    const headers = { Authorization: `Bearer ${localStorage.getItem('accessToken')}` };
    this.http.delete(`${API_BASE_URL}/api/v1/memberships/plans/${planId}`, { headers }).subscribe({
      next: (res) => {
        alert('Plan deleted successfully!');
        this.loadPlans();
      },
      error: (err) => {
        console.error('Failed to delete plan', err);
        alert('Failed to delete plan. It might be in use.');
      }
    });
  }

  openCreateModal() {
    this.isEditingPlan.set(false);
    this.newPlan.set({ name: '', price: 0, credits: 0, membershipTypeId: 1, validityDays: 30 });
    this.showPlanModal.set(true);
  }
  createPlan() {
    this.isCreatingPlan.set(true);
    const headers = { Authorization: `Bearer ${localStorage.getItem('accessToken')}` };
    this.http.post(`${API_BASE_URL}/api/v1/memberships/plans`, this.newPlan(), { headers }).subscribe({
      next: (res) => {
        this.isCreatingPlan.set(false);
        this.showPlanModal.set(false);
        alert('Plan created successfully!');
        this.loadPlans();
      },
      error: (err) => {
        this.isCreatingPlan.set(false);
        console.error('Failed to create plan', err);
        alert('Failed to create plan. Make sure you have Admin rights and the SQL tables exist.');
      }
    });
  }

  loadAgentSettings() {
    this.http.get<any>(`${API_BASE_URL}/api/admin/agent-settings`).subscribe({
      next: (res) => {
        if (res?.success && res?.data) {
          this.agentSettings.set({
            commissionType: res.data.commissionType || 'Percentage',
            commissionValue: res.data.commissionValue || 15,
            customerBonusAlerts: res.data.customerBonusAlerts || 5
          });
        }
      },
      error: (err) => console.error('Failed to load agent settings', err)
    });
  }

  saveAgentSettings() {
    this.isSavingAgentSettings.set(true);
    this.agentSettingsSuccessMsg.set('');
    this.agentSettingsErrorMsg.set('');
    this.http.put<any>(`${API_BASE_URL}/api/admin/agent-settings`, this.agentSettings()).subscribe({
      next: (res) => {
        this.isSavingAgentSettings.set(false);
        this.agentSettingsSuccessMsg.set('Agent referral & commission settings saved successfully!');
        setTimeout(() => this.agentSettingsSuccessMsg.set(''), 4000);
      },
      error: (err) => {
        this.isSavingAgentSettings.set(false);
        this.agentSettingsErrorMsg.set(err?.error?.message || 'Failed to save agent settings.');
      }
    });
  }

  loadAgents() {
    this.isLoadingAgents.set(true);
    this.http.get<any>(`${API_BASE_URL}/api/admin/agents`).subscribe({
      next: (res) => {
        this.isLoadingAgents.set(false);
        if (res?.success && res?.data) {
          this.adminAgents.set(res.data);
        }
      },
      error: (err) => {
        this.isLoadingAgents.set(false);
        console.error('Failed to load agents', err);
      }
    });
  }

  loadCommissions() {
    this.isLoadingCommissions.set(true);
    this.http.get<any>(`${API_BASE_URL}/api/admin/commissions`).subscribe({
      next: (res) => {
        this.isLoadingCommissions.set(false);
        if (res?.success && res?.data) {
          this.adminCommissions.set(res.data);
        }
      },
      error: (err) => {
        this.isLoadingCommissions.set(false);
        console.error('Failed to load commissions', err);
      }
    });
  }

  markCommissionPaid(commissionId: number) {
    if (!confirm('Are you sure you want to mark this commission as Paid?')) return;
    this.markingCommissionId.set(commissionId);
    this.http.post<any>(`${API_BASE_URL}/api/admin/commissions/${commissionId}/mark-paid`, {}).subscribe({
      next: () => {
        this.markingCommissionId.set(null);
        this.loadCommissions();
        this.loadAgents();
      },
      error: (err) => {
        this.markingCommissionId.set(null);
        alert(err?.error?.message || 'Failed to mark commission as paid');
      }
    });
  }
}
