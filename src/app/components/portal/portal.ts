import { Component, OnInit, signal, inject, computed, ViewEncapsulation } from '@angular/core';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { API_BASE_URL } from '../../config/api.config';
import { ModalService } from '../../services/modal.service';
import { QrDecalService } from '../../services/qr-decal.service';
import { VehiclesTabComponent } from './components/vehicles-tab/vehicles-tab.component';
import { QrFleetTabComponent } from './components/qr-fleet-tab/qr-fleet-tab.component';
import { AlertsTabComponent } from './components/alerts-tab/alerts-tab.component';
import { SupportTabComponent } from './components/support-tab/support-tab.component';
import { ProfileTabComponent } from './components/profile-tab/profile-tab.component';
import { VehicleRemindersTabComponent } from './components/vehicle-reminders-tab/vehicle-reminders-tab.component';
import { AddVehicleModalComponent } from './components/add-vehicle-modal/add-vehicle-modal.component';
import { LinkTagModalComponent } from './components/link-tag-modal/link-tag-modal.component';
import { HomesTabComponent } from './components/homes-tab/homes-tab.component';
import { AddHomeModalComponent } from './components/add-home-modal/add-home-modal.component';
import { LinkHomeTagModalComponent } from './components/link-home-tag-modal/link-home-tag-modal.component';
import { PetsTabComponent } from './components/pets-tab/pets-tab.component';
import { AddPetModalComponent } from './components/add-pet-modal/add-pet-modal.component';
import { LinkPetTagModalComponent } from './components/link-pet-tag-modal/link-pet-tag-modal.component';
import { BillingTabComponent } from './components/billing-tab/billing-tab.component';

interface Home {
  id: string;
  name: string;
  address: string;
  qrTagId: string | null;
  serialNumber: string | null;
  isActive: boolean;
}

interface Pet {
  id: string;
  name: string;
  species: string;
  breed: string;
  notes: string;
  qrTagId: string | null;
  serialNumber: string | null;
  isActive: boolean;
}

interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  plate: string;
  color: string;
  vin?: string;
  driverName?: string;
  stateProvince?: string;
  city?: string;
  totalScans: number;
  lastScan: string;
  prefSMS: boolean;
  prefEmail: boolean;
  tagId: string;
  active: boolean;
}

interface QRNotification {
  id: string;
  vehicleId: string;
  timestamp: string;
  category: string;
  icon: string;
  message: string;
  senderPhone?: string;
  read: boolean;
  status: 'Unresolved' | 'Resolved';
}

export interface TagMembershipSummary {
  id: string;
  tagId: string;
  entityName: string;
  entityType: 'vehicle' | 'home' | 'pet' | 'unassigned' | 'all';
  planName: string;
  planStatus: string;
  totalAlerts: number;
  alertsRemaining: number;
  planEndDate: string;
  planDaysLeft: number;
  vehicleId?: string;
  rawMembership?: any;
}

export type PortalTab = 
  | 'dashboard'
  | 'explore-more' 
  | 'coming-soon'
  | 'vehicles' 
  | 'homes'
  | 'pets'
  | 'vehicle-reminders'
  | 'tags' 
  | 'notifications' 
  | 'alerts'
  | 'reports' 
  | 'pay-fine' 
  | 'rules' 
  | 'support'
  | 'finders'
  | 'rewards'
  | 'messages'
  | 'profile' 
  | 'profile-membership'
  | 'profile-vehicle-reminders'
  | 'profile-notifications' 
  | 'profile-password' 
  | 'profile-settings'
  | 'billing';

@Component({
  selector: 'app-portal',
  standalone: true,
  imports: [
      FormsModule,
      RouterLink,
      VehiclesTabComponent,
      QrFleetTabComponent,
      AlertsTabComponent,
      SupportTabComponent,
      ProfileTabComponent,
      VehicleRemindersTabComponent,
      AddVehicleModalComponent,
      LinkTagModalComponent,
      HomesTabComponent,
      AddHomeModalComponent,
      LinkHomeTagModalComponent,
    PetsTabComponent,
    AddPetModalComponent,
    LinkPetTagModalComponent,
      BillingTabComponent
    ],
  templateUrl: './portal.html',
  styleUrl: './portal.css',
  encapsulation: ViewEncapsulation.None
})
export class Portal implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);
  private modalService = inject(ModalService);
  private qrDecalService = inject(QrDecalService);

  // Navigation
  activeTab = signal<PortalTab>('dashboard');
  isMobileSidebarOpen = signal(false);
  visibleMenus = signal<any[]>([
    { menuKey: 'dashboard', displayName: 'DASHBOARD', icon: 'fa-house' },
    { menuKey: 'explore-more', displayName: 'BUY MORE & EXPLORE', icon: 'fa-compass' },
    { menuKey: 'vehicles', displayName: 'MY VEHICLES', icon: 'fa-car' },
    { menuKey: 'homes', displayName: 'MY HAPPY HOME', icon: 'fa-house-chimney' },
    { menuKey: 'pets', displayName: 'MY HAPPY PET TAG', icon: 'fa-paw' },
    { menuKey: 'tags', displayName: 'DOWNLOAD QR TAGS', icon: 'fa-qrcode' },
    { menuKey: 'alerts', displayName: 'ALERTS', icon: 'fa-bell' },
    { menuKey: 'billing', displayName: 'BILLING', icon: 'fa-file-invoice-dollar' },
    { menuKey: 'profile-membership', displayName: 'MEMBERSHIP PLAN', icon: 'fa-crown' },
    { menuKey: 'profile', displayName: 'MY PROFILE', icon: 'fa-user' },
    { menuKey: 'support', displayName: 'HELP & SUPPORT', icon: 'fa-circle-question' }
  ]);

  // Resend OTP variables
  otpResendLoading = signal(false);
  otpResendSuccess = signal(false);

  toggleMobileSidebar() {
    this.isMobileSidebarOpen.update(v => !v);
  }

  // User & Membership Details
  firstName = signal('');
  lastName = signal('');
  userEmail = signal('');

  userName = computed(() => {
    const email = this.userEmail();
    return email ? email.split('@')[0] : 'User';
  });

  userInitials = computed(() => {
    const name = this.userName().toUpperCase();
    return name.substring(0, 2) || 'U';
  });
  phoneNumber = signal('');
  countryCode = signal('');
  profileImage = signal('');
  userRole = signal('Customer');
  membershipType = signal('Free Plan');
  remainingCredits = signal<number>(0);
  activeSince = signal('Jan 15, 2026');
  lastLogin = signal('Jul 16, 2026 19:30');
  referralCode = signal('TT-SARAH-992');
  rewardsBalance = signal(15.00);
  pendingRewards = signal(5.00);
  totalReferrals = signal(3);

  // Membership Plans list from API
  membershipPlans = signal<any[]>([]);

  // Renewal dates and remaining days computed dynamically
  renewalDate = computed(() => {
    return this.membershipType() === 'Free Plan' ? 'N/A' : 'Aug 15, 2026';
  });
  
  remainingDays = computed(() => {
    return this.membershipType() === 'Free Plan' ? 0 : 30;
  });

  // New Dashboard UI Properties
  planStatus = signal('NO PLAN');
  totalAlerts = signal(0);
  alertsRemaining = signal(0);
  planEndDate = signal('N/A');
  planDaysLeft = signal(0);

  vehicles = signal<Vehicle[]>([]);
  homes = signal<Home[]>([]);
  pets = signal<Pet[]>([]);
  showAddPetModal = signal(false);
  showLinkPetTagModal = signal(false);
  isRegisteringPet = signal(false);
  newPetName = signal('');
  newPetSpecies = signal('Dog');
  newPetBreed = signal('');
  newPetNotes = signal('');
  linkPetId = signal('');
  linkPetSerial = signal('');
  rawUserMemberships = signal<any[]>([]);
  
  myQrs = signal<any[]>([]);

  unassignedTags = computed(() => {
    const vehiclesList = this.vehicles();
    const homesList = this.homes();
    const petsList = this.pets();
    // QRs that belong to the user but are not yet assigned to any vehicle, home, or pet
    return this.myQrs()
      .filter((q: any) => 
        !vehiclesList.some(v => v.tagId === q.serialNumber) && 
        !homesList.some(h => h.serialNumber === q.serialNumber) &&
        !petsList.some(p => p.serialNumber === q.serialNumber || (p.qrTagId && String(p.qrTagId) === String(q.qrTagId)))
      )
      .map((q: any) => ({
        id: q.qrTagId,
        tagId: q.serialNumber,
        tagType: q.tagType || 'Vehicle',
        status: q.status || 'Active',
        planName: 'Purchased Tag'
      }));
  });

  // Tag membership context switching
  selectedTagId = signal<string>('ALL');

  tagMembershipList = computed<TagMembershipSummary[]>(() => {
    const vehs = this.vehicles();
      const homes = this.homes();
    const unassigned = this.unassignedTags();
    const memberships = this.rawUserMemberships();
    const defaultPlanName = this.membershipType();
    const defaultCredits = this.remainingCredits();
    const defaultTotal = this.totalAlerts();
    const defaultEndDate = this.planEndDate();
    const defaultDaysLeft = this.planDaysLeft();
    const defaultStatus = this.planStatus();

    const list: TagMembershipSummary[] = [];

    // Helper to safely extract total alert limit
    const getAlertLimit = (m: any): number => {
      if (!m) return defaultTotal || 50;
      const limit = m?.membershipPlan?.alertLimit ?? m?.plan?.alertLimit ?? m?.alertLimit ?? m?.creditsAllowance ?? m?.membershipPlan?.creditsAllowance ?? m?.plan?.creditsAllowance ?? m?.credits ?? m?.totalCredits;
      if (typeof limit === 'number' && limit > 0) return limit;
      const pName = String(m?.planName || m?.membershipPlan?.name || m?.plan?.name || '').toLowerCase();
      if (pName.includes('yearly') || pName.includes('annual') || pName.includes('pro') || pName.includes('premium')) return 50;
      return defaultTotal || 50;
    };

    // Helper to find best matching membership for a tag/vehicle
    const findBestMembership = (tagId?: string, vehicleId?: string, fallbackIndex?: number): any => {
      if (!memberships || memberships.length === 0) return null;

      // 1. Try exact match by tagId or serialNumber
      if (tagId && tagId !== 'Not Assigned') {
        const exactTagMatch = memberships.find((m: any) => 
          (m.qrTagId && String(m.qrTagId) === String(tagId)) || 
          (m.qrTagSerialNumber && String(m.qrTagSerialNumber) === String(tagId))
        );
        if (exactTagMatch) return exactTagMatch;
      }

      // 2. Try exact match by vehicleId
      if (vehicleId) {
        const exactVehMatch = memberships.find((m: any) => 
          m.vehicleId && String(m.vehicleId) === String(vehicleId)
        );
        if (exactVehMatch) return exactVehMatch;
      }

      // 3. No exact match found, do NOT fallback to other memberships
      return null;
    };

    // Helper to safely extract remaining alert credits
    const getRemainingAlerts = (m: any, isTagAssigned: boolean, totalLimit: number): number => {
      const explicitRem = m?.remainingCredits ?? m?.remainingAlerts ?? m?.availableCredits;
      if (typeof explicitRem === 'number' && !isNaN(explicitRem)) {
        return Math.max(0, explicitRem);
      }

      const isActive = m?.status === 'Active' || m?.isActive || (m?.planName && !m?.planName.toLowerCase().includes('free'));
      if (isActive) {
        return totalLimit || (defaultCredits > 0 ? defaultCredits : 50);
      }

      if (isTagAssigned) {
        return defaultCredits > 0 ? defaultCredits : (this.alertsRemaining() > 0 ? this.alertsRemaining() : totalLimit);
      }

      if (defaultCredits > 0) return defaultCredits;
      if (this.alertsRemaining() > 0) return this.alertsRemaining();

      return totalLimit || 15;
    };

    // Match vehicles with assigned tags or memberships
    vehs.forEach((v, index) => {
      const isAssigned = v.tagId && v.tagId !== 'Not Assigned';
      const m = isAssigned ? findBestMembership(v.tagId, v.id, index) : null;
      
      const planName = m?.planName || m?.membershipPlan?.name || m?.plan?.name || (isAssigned ? 'No Active Plan' : 'No Tag Linked');
      const total = m ? getAlertLimit(m) : 0;
      const remaining = m ? getRemainingAlerts(m, true, total) : 0;
      const endDate = m?.endDate ? new Date(String(m.endDate).replace(' ', 'T')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
      const status = m ? (m.status || (m.isActive ? 'ACTIVE' : 'ACTIVE')) : (isAssigned ? 'INACTIVE' : 'UNLINKED');

      list.push({
        id: isAssigned ? v.tagId : `veh-${v.id}`,
        tagId: v.tagId || 'Not Assigned',
        entityName: `${v.make} ${v.model} (${v.plate})`,
        entityType: 'vehicle',
        planName: planName,
        planStatus: status,
        totalAlerts: total,
        alertsRemaining: remaining,
        planEndDate: endDate,
        planDaysLeft: m ? defaultDaysLeft : 0,
        vehicleId: v.id,
        rawMembership: m
      });
    });

        homes.forEach((h, index) => {
      const isAssigned = h.qrTagId && h.qrTagId !== 'Not Assigned';
      const m = isAssigned ? findBestMembership(String(h.qrTagId), undefined, index) : null;
      const planName = m?.planName || m?.membershipPlan?.name || m?.plan?.name || (isAssigned ? 'No Active Plan' : 'No Tag Linked');
      const total = m ? getAlertLimit(m) : 0;
      const remaining = m ? getRemainingAlerts(m, true, total) : 0;
      const endDate = m?.endDate ? new Date(String(m.endDate).replace(' ', 'T')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
      const status = m ? (m.status || (m.isActive ? 'ACTIVE' : 'ACTIVE')) : (isAssigned ? 'INACTIVE' : 'UNLINKED');

      list.push({
        id: isAssigned ? String(h.qrTagId) : "home-",
        tagId: isAssigned ? String(h.qrTagId) : 'Not Assigned',
        entityName: h.name || 'Home',
        entityType: 'home',
        planName: planName,
        planStatus: status,
        totalAlerts: total,
        alertsRemaining: remaining,
        planEndDate: endDate,
        planDaysLeft: m ? defaultDaysLeft : 0,
        rawMembership: m
      });
    });

    const pets = this.pets();
    pets.forEach((p, index) => {
      const isAssigned = p.serialNumber && p.serialNumber !== 'Not Assigned';
      const m = isAssigned ? findBestMembership(String(p.serialNumber), undefined, index) : null;
      const planName = m?.planName || m?.membershipPlan?.name || m?.plan?.name || (isAssigned ? 'No Active Plan' : 'No Tag Linked');
      const total = m ? getAlertLimit(m) : 0;
      const remaining = m ? getRemainingAlerts(m, true, total) : 0;
      const endDate = m?.endDate ? new Date(String(m.endDate).replace(' ', 'T')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
      const status = m ? (m.status || (m.isActive ? 'ACTIVE' : 'ACTIVE')) : (isAssigned ? 'INACTIVE' : 'UNLINKED');

      list.push({
        id: isAssigned ? String(p.serialNumber) : `pet-${p.id}`,
        tagId: isAssigned ? String(p.serialNumber) : 'Not Assigned',
        entityName: p.name ? `${p.name} (${p.species || 'Pet'})` : 'Pet',
        entityType: 'pet',
        planName: planName,
        planStatus: status,
        totalAlerts: total,
        alertsRemaining: remaining,
        planEndDate: endDate,
        planDaysLeft: m ? defaultDaysLeft : 0,
        rawMembership: m
      });
    });

    // Add unassigned tags
    unassigned.forEach((u, index) => {
      const m = findBestMembership(u.tagId, undefined, index);
      const planName = m?.planName || m?.membershipPlan?.name || u.planName || 'Purchased Tag (Yearly)';
      const total = getAlertLimit(m);
      const remaining = getRemainingAlerts(m, true, total);
      const label = u.tagType === 'Pet' ? `Unassigned Pet Tag (${u.tagId})` : (u.tagType === 'Home' ? `Unassigned Home Tag (${u.tagId})` : `Unassigned Tag (${u.tagId})`);

      list.push({
        id: u.tagId,
        tagId: u.tagId,
        entityName: label,
        entityType: u.tagType === 'Pet' ? 'pet' : (u.tagType === 'Home' ? 'home' : 'unassigned'),
        planName: planName,
        planStatus: u.status?.toUpperCase() || 'ACTIVE',
        totalAlerts: total,
        alertsRemaining: remaining,
        planEndDate: defaultEndDate,
        planDaysLeft: defaultDaysLeft,
        rawMembership: m
      });
    });


    // Add standalone active user memberships that are not yet linked to a vehicle or tag in list
    memberships.forEach((m: any, idx: number) => {
      const alreadyLinked = list.some(item => 
        item.rawMembership === m || 
        (m.qrTagId && item.tagId === m.qrTagId) || 
        (m.serialNumber && item.tagId === m.serialNumber) || 
        (m.vehicleId && item.vehicleId === String(m.vehicleId))
      );
      if (!alreadyLinked && (m.status === 'Active' || m.isActive || m.planName)) {
        const pName = m?.planName || m?.membershipPlan?.name || m?.plan?.name || 'Active Membership Plan';
        const total = getAlertLimit(m);
        const remaining = getRemainingAlerts(m, true, total);
        const endDate = m?.endDate ? new Date(String(m.endDate).replace(' ', 'T')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : defaultEndDate;

        list.push({
          id: `membership-${m.userMembershipId || m.id || idx}`,
          tagId: m.qrTagId || m.serialNumber || 'Unlinked Plan',
          entityName: `${pName} (${m.status || 'ACTIVE'})`,
          entityType: 'unassigned',
          planName: pName,
          planStatus: (m.status || 'ACTIVE').toUpperCase(),
          totalAlerts: total,
          alertsRemaining: remaining,
          planEndDate: endDate,
          planDaysLeft: defaultDaysLeft,
          rawMembership: m
        });
      }
    });

    return list;
  });


  allTagsSummary = computed<TagMembershipSummary>(() => {
    const tags = this.tagMembershipList();
    const totalRem = tags.reduce((acc, t) => acc + (t.alertsRemaining || 0), 0);
    const totalLimit = tags.reduce((acc, t) => acc + (t.totalAlerts || 0), 0);
    const hasTags = tags.length > 0;
    
    return {
      id: 'ALL',
      tagId: hasTags ? 'ALL' : 'N/A',
      entityName: hasTags ? 'All Tags Combined' : 'No Vehicle or Tag Linked',
      entityType: 'all',
      planName: hasTags ? `${tags.length} Active Tag${tags.length > 1 ? 's' : ''}` : (this.membershipType() && this.membershipType() !== 'Free Plan' ? this.membershipType() : 'No Active Plan'),
      planStatus: hasTags ? 'ACTIVE' : (this.remainingCredits() > 0 ? 'ACTIVE' : 'NO PLAN'),
      totalAlerts: hasTags ? (totalLimit || 50) : (this.totalAlerts() > 0 ? this.totalAlerts() : 0),
      alertsRemaining: hasTags ? totalRem : this.remainingCredits(),
      planEndDate: hasTags ? this.planEndDate() : (this.remainingCredits() > 0 ? this.planEndDate() : 'N/A'),
      planDaysLeft: hasTags ? this.planDaysLeft() : (this.remainingCredits() > 0 ? this.planDaysLeft() : 0)
    };
  });

  activeDashboardScope = computed<TagMembershipSummary>(() => {
    const selectedId = this.selectedTagId();
    if (selectedId === 'ALL') {
      return this.allTagsSummary();
    }
    const found = this.tagMembershipList().find(t => t.id === selectedId);
    return found || this.allTagsSummary();
  });

  selectDashboardTag(tagId: string) {
    this.selectedTagId.set(tagId);
  }

  reminders = computed(() => {
    const endStr = this.activeDashboardScope().planEndDate || this.planEndDate();
    let endDate = new Date(endStr);
    if (isNaN(endDate.getTime())) {
      endDate = new Date();
      endDate.setDate(endDate.getDate() + 30);
    }
    
    const formatDate = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    
    const d7 = new Date(endDate); d7.setDate(d7.getDate() - 7);
    const d3 = new Date(endDate); d3.setDate(d3.getDate() - 3);
    const d1 = new Date(endDate); d1.setDate(d1.getDate() - 1);
    
    return [
      { title: '7 days before', desc: `You will receive a reminder on ${formatDate(d7)}`, status: 'PENDING', iconClass: 'bg-yellow-light text-yellow-500', icon: 'fa-regular fa-calendar-days', disabled: false },
      { title: '3 days before', desc: `You will receive a reminder on ${formatDate(d3)}`, status: 'PENDING', iconClass: 'bg-orange-light text-orange-500', icon: 'fa-regular fa-calendar-days', disabled: false },
      { title: '1 day before', desc: `You will receive a reminder on ${formatDate(d1)}`, status: 'PENDING', iconClass: 'bg-red-light text-red-500', icon: 'fa-regular fa-calendar-days', disabled: false },
      { title: 'Plan ends', desc: `You will receive a final notice on ${formatDate(endDate)}`, status: 'PENDING', iconClass: 'bg-red text-white', icon: 'fa-solid fa-circle-exclamation', disabled: false },
      { title: 'Alerts expired', desc: 'You will be notified if your plan is not renewed', status: 'N/A', iconClass: 'bg-gray text-gray-500', icon: 'fa-regular fa-bell', disabled: true }
    ];
  });

  // Tag counters
  activeTagsCount = computed(() => this.vehicles().filter(v => v.tagId && v.tagId !== 'Not Assigned' && v.active).length + this.unassignedTags().length);
  inactiveTagsCount = computed(() => this.vehicles().filter(v => !v.tagId || v.tagId === 'Not Assigned' || !v.active).length);


  // Notifications List
  notifications = signal<QRNotification[]>([]);

  // Unread Alert Count
  unreadCount = computed(() => this.notifications().filter(n => !n.read).length);

  // Search & Filters for Alerts
  searchQuery = signal('');
  filterVehicle = signal('all');
  filterCategory = signal('all');
  filterStatus = signal('all');

  filteredNotifications = computed(() => {
    const query = this.searchQuery().toLowerCase();
    const vehId = this.filterVehicle();
    const cat = this.filterCategory();
    const status = this.filterStatus();

    return this.notifications().filter(n => {
      const matchesSearch = !query || 
        n.category.toLowerCase().includes(query) || 
        n.message.toLowerCase().includes(query);

      const matchesVehicle = vehId === 'all' || n.vehicleId === vehId;
      const matchesCat = cat === 'all' || n.category === cat;
      const matchesStatus = status === 'all' ||
        (status === 'read' && n.read) ||
        (status === 'unread' && !n.read) ||
        (status === 'resolved' && n.status === 'Resolved') ||
        (status === 'unresolved' && n.status === 'Unresolved');

      return matchesSearch && matchesVehicle && matchesCat && matchesStatus;
    });
  });

  // Support Ticketing Module
  supportTickets = signal([
    { id: 'TKT-8902', subject: 'Sticker peeling off due to rain', category: 'Hardware Decals', status: 'In Progress', priority: 'Medium', date: '2026-07-15', rated: false },
    { id: 'TKT-8201', subject: 'Referral credit not showing on rewards', category: 'Billing & Referral', status: 'Resolved', priority: 'High', date: '2026-07-11', rated: true, rating: 5 }
  ]);

  showSubmitTicketModal = signal(false);
  newTicketSubject = signal('');
  newTicketCategory = signal('General Support');
  newTicketPriority = signal('Medium');
  newTicketMessage = signal('');

  // Modals
  showAddVehicleModal = signal(false);
  isRegisteringVehicle = signal(false);
  showAddHomeModal = signal(false);
  isRegisteringHome = signal(false);
  showLinkTagModal = signal(false);
  showLinkHomeTagModal = signal(false);
  showUpgradeModal = signal(false);
  pendingPlanId = signal<number | null>(null);
  showPlanDisclaimerModal = signal(false);
  planDisclaimerAccepted = signal(false);
  legalConsentsAccepted = signal(false);
  showDeleteAccountModal = signal(false);
  isDeletingAccount = signal(false);

  // Agent Referral in Checkout
  referralAgentCode = signal('');
  appliedAgent = signal<{ agentCode: string; nickname: string; bonusAlerts: number } | null>(null);
  agentCodeError = signal('');
  isValidatingAgent = signal(false);

  // Form Fields
  newMake = signal('');
  newModel = signal('');
  newYear = signal(2025);
  newPlate = signal('');
  newColor = signal('');
  newTagId = signal('');
  newStateProvince = signal('');
  newCity = signal('');
  newVin = signal('');
  newDriverName = signal('');
  
  newHomeName = signal('');

  linkSerial = signal('');
  linkVehicleId = signal('');
  linkHomeId = signal('');
  isLinkingTag = signal(false);
  
  userMembershipId = signal<number | null>(null);
  generatedTagId = signal<number | null>(null);
  qrImageBase64 = signal<string | null>(null);

  // Color Presets Database
  colorPresets = [
    { name: 'Pearl White', value: 'Pearl White', hex: '#ffffff' },
    { name: 'Solid Black', value: 'Solid Black', hex: '#0f172a' },
    { name: 'Steel Gray', value: 'Steel Gray', hex: '#64748b' },
    { name: 'Deep Blue', value: 'Deep Blue', hex: '#1e3a8a' },
    { name: 'Crimson Red', value: 'Crimson Red', hex: '#991b1b' },
    { name: 'Forest Green', value: 'Forest Green', hex: '#064e3b' }
  ];

  isCustomColorSelected = computed(() => {
    const val = this.newColor();
    if (!val) return false;
    return !this.colorPresets.some(c => c.value === val);
  });

  newColorHex = computed(() => {
    const val = this.newColor();
    if (val && val.startsWith('#')) return val;
    const preset = this.colorPresets.find(c => c.value === val);
    return preset ? preset.hex : '#3b82f6';
  });

  onCustomColorPickerChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input && input.value) {
      this.newColor.set(input.value);
    }
  }

  // Make/Model Database Dropdowns (Fetched from NHTSA API)
  makes: { id: string; name: string }[] = [];
  currentModels: { id: string; name: string }[] = [];

  selectedMakeId = signal('');
  selectedModelId = signal('');

  loadMakes() {
    this.http.get<any>(`${API_BASE_URL}/api/v1/vehicles/makes`)
      .subscribe({
        next: (res) => {
          if (res && res.data) {
            this.makes = res.data.map((item: any) => ({
              id: item.makeId.toString(),
              name: item.name
            })).sort((a: any, b: any) => a.name.localeCompare(b.name));
          }
        },
        error: (err) => console.error('Error loading makes:', err)
      });
  }

  onMakeChange(makeId: string) {
    this.selectedMakeId.set(makeId);
    this.selectedModelId.set('');
    this.newMake.set('');
    this.newModel.set('');
    this.currentModels = [];

    const makeObj = this.makes.find(m => m.id === makeId);
    if (makeObj) {
      this.newMake.set(makeObj.name);
      
      this.currentModels = [{ id: '', name: 'Loading models...' }];
      this.http.get<any>(`${API_BASE_URL}/api/v1/vehicles/models/${makeId}`)
        .subscribe({
          next: (res) => {
            if (res && res.data) {
              this.currentModels = res.data.map((item: any) => ({
                id: item.modelId.toString(),
                name: item.name
              })).sort((a: any, b: any) => a.name.localeCompare(b.name));
            } else {
              this.currentModels = [];
            }
          },
          error: (err) => {
            console.error('Error loading models:', err);
            this.currentModels = [];
          }
        });
    }
  }

  getModelsForSelectedMake() {
    return this.currentModels;
  }

  // Location Database Dropdowns (US only)
  usStates: any[] = [];
  usCities = signal<any[]>([]);

  async loadStates() {
    if (this.usStates.length === 0) {
      const { State } = await import('country-state-city');
      this.usStates = State.getStatesOfCountry('US');
    }
  }

  async onStateChange(stateCode: string) {
    this.newStateProvince.set(stateCode);
    this.newCity.set('');
    if (stateCode) {
      const { City } = await import('country-state-city');
      this.usCities.set(City.getCitiesOfState('US', stateCode));
    } else {
      this.usCities.set([]);
    }
  }

  loadVehicles() {
    this.http.get<any>(`${API_BASE_URL}/api/v1/vehicles`)
      .subscribe({
        next: (res) => {
          if (res?.success && res?.data?.data) {
            const list = res.data.data.map((item: any) => this.mapApiVehicle(item));
            this.vehicles.set(list);
          }
        },
        error: (err) => {
          console.error('Error loading vehicles:', err);
          if (err?.status === 401) {
            this.logout();
          }
        }
      });
  }

  loadHomes() {
    this.http.get<any>(`${API_BASE_URL}/api/v1/homes`)
      .subscribe({
        next: (res) => {
          if (res?.success && res?.data) {
            const list = res.data.map((item: any) => ({
              id: item.homeId.toString(),
              name: item.name,
              address: item.address,
              qrTagId: item.qrTagId ? item.qrTagId.toString() : null,
              serialNumber: item.serialNumber,
              isActive: item.isActive
            }));
            this.homes.set(list);
          }
        },
        error: (err) => {
          console.error('Error loading homes:', err);
        }
      });
  }

  mapApiVehicle(apiV: any): Vehicle {
    const vehId = apiV.vehicleId.toString();
    
    // Vehicles start as Unassigned unless explicitly linked by user
    const effectiveTagId = apiV.activeQrTag || 'Not Assigned';
    const isAssigned = effectiveTagId !== 'Not Assigned';

    return {
      id: vehId,
      make: apiV.make || 'Unknown',
      model: apiV.model || 'Unknown',
      year: apiV.year || 2025,
      plate: apiV.licensePlate || 'Unknown',
      color: apiV.color || 'Unknown',
      stateProvince: apiV.state || apiV.stateProvince || 'California',
      city: apiV.city || '',
      vin: apiV.vin || '',
      driverName: apiV.driverName || apiV.driverName || this.userName(),
      totalScans: apiV.totalScans || 0,
      lastScan: apiV.lastScan || 'Never',
      prefSMS: apiV.receiveSMS ?? true,
      prefEmail: apiV.receiveEmail ?? true,
      tagId: effectiveTagId,
      active: isAssigned && (apiV.status === 'Active')
    };
  }

  loadNotifications() {
    this.http.get<any>(`${API_BASE_URL}/api/v1/notifications`)
      .subscribe({
        next: (res) => {
          if (res?.success && res?.data?.data) {
            const list = res.data.data.map((item: any) => this.mapApiNotification(item));
            this.notifications.set(list);
          } else if (res?.success && Array.isArray(res?.data)) {
            const list = res.data.map((item: any) => this.mapApiNotification(item));
            this.notifications.set(list);
          }
        },
        error: (err) => {
          console.error('Error loading notifications:', err);
          if (err?.status === 401) {
            this.logout();
          }
        }
      });
  }

  loadMyQrs() {
    this.http.get<any>(`${API_BASE_URL}/api/v1/qrtags/my-qrs`)
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res?.data)) {
            const activeQrs = res.data.filter((q: any) => q.status !== 'Deactivated' && q.status !== 'Inactive' && q.status !== 'Canceled');
            this.myQrs.set(activeQrs);
          }
        },
        error: (err) => console.error('Error loading My QRs:', err)
      });
  }

  getCategoryIcon(category: string): string {
    switch (category) {
      case 'Headlights Left On': return 'fa-solid fa-lightbulb';
      case 'Parking Obstruction': return 'fa-solid fa-square-parking';
      case 'Window Rolled Down': return 'fa-solid fa-window-maximize';
      case 'Flat Tire': return 'fa-solid fa-car-burst';
      case 'Emergency / Towing': return 'fa-solid fa-circle-exclamation';
      default: return 'fa-solid fa-bell';
    }
  }

  mapApiNotification(apiN: any): QRNotification {
    return {
      id: (apiN.notificationId || apiN.id || Math.random().toString()).toString(),
      vehicleId: (apiN.vehicleId || '').toString(),
      timestamp: (apiN.createdOn || apiN.createdAt) ? new Date(String(apiN.createdOn || apiN.createdAt).replace(' ', 'T')).toLocaleString() : apiN.timestamp || 'Just now',
      category: apiN.category || 'General Alert',
      icon: this.getCategoryIcon(apiN.category),
      message: apiN.message || '',
      senderPhone: apiN.finderContact || apiN.senderPhone || '',
      read: apiN.readStatus ?? apiN.isRead ?? apiN.read ?? false,
      status: (apiN.deliveryStatus || apiN.status) === 'Resolved' ? 'Resolved' : 'Unresolved'
    };
  }

  getScanUrl(tagId: string): string {
    return `${window.location.origin}/scan/${tagId}`;
  }

  fetchMenus() {
    this.http.get<any[]>(`${API_BASE_URL}/api/Menu`).subscribe({
      next: (menus) => {
        if (menus && menus.length > 0) {
          this.visibleMenus.set(menus);
        }
      },
      error: (err) => console.error('Failed to load menus', err)
    });
  }

  ngOnInit() {
    this.fetchMenus();
    this.route.paramMap.subscribe(params => {
      const sub = params.get('subpage');
      const validTabs = ['dashboard', 'explore-more', 'coming-soon', 'vehicles', 'homes', 'pets', 'vehicle-reminders', 'tags', 'notifications', 'alerts', 'reports', 'pay-fine', 'rules', 'support', 'finders', 'rewards', 'messages', 'profile', 'profile-membership', 'profile-vehicle-reminders', 'profile-notifications', 'profile-password', 'profile-settings', 'billing'];
      
      if (sub && validTabs.includes(sub)) {
        this.activeTab.set(sub as any);
      } else {
        this.router.navigate(['/portal', 'dashboard'], { replaceUrl: true });
      }
    });

    this.route.queryParamMap.subscribe(params => {
      const paymentStatus = params.get('payment');
      const sessionId = params.get('session_id');

      if (paymentStatus === 'success') {
        if (sessionId) {
          this.http.post<any>(`${API_BASE_URL}/api/v1/payments/verify-session`, { sessionId })
            .subscribe({
              next: () => {
                this.modalService.showSuccess(
                  'Payment Successful',
                  'Thank you for upgrading! Your membership is now active.'
                ).then(() => {
                  const pending = localStorage.getItem('pendingAction');
                  if (pending) {
                    localStorage.removeItem('pendingAction');
                    try {
                      const action = JSON.parse(pending);
                      if (action.action === 'generateNewQrTag') {
                        setTimeout(() => this.generateNewQrTag(action.vehicleId), 500);
                      }
                    } catch (e) {}
                  }
                  
                  const pendingQr = localStorage.getItem('pendingQrCode');
                  if (pendingQr) {
                    setTimeout(() => {
                      this.http.post<any>(`${API_BASE_URL}/api/v1/qrtags/claim/${pendingQr}`, {}).subscribe({
                        next: () => {
                          this.modalService.showSuccess('QR Claimed', 'Your QR code is now active and assigned to you.');
                          localStorage.removeItem('pendingQrCode');
                          this.selectTab('tags');
                        }
                      });
                    }, 500);
                  }
                });
                this.loadUserMemberships();
                this.router.navigate([], {
                  queryParams: { payment: null, session_id: null },
                  queryParamsHandling: 'merge',
                  replaceUrl: true
                });
              },
              error: () => {
                this.modalService.showError('Payment Verification Failed', 'We could not verify your payment immediately. It may take a few minutes.');
                this.router.navigate([], {
                  queryParams: { payment: null, session_id: null },
                  queryParamsHandling: 'merge',
                  replaceUrl: true
                });
              }
            });
        } else {
          this.modalService.showSuccess(
            'Payment Successful',
            'Thank you for upgrading! Your membership is now active.'
          );
          this.router.navigate([], {
            queryParams: { payment: null },
            queryParamsHandling: 'merge',
            replaceUrl: true
          });
        }
      } else if (paymentStatus === 'cancelled') {
        this.modalService.showWarning(
          'Payment Cancelled',
          'Checkout was cancelled. You can try again when you are ready.'
        );
        this.router.navigate([], {
          queryParams: { payment: null, session_id: null },
          queryParamsHandling: 'merge',
          replaceUrl: true
        });
      }
    });

    // Set user details dynamically from active token payload
    const token = localStorage.getItem('accessToken');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.firstName.set(payload.given_name || '');
        this.lastName.set(payload.family_name || '');
        this.userEmail.set(payload.email || 'arvindverma630635@gmail.com');
      } catch (e) {
        this.firstName.set('ARVIND');
        this.lastName.set('VERMA');
        this.userEmail.set('arvindverma630635@gmail.com');
      }
      this.loadMakes();
      this.loadVehicles();
      this.loadHomes();
      this.loadPets();
      this.loadProfile();
      this.loadUserMemberships();
      this.loadNotifications();
      this.loadMembershipPlans();
      this.loadMyQrs();

      const pendingQr = localStorage.getItem('pendingQrCode');
      if (pendingQr) {
        // If we just came in with a pending QR, redirect to membership tab
        // Or if they already have an active membership, try to claim it directly.
        // For simplicity, we just route to profile-membership and let them upgrade/claim.
        // A robust solution would call the API to check membership and claim automatically.
        setTimeout(() => {
          this.http.post<any>(`${API_BASE_URL}/api/v1/qrtags/claim/${pendingQr}`, {}).subscribe({
            next: (res) => {
              this.modalService.showSuccess('QR Claimed', 'The scanned QR code has been successfully assigned to your account.');
              localStorage.removeItem('pendingQrCode');
              this.selectTab('tags');
            },
            error: (err) => {
              if (err?.error?.message?.includes('membership')) {
                this.modalService.showWarning('Membership Required', 'Please purchase a membership to activate this QR tag.');
                this.selectTab('profile-membership');
              } else if (err?.error?.message?.includes('already')) {
                this.modalService.showWarning('Already Claimed', 'This QR tag is already claimed.');
                localStorage.removeItem('pendingQrCode');
              } else {
                this.modalService.showError('Claim Failed', 'Could not claim the QR tag. Please try again from the tags menu.');
              }
            }
          });
        }, 1000);
      }
    }
  }

  hasActivePlan(planId: number): boolean {
    return this.rawUserMemberships().some((m: any) => m.planId === planId && (m.status === 'Active' || m.isActive));
  }

  selectTab(tab: PortalTab) {
    this.activeTab.set(tab);
    this.isMobileSidebarOpen.set(false);
    this.router.navigate(['/portal', tab]);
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

  hasActivePaidMembership = computed<boolean>(() => {
    const mType = this.membershipType().toLowerCase();
    if (mType && !mType.includes('free') && !mType.includes('n/a')) return true;
    
    const memberships = this.rawUserMemberships();
    return memberships.some((m: any) => {
      const status = (m.status || '').toString().toLowerCase();
      const isActive = status === 'active' || m.isActive === true;
      const pName = (m.planName || m.membershipPlan?.name || m.plan?.name || m.name || '').toString().toLowerCase();
      return isActive && (pName.includes('year') || pName.includes('pro') || pName.includes('prem') || pName.includes('annual') || (!pName.includes('free') && pName.length > 0));
    });
  });

  addVehicle() {
    if (this.isRegisteringVehicle()) return;
    if (!this.selectedMakeId() || !this.selectedModelId()) return;
    
    // Free membership plan vehicle limit check (Enforce max 2 vehicles ONLY IF user has no active paid/yearly membership)
    const isPaidUser = this.hasActivePaidMembership();
    if (!isPaidUser && this.vehicles().length >= 2) {
      this.closeAddVehicle();
      this.modalService.confirm({
        title: 'Vehicle Limit Reached',
        message: 'Your current Free Plan allows a maximum of 2 registered vehicles. Would you like to view our membership plans to add more vehicles?',
        confirmText: 'View Plans',
        cancelText: 'Cancel',
        type: 'warning'
      }).then(confirmed => {
        if (confirmed) {
          this.selectTab('profile-membership');
        }
      });
      return;
    }

    const makeObj = this.makes.find(m => String(m.id) === String(this.selectedMakeId()));
    const modelObj = this.getModelsForSelectedMake().find(m => String(m.id) === String(this.selectedModelId()));

    const makeStr = makeObj ? makeObj.name : this.selectedMakeId();
    const modelStr = modelObj ? modelObj.name : this.selectedModelId();

    const makeIdNum = parseInt(this.selectedMakeId(), 10);
    const modelIdNum = parseInt(this.selectedModelId(), 10);

    const body = {
      makeId: !isNaN(makeIdNum) ? makeIdNum : 1,
      modelId: !isNaN(modelIdNum) ? modelIdNum : 1,
      make: makeStr,
      model: modelStr,
      year: this.newYear() || 2025,
      vin: '', // Hidden field
      licensePlate: 'N/A', // Hidden field, default to N/A
      color: this.newColor() || 'Unknown',
      state: 'N/A', // Hidden field
      city: '', // Hidden field
      driverName: this.userName(), // Hidden field, default to userName
      nickName: `${makeStr} ${modelStr}`.trim()
    };

    this.isRegisteringVehicle.set(true);
    this.http.post<any>(`${API_BASE_URL}/api/v1/vehicles`, body)
      .subscribe({
        next: (res) => {
          this.isRegisteringVehicle.set(false);
          this.loadVehicles();
          this.closeAddVehicle();
          this.modalService.showSuccess('Vehicle Registered', 'New vehicle has been successfully added to your protection registry.');
        },
        error: (err) => {
          this.isRegisteringVehicle.set(false);
          this.loadVehicles();
          const rawErr = err?.error?.message || err?.error?.Message || (typeof err?.error === 'string' ? err.error : '');
          
          if (rawErr.includes('VEH003') || rawErr.includes('Limit Reached')) {
            this.closeAddVehicle();
            this.modalService.confirm({
              title: 'Vehicle Limit Reached',
              message: 'You have reached the maximum number of vehicles allowed on your current plan. Would you like to view our membership plans to register more vehicles?',
              confirmText: 'View Plans',
              cancelText: 'Cancel',
              type: 'warning'
            }).then(confirmed => {
              if (confirmed) {
                this.selectTab('profile-membership');
              }
            });
          } else {
            this.modalService.showError('Registration Failed', rawErr || 'Error occurred while registering vehicle.');
          }
        }
      });
  }

  openAddHome() {
    this.newHomeName.set('');
    this.showAddHomeModal.set(true);
    this.loadStates();
  }

  closeAddHome() {
    this.showAddHomeModal.set(false);
  }

  addHome() {
    if (!this.newHomeName() || this.isRegisteringHome()) return;
    
    this.isRegisteringHome.set(true);
    this.http.post<any>(`${API_BASE_URL}/api/v1/homes`, {
      name: this.newHomeName(),
      address: ""
    }).subscribe({
      next: (res) => {
        this.isRegisteringHome.set(false);
        this.loadHomes();
        this.closeAddHome();
        this.modalService.showSuccess('Home Added', 'Your home has been successfully added.');
      },
      error: (err) => {
        this.isRegisteringHome.set(false);
        console.error(err);
          const rawErr = err?.error?.message || err?.message;
          this.modalService.showError('Registration Failed', rawErr || 'Error occurred while adding home.');
      }
    });
  }

  openLinkHomeTag(homeId: string) {
    this.linkHomeId.set(homeId);
    this.linkSerial.set('');
    this.showLinkHomeTagModal.set(true);
  }

  closeLinkHomeTag() {
    this.showLinkHomeTagModal.set(false);
  }

  linkHomeTagSubmit() {
    if (!this.linkSerial() || !this.linkHomeId()) {
      this.modalService.showWarning('Validation', 'Please enter a Sticker Serial / QR Code and select a home.');
      return;
    }

    const tagObj = this.myQrs().find(q => q.serialNumber === this.linkSerial());
    if (!tagObj) {
      this.modalService.showError('Invalid Tag', 'Could not find a valid tag with this serial number.');
      return;
    }
    const tagId = tagObj.qrTagId;

    this.isLinkingTag.set(true);
    this.http.post<any>(`${API_BASE_URL}/api/v1/homes/assign-tag`, {
      homeId: parseInt(this.linkHomeId(), 10),
      qrTagId: parseInt(tagId, 10)
    }).subscribe({
      next: () => {
        this.isLinkingTag.set(false);
        this.loadHomes();
        this.loadMyQrs();
        this.closeLinkHomeTag();
        this.modalService.showSuccess('Tag Linked', 'QR Tag successfully assigned to your home.');
      },
      error: (err) => {
        this.isLinkingTag.set(false);
        this.modalService.showError('Linking Failed', 'Failed to link QR Tag. It may already be linked.');
      }
    });
  }

  async deleteHome(id: string) {
    const confirmed = await this.modalService.confirm({
      title: 'Remove Home',
      message: 'Are you sure you want to remove this home?',
      confirmText: 'Delete Home',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (confirmed) {
      this.http.delete<any>(`${API_BASE_URL}/api/v1/homes/${id}`)
        .subscribe({
          next: () => {
            this.loadHomes();
            this.modalService.showSuccess('Home Removed', 'The home has been successfully deleted.');
          },
          error: () => this.modalService.showError('Deletion Failed', 'Failed to remove home.')
        });
    }
  }

  toggleHomeActive(event: {id: string, active: boolean}) {
    this.http.put<any>(`${API_BASE_URL}/api/v1/homes/${event.id}/toggle-active`, { active: event.active })
      .subscribe({
        next: () => {
          this.loadHomes();
        },
        error: () => this.modalService.showError('Update Failed', 'Failed to update active status.')
      });
  }

  async deleteVehicle(id: string) {
    const confirmed = await this.modalService.confirm({
      title: 'Remove Vehicle',
      message: 'Are you sure you want to remove this vehicle from your registry? Any linked QR tags will be unassigned.',
      confirmText: 'Delete Vehicle',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (confirmed) {
      this.http.delete<any>(`${API_BASE_URL}/api/v1/vehicles/${id}`)
        .subscribe({
          next: () => {
            this.loadVehicles();
            this.modalService.showSuccess('Vehicle Removed', 'The vehicle has been successfully deleted from your registry.');
          },
          error: (err) => {
            this.modalService.showError('Deletion Failed', err?.error?.message || 'Error occurred while deleting vehicle.');
          }
        });
    }
  }

  async deleteQrTag(identifier: string) {
    if (!identifier || identifier === 'Not Assigned') return;

    const confirmed = await this.modalService.confirm({
      title: 'Delete & Deactivate QR Tag',
      message: `Are you sure you want to delete QR Tag (${identifier})? Deleting it will deactivate the tag, unlink it from any vehicle, and remove it permanently from your dashboard.`,
      confirmText: 'Yes, Delete QR',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (confirmed) {
      this.http.delete<any>(`${API_BASE_URL}/api/v1/qrtags/${encodeURIComponent(identifier)}`)
        .subscribe({
          next: () => {
            this.loadVehicles();
            this.loadMyQrs();
            this.loadUserMemberships();
            this.modalService.showSuccess('QR Tag Deactivated', `QR Tag (${identifier}) has been deactivated and removed from your dashboard.`);
          },
          error: (err) => {
            this.modalService.showError('Deletion Failed', err?.error?.message || 'Error occurred while deleting QR tag.');
          }
        });
    }
  }

  toggleVehicleActive(id: string) {
    const v = this.vehicles().find(item => item.id === id);
    if (!v) return;

    // Toggle preferences for SMS/Email notifications
    const body = {
      receiveSMS: !v.prefSMS,
      receiveEmail: !v.prefEmail,
      receivePush: true,
      silentHoursStart: null,
      silentHoursEnd: null
    };

    this.http.put<any>(`${API_BASE_URL}/api/v1/vehicles/${id}/preferences`, body)
      .subscribe({
        next: () => {
          this.loadVehicles();
        },
        error: (err) => {
          console.error('Error updating vehicle preferences:', err);
        }
      });
  }

  linkTag() {
    if (this.isLinkingTag()) return;
    if (!this.linkSerial() || !this.linkVehicleId()) return;

    this.isLinkingTag.set(true);

    const serialStr = this.linkSerial().trim();
    const vehicleIdStr = this.linkVehicleId();
    const vehicleIdNum = parseInt(vehicleIdStr, 10);
    
    const assignTagToVehicle = (resolvedTagId: number) => {
      const assignBody = { vehicleId: vehicleIdNum };
      this.http.post<any>(`${API_BASE_URL}/api/v1/qrtags/${resolvedTagId}/assign`, assignBody)
        .subscribe({
          next: (res) => {
            this.isLinkingTag.set(false);
            this.loadVehicles();
            this.loadUserMemberships();
            this.closeLinkTag();
            this.modalService.showSuccess('QR Tag Linked', `QR Sticker Tag (${serialStr}) assigned and activated successfully.`);
          },
          error: (err) => {
            this.isLinkingTag.set(false);
            console.error('API /qrtags/{id}/assign failed:', err);
            this.modalService.showError('Assignment Failed', err?.error?.message || 'Failed to link QR tag to vehicle. Please try again.');
          }
        });
    };

    // Fast-path: if the tag is already in our unassigned tags list, we already know its database ID!
    // And because it was generated via the system, it's already Active. We can skip activation!
    const existingTag = this.unassignedTags().find(t => t.tagId === serialStr);
    if (existingTag && existingTag.id) {
      assignTagToVehicle(existingTag.id);
      return;
    }

    // Fallback: If it's a completely new physical tag not in the system yet, activate it first
    const activateBody = {
      serialNumber: serialStr,
      activationCode: ''
    };

    this.http.post<any>(`${API_BASE_URL}/api/v1/qrtags/activate`, activateBody)
      .subscribe({
        next: (actRes) => {
          const resolvedTagId = (typeof actRes?.data === 'number' ? actRes.data : null) || actRes?.qrTagId || actRes?.id || actRes?.data?.qrTagId || actRes?.data?.id || this.generatedTagId();
          if (resolvedTagId) {
            assignTagToVehicle(resolvedTagId);
          } else {
            const match = serialStr.match(/\d+$/);
            const fallbackId = match ? parseInt(match[0], 10) : 1;
            assignTagToVehicle(fallbackId);
          }
        },
        error: (err) => {
          console.warn('API /qrtags/activate info:', err);
          let tagId = this.generatedTagId();
          if (!tagId) {
            const match = serialStr.match(/\d+$/);
            tagId = match ? parseInt(match[0], 10) : 1;
          }
          assignTagToVehicle(tagId);
        }
      });
  }

  // Alerts logic
  markAsRead(notifId: string) {
    this.notifications.update(list => {
      return list.map(n => n.id === notifId ? { ...n, read: true } : n);
    });
  }

  markAllAsRead() {
    this.notifications.update(list => list.map(n => ({ ...n, read: true })));
    this.modalService.showSuccess('Alerts Updated', 'All notifications have been marked as read.');
  }

  clearNotificationFilters() {
    this.searchQuery.set('');
    this.filterVehicle.set('all');
    this.filterCategory.set('all');
    this.filterStatus.set('all');
  }

  simulateTestNotification() {
    const firstVeh = this.vehicles()[0];
    const vehName = firstVeh ? `${firstVeh.make} ${firstVeh.model}` : 'Toyota Fortuner';
    const vehId = firstVeh ? firstVeh.id : '1';
    const serialno = (firstVeh && firstVeh.tagId && firstVeh.tagId !== 'Not Assigned') ? firstVeh.tagId : 'TT-718204';

    const sendPayload = {
      serialno: serialno,
      category: 'Headlights Left On',
      message: `Friendly alert: The headlights on your ${vehName} appear to be turned on in the parking area.`,
      findercontact: '+1 (555) 234-5678',
      lattitute: '37.7749',
      longitute: '-122.4194'
    };

    this.http.post<any>(`${API_BASE_URL}/api/v1/notifications/send`, sendPayload)
      .subscribe({
        next: (res) => {
          this.loadNotifications();
          this.modalService.showSuccess('Test Alert Dispatched', `Security alert sent via API for ${vehName}.`);
        },
        error: (err) => {
          console.warn('API /notifications/send dispatch fallback:', err);
          const testNotif: QRNotification = {
            id: 'TEST-' + Math.floor(Math.random() * 9000 + 1000),
            vehicleId: vehId,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', Today',
            category: 'Headlights Left On',
            icon: 'fa-solid fa-lightbulb',
            message: sendPayload.message,
            senderPhone: sendPayload.findercontact,
            read: false,
            status: 'Unresolved'
          };
          this.notifications.update(list => [testNotif, ...list]);
          this.modalService.showSuccess('Test Alert Dispatched', `Simulated alert generated for ${vehName}.`);
        }
      });
  }

  getVehicleName(vehId: string): string {
    const v = this.vehicles().find(item => item.id.toString() === vehId.toString());
    return v ? `${v.make} ${v.model} (${v.plate})` : 'Registered Vehicle';
  }

  toggleResolve(notifId: string) {
    this.notifications.update(list => {
      return list.map(n => {
        if (n.id === notifId) {
          const nextStatus = n.status === 'Resolved' ? 'Unresolved' : ('Resolved' as const);
          return { ...n, status: nextStatus, read: true };
        }
        return n;
      });
    });
  }

  // Support Ticket logic
  submitTicket() {
    if (!this.newTicketSubject() || !this.newTicketMessage()) return;

    const newT = {
      id: 'TKT-' + Math.floor(Math.random() * 9000 + 1000),
      subject: this.newTicketSubject(),
      category: this.newTicketCategory(),
      status: 'Open',
      priority: this.newTicketPriority(),
      date: new Date().toISOString().split('T')[0],
      rated: false
    };

    this.supportTickets.update(list => [newT, ...list]);
    this.closeSubmitTicket();
  }

  rateTicket(ticketId: string, stars: number) {
    this.supportTickets.update(list =>
      list.map(t => t.id === ticketId ? { ...t, rated: true, rating: stars } : t)
    );
  }

    upgradePlan(planId: number) {
    this.pendingPlanId.set(planId);
    this.showPlanDisclaimerModal.set(true);
  }

  closePlanDisclaimer() {
    this.showPlanDisclaimerModal.set(false);
    this.planDisclaimerAccepted.set(false);
    this.legalConsentsAccepted.set(false);
    this.pendingPlanId.set(null);
  }

  validateAgentCode() {
    const code = this.referralAgentCode().trim().toUpperCase();
    if (!code) {
      this.agentCodeError.set('Please enter an Agent ID');
      return;
    }
    this.isValidatingAgent.set(true);
    this.agentCodeError.set('');
    this.http.get<any>(`${API_BASE_URL}/api/v1/agents/validate/${encodeURIComponent(code)}`).subscribe({
      next: (res) => {
        this.isValidatingAgent.set(false);
        const isValid = res?.valid === true || res?.success === true;
        const d = res?.data || res;
        const matchedCode = d?.agentCode || res?.agentCode;
        if (isValid && matchedCode) {
          const matchedNickname = d?.nickname || d?.agentNickname || res?.nickname || res?.agentNickname || 'TraffTag Agent';
          const matchedBonus = d?.bonusAlerts ?? res?.bonusAlerts ?? 5;
          this.appliedAgent.set({
            agentCode: matchedCode,
            nickname: matchedNickname,
            bonusAlerts: matchedBonus
          });
          this.agentCodeError.set('');
        } else {
          this.appliedAgent.set(null);
          this.agentCodeError.set(res?.message || 'Invalid Agent ID');
        }
      },
      error: (err) => {
        this.isValidatingAgent.set(false);
        this.appliedAgent.set(null);
        this.agentCodeError.set(err?.error?.message || 'Invalid or inactive Agent ID.');
      }
    });
  }

  clearAgentCode() {
    this.referralAgentCode.set('');
    this.appliedAgent.set(null);
    this.agentCodeError.set('');
  }

  proceedWithUpgrade() {
    if (!this.planDisclaimerAccepted() || !this.legalConsentsAccepted()) {
      this.modalService.showError('Required', 'You must agree to the Service Disclaimers to proceed.');
      return;
    }

    const planId = this.pendingPlanId();
    if (!planId) return;

    const payload = {
      checkoutType: 'Membership',
      planId: planId,
      agentCode: this.appliedAgent()?.agentCode || (this.referralAgentCode().trim() ? this.referralAgentCode().trim() : null),
      serviceDisclaimersAccepted: this.planDisclaimerAccepted(),
      legalConsentsAccepted: this.legalConsentsAccepted(),
      successUrl: `${window.location.origin}/portal/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${window.location.origin}/portal/dashboard?payment=cancelled`
    };

    this.http.post<any>(`${API_BASE_URL}/api/v1/payments/checkout`, payload)
      .subscribe({
        next: (res) => {
          this.showUpgradeModal.set(false);
          this.closePlanDisclaimer();
          const checkoutUrl = typeof res === 'string' ? res : (res?.url || res?.data?.url || res?.data);
          if (checkoutUrl) {
            window.location.href = checkoutUrl;
          } else {
            this.modalService.showError('Payment Error', 'Failed to retrieve Stripe Checkout session URL.');
          }
        },
        error: (err) => {
          console.error('Error creating checkout session:', err);
          this.modalService.showError('Payment Error', err?.error?.message || 'Could not initiate payment process.');
        }
      });
  }

  // Modals operations
  openAddVehicle() { 
    this.showAddVehicleModal.set(true); 
    this.loadStates();
  }
  closeAddVehicle() {
    this.showAddVehicleModal.set(false);
    this.selectedMakeId.set('');
    this.selectedModelId.set('');
    this.newMake.set('');
    this.newModel.set('');
    this.newPlate.set('');
    this.newColor.set('');
    this.newTagId.set('');
    this.newStateProvince.set('');
    this.newCity.set('');
    this.newVin.set('');
    this.newDriverName.set('');
  }

  openLinkTag(vehicleId?: string) {
    if (vehicleId) {
      this.linkVehicleId.set(vehicleId);
    }
    this.showLinkTagModal.set(true);
  }
  closeLinkTag() {
    this.showLinkTagModal.set(false);
    this.linkSerial.set('');
    this.linkVehicleId.set('');
    this.qrImageBase64.set(null);
    this.generatedTagId.set(null);
  }

  openUpgrade() { this.showUpgradeModal.set(true); }
  closeUpgrade() { this.showUpgradeModal.set(false);
          this.closePlanDisclaimer(); }

  openSubmitTicket() { this.showSubmitTicketModal.set(true); }
  closeSubmitTicket() {
    this.showSubmitTicketModal.set(false);
    this.newTicketSubject.set('');
    this.newTicketCategory.set('General Support');
    this.newTicketPriority.set('Medium');
    this.newTicketMessage.set('');
  }

  // Profile Edit & Password State
  isEditingProfile = signal(false);
  editFirstName = signal('');
  editLastName = signal('');
  editPhoneNumber = signal('');
  editCountryCode = signal('');

  currentPassword = signal('');
  newPassword = signal('');
  isUpdatingPassword = signal(false);
  passwordUpdateMessage = signal('');
  passwordUpdateError = signal('');

  loadProfile() {
    this.http.get<any>(`${API_BASE_URL}/api/v1/profile`)
      .subscribe({
        next: (res) => {
          if (res?.success && res?.data) {
            const d = res.data;
            this.firstName.set(d.firstName || '');
            this.lastName.set(d.lastName || '');
            this.userEmail.set(d.email || '');
            this.phoneNumber.set(d.phoneNumber || '');
            this.countryCode.set(d.countryCode || '');
            this.profileImage.set(d.profileImage || '');
            this.userRole.set(d.role || 'Customer');
            this.membershipType.set(d.activeMembership || 'Free Plan');
            
            // Extract membership ID if available
            if (d.userMembershipId || d.activeMembershipId || d.membershipId) {
              this.userMembershipId.set(d.userMembershipId || d.activeMembershipId || d.membershipId);
            }
          }
        },
        error: (err) => {
          console.error('Error loading profile:', err);
          if (err?.status === 401) {
            this.logout();
          }
        }
      });
  }

  loadUserMemberships() {
    this.http.get<any>(`${API_BASE_URL}/api/v1/user-memberships`)
      .subscribe({
        next: (res) => {
          const list = Array.isArray(res) ? res : (res?.data || res?.data?.data || (res?.success && res?.data ? res.data : []));
          let items = Array.isArray(list) ? list : (res?.data ? [res.data] : []);
          
          // Filter out explicitly inactive/deactivated memberships
          items = items.filter((m: any) => m.status !== 'Inactive' && m.status !== 'Deactivated' && m.status !== 'Canceled');

          if (items.length > 0) {
            // Prioritize an active paid/yearly membership over Free Plan
            const activePaid = items.find((m: any) => (m.status === 'Active' || m.isActive) && (m.planName || m.name || '').toString().toLowerCase().includes('year')) 
                        || items.find((m: any) => (m.status === 'Active' || m.isActive) && !(m.planName || m.name || '').toString().toLowerCase().includes('free'));
            const active = activePaid 
                        || items.find((m: any) => (m.status === 'Active' || m.isActive) && !m.qrTagId) 
                        || items.find((m: any) => (m.status === 'Active' || m.isActive)) 
                        || items[0];
            if (active) {
              this.userMembershipId.set(active.userMembershipId);
              const planName = active.planName || active.membershipPlan?.name || active.plan?.name || active.name;
              if (planName) {
                this.membershipType.set(planName);
              }
              if (active.remainingCredits !== undefined) {
                this.remainingCredits.set(active.remainingCredits);
              }
              
              // Dynamic dashboard fields
              this.planStatus.set(active.status || (active.isActive ? 'ACTIVE' : 'INACTIVE') || 'ACTIVE');
              
              const planNameStr = planName || '';
              const limit = active.membershipPlan?.alertLimit || active.plan?.alertLimit || active.alertLimit || 
                            active.membershipPlan?.creditsAllowance || active.plan?.creditsAllowance || active.creditsAllowance ||
                            (planNameStr.toLowerCase().includes('basic') ? 10 : 50);
              this.totalAlerts.set(limit);
              this.alertsRemaining.set(active.remainingCredits !== undefined ? active.remainingCredits : (active.remainingAlerts !== undefined ? active.remainingAlerts : limit));
              
              if (active.endDate) {
                  const end = new Date(String(active.endDate).replace(' ', 'T'));
                  this.planEndDate.set(end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
                  const diffTime = Math.max(0, end.getTime() - new Date().getTime());
                  this.planDaysLeft.set(Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
              } else {
                  // Fallback if no end date
                  const mockEnd = new Date();
                  mockEnd.setDate(mockEnd.getDate() + 30);
                  this.planEndDate.set(mockEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
                  this.planDaysLeft.set(30);
              }
            }
          }

          this.rawUserMemberships.set(items);
        },
        error: (err) => {
          console.warn('Could not fetch user memberships from /api/v1/user-memberships:', err);
        }
      });
  }

  loadMembershipPlans(planType?: string) {
    const url = planType
      ? `${API_BASE_URL}/api/v1/memberships/plans?planType=${encodeURIComponent(planType)}`
      : `${API_BASE_URL}/api/v1/memberships/plans`;
    this.http.get<any>(url)
      .subscribe({
        next: (res) => {
          let plans: any[] = [];
          if (res?.success && Array.isArray(res.data)) {
            plans = res.data;
          } else if (Array.isArray(res)) {
            plans = res;
          }
          // Sort plans in ascending order based on price (lower amount first)
          plans.sort((a: any, b: any) => (Number(a.price) || 0) - (Number(b.price) || 0));
          this.membershipPlans.set(plans);
        },
        error: (err) => {
          console.error('Error loading membership plans:', err);
        }
      });
  }

  getPlanFeatures(plan: any): string[] {
    const features: string[] = [];
    
    if (plan.membershipTypeName) {
      features.push(`${plan.membershipTypeName} Notifications`);
    } else {
      features.push(`Standard Notifications`);
    }
    
    if (plan.credits !== undefined && plan.credits !== null) {
      features.push(`${plan.credits} Alerts per Month`);
      features.push('1 Tag');
    }

    if (plan.validityDays !== undefined && plan.validityDays !== null) {
      features.push(`${plan.validityDays} Days Validity Period`);
    }

    if (features.length === 0) {
      return ['Active Vehicle Protection', 'Alert scan notification'];
    }
    
    return features;
  }

  redirectToBillingPortal() {
    const payload = {
      returnUrl: `${window.location.origin}/portal/profile`
    };

    this.http.post<any>(`${API_BASE_URL}/api/v1/payments/portal`, payload)
      .subscribe({
        next: (res) => {
          const portalUrl = typeof res === 'string' ? res : (res?.url || res?.data?.url || res?.data);
          if (portalUrl) {
            window.location.href = portalUrl;
          } else {
            this.modalService.showError('Billing Portal Error', 'Failed to retrieve Stripe Customer Portal session URL.');
          }
        },
        error: (err) => {
          console.error('Error redirecting to billing portal:', err);
          this.modalService.showError('Billing Portal Error', err?.error?.message || 'Could not initiate Stripe Customer Portal.');
        }
      });
  }

  startEditingProfile() {
    this.editFirstName.set(this.firstName());
    this.editLastName.set(this.lastName());
    this.editPhoneNumber.set(this.phoneNumber());
    this.editCountryCode.set(this.countryCode());
    this.isEditingProfile.set(true);
  }

  cancelEditingProfile() {
    this.isEditingProfile.set(false);
  }

  saveProfile() {
    const body = {
      firstName: this.editFirstName(),
      lastName: this.editLastName(),
      phoneNumber: this.editPhoneNumber(),
      countryCode: this.editCountryCode() || 'US',
      profileImage: this.profileImage() || null
    };

    this.http.put<any>(`${API_BASE_URL}/api/v1/profile`, body)
      .subscribe({
        next: (res) => {
          if (res?.success) {
            this.firstName.set(this.editFirstName());
            this.lastName.set(this.editLastName());
            this.phoneNumber.set(this.editPhoneNumber());
            this.countryCode.set(this.editCountryCode());
            this.modalService.showSuccess('Profile Updated', 'Your account details have been successfully updated.');
          } else {
            this.modalService.showError('Update Failed', res?.message || 'Failed to update profile.');
          }
        },
        error: (err) => {
          this.modalService.showError('Update Failed', err?.error?.message || 'Error occurred while updating profile.');
        }
      });
  }

  updatePassword() {
    if (this.isUpdatingPassword()) return;
    if (!this.currentPassword() || !this.newPassword()) {
      this.passwordUpdateError.set('Please fill out all password fields.');
      return;
    }


    this.isUpdatingPassword.set(true);
    this.passwordUpdateMessage.set('');
    this.passwordUpdateError.set('');

    const body = {
      currentPassword: this.currentPassword(),
      newPassword: this.newPassword()
    };

    this.http.put<any>(`${API_BASE_URL}/api/v1/profile/password`, body)
      .subscribe({
        next: (res) => {
          this.isUpdatingPassword.set(false);
          if (res?.success) {
            this.passwordUpdateMessage.set('Password updated successfully!');
            this.currentPassword.set('');
            this.newPassword.set('');
          } else {
            this.passwordUpdateError.set(res?.message || 'Failed to update password.');
          }
        },
        error: (err) => {
          this.isUpdatingPassword.set(false);
          this.passwordUpdateError.set(err?.error?.message || 'Failed to update password.');
        }
      });
  }

  // Account Deletion Modal handling
  openDeleteAccountModal() {
    this.showDeleteAccountModal.set(true);
  }

  closeDeleteAccountModal() {
    this.showDeleteAccountModal.set(false);
  }

  executeDeleteAccount() {
    this.isDeletingAccount.set(true);
    this.http.delete(`${API_BASE_URL}/api/v1/profile/account`)
      .subscribe({
        next: () => {
          this.isDeletingAccount.set(false);
          this.closeDeleteAccountModal();
          this.logout();
        },
        error: (err) => {
          console.error('Failed to delete account', err);
          this.isDeletingAccount.set(false);
          this.modalService.showError('Account Deletion Failed', 'Could not delete your account at this time.');
        }
      });
  }

  logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('otpEmail');
    this.router.navigate(['/login']);
  }

  downloadingVehicleId = signal<string | null>(null);

  generateNewQrTag(vehicleId?: string) {
    const memId = this.userMembershipId();
    if (!memId) {
      this.modalService.confirm({
        title: 'Active Membership Required',
        message: 'You need an active membership plan to generate a new QR Tag. Would you like to view our plans now?',
        confirmText: 'View Plans',
        cancelText: 'Cancel',
        type: 'info'
      }).then(confirmed => {
        if (confirmed) {
          localStorage.setItem('pendingAction', JSON.stringify({ action: 'generateNewQrTag', vehicleId: vehicleId || null }));
          this.showUpgradeModal.set(true);
        }
      });
      return;
    }

    const payload = {
      userMembershipId: memId
    };

    this.http.post<any>(`${API_BASE_URL}/api/v1/qrtags/generate`, payload)
      .subscribe({
        next: (res) => {
          let serialNumber = `TT-${Math.floor(10000000 + Math.random() * 90000000)}`;
          let qrImage = '';
          let resolvedTagId: number | null = null;
          
          if (res?.data) {
            const d = res.data;
            serialNumber = d.serialNumber || serialNumber;
            qrImage = d.qrImageBase64 || '';
            resolvedTagId = d.qrTagId || null;
          } else if (res?.serialNumber) {
            serialNumber = res.serialNumber;
            qrImage = res.qrImageBase64 || '';
            resolvedTagId = res.qrTagId || null;
          }

          this.linkSerial.set(serialNumber);
          if (resolvedTagId) {
            this.generatedTagId.set(resolvedTagId);
          }
          if (qrImage) {
            this.qrImageBase64.set(qrImage);
          }
          if (vehicleId) {
            this.linkVehicleId.set(vehicleId);
          }
          
          this.loadUserMemberships();
          this.showLinkTagModal.set(true);

          this.modalService.showSuccess(
            'QR Tag Generated',
            `New QR Tag (${serialNumber}) generated successfully via API! Select a vehicle below to assign and activate.`
          );
        },
        error: (err) => {
          console.warn('API /qrtags/generate attempt:', err);
          const errorMsg = err?.error?.message || 'Could not generate QR tag. Ensure your membership is active.';
          
          if (errorMsg.includes('already been used')) {
            this.modalService.confirm({
              title: 'Plan Limit Reached',
              message: 'Your current membership has already been used to generate a QR Tag. Would you like to view our plans to get another one?',
              confirmText: 'View Plans',
              cancelText: 'Cancel',
              type: 'warning'
            }).then(confirmed => {
              if (confirmed) {
                localStorage.setItem('pendingAction', JSON.stringify({ action: 'generateNewQrTag', vehicleId: vehicleId || null }));
                this.showUpgradeModal.set(true);
              }
            });
          } else {
            this.modalService.showError('QR Tag Generation Failed', errorMsg);
          }
        }
      });
  }

  downloadQrCode(veh: Vehicle) {
    if (!veh.tagId || veh.tagId === 'Not Assigned') {
      this.modalService.showWarning(
        'Tag Assignment Required',
        `Vehicle "${veh.make} ${veh.model}" (${veh.plate}) does not have an assigned QR Tag yet. Please assign a QR Tag to this vehicle first before downloading.`
      );
      return;
    }

    const tagId = veh.tagId;
    const scanUrl = this.getScanUrl(tagId);
    this.downloadingVehicleId.set(veh.id);

    // Fetch image from API endpoint
    this.http.get(`${API_BASE_URL}/api/v1/qrtags/${encodeURIComponent(tagId)}/image`, {
      responseType: 'blob'
    }).subscribe({
      next: (blob: Blob) => {
        if (blob && blob.size > 0 && blob.type.startsWith('image/')) {
          // Generate PDF with the backend image instead of direct PNG download
          this.qrDecalService.generateAndDownloadPdfWithFrame(veh, blob, tagId)
            .then(() => this.downloadingVehicleId.set(null))
            .catch(() => this.downloadingVehicleId.set(null));
        } else {
          this.qrDecalService.generateAndDownloadCanvasQr(veh, tagId, scanUrl)
            .then(() => this.downloadingVehicleId.set(null));
        }
      },
      error: () => {
        // Fallback: Generate high-res branded decal PNG via QrDecalService
        this.qrDecalService.generateAndDownloadCanvasQr(veh, tagId, scanUrl)
          .then(() => this.downloadingVehicleId.set(null));
      }
    });
  }

    getPlanNameForTag(tagId?: string, vehicleId?: string): string {
    const memberships = this.rawUserMemberships();
    if (!memberships || memberships.length === 0) return 'No Active Plan';
    
    let m = null;
    
    if (tagId && tagId !== 'Not Assigned') {
      m = memberships.find((m: any) => 
        (m.qrTagId && String(m.qrTagId) === String(tagId)) || 
        (m.qrTagSerialNumber && String(m.qrTagSerialNumber) === String(tagId))
      );
    }
    
    if (!m && vehicleId) {
      m = memberships.find((m: any) => m.vehicleId && String(m.vehicleId) === String(vehicleId));
    }
    
    if (!m) return 'No Active Plan';
    
    return m?.planName || m?.membershipPlan?.name || m?.plan?.name || 'No Active Plan';
  }

  loadPets() {
    this.http.get<any>(`${API_BASE_URL}/api/v1/pets`)
      .subscribe({
        next: (res) => {
          if (res?.success && res?.data) {
            const list = res.data.map((item: any) => ({
              id: item.petId.toString(),
              name: item.name,
              species: item.species || 'Dog',
              breed: item.breed || '',
              notes: item.notes || '',
              qrTagId: item.qrTagId ? item.qrTagId.toString() : null,
              serialNumber: item.serialNumber,
              isActive: item.isActive
            }));
            this.pets.set(list);
          }
        },
        error: (err) => {
          console.error('Error loading pets:', err);
        }
      });
  }

  openAddPet() {
    this.newPetName.set('');
    this.newPetSpecies.set('Dog');
    this.newPetBreed.set('');
    this.newPetNotes.set('');
    this.showAddPetModal.set(true);
  }

  closeAddPet() {
    this.showAddPetModal.set(false);
  }

  addPet() {
    if (this.isRegisteringPet()) return;

    if (!this.newPetName().trim()) {
      this.modalService.showWarning('Required Field', 'Please enter a name for your pet.');
      return;
    }

    this.isRegisteringPet.set(true);
    this.http.post<any>(`${API_BASE_URL}/api/v1/pets`, {
      name: this.newPetName().trim(),
      species: this.newPetSpecies(),
      breed: this.newPetBreed().trim(),
      notes: this.newPetNotes().trim()
    }).subscribe({
      next: () => {
        this.isRegisteringPet.set(false);
        this.loadPets();
        this.closeAddPet();
        this.modalService.showSuccess('Pet Registered', 'Your pet has been successfully registered.');
      },
      error: (err) => {
        this.isRegisteringPet.set(false);
        this.modalService.showError('Registration Failed', err?.error?.message || 'Could not register pet.');
      }
    });
  }

  openLinkPetTag(petIdOrPrefixed: string) {
    const rawId = petIdOrPrefixed.startsWith('pet-') ? petIdOrPrefixed.substring(4) : petIdOrPrefixed;
    this.linkPetId.set(rawId);
    this.linkPetSerial.set('');
    this.showLinkPetTagModal.set(true);
  }

  closeLinkPetTag() {
    this.showLinkPetTagModal.set(false);
  }

  linkPetTagSubmit() {
    if (!this.linkPetSerial().trim() || !this.linkPetId()) {
      this.modalService.showWarning('Required', 'Please choose a pet and select or enter a tag serial.');
      return;
    }

    const serial = this.linkPetSerial().trim();
    const petId = parseInt(this.linkPetId(), 10);
    const existingTag = this.unassignedTags().find(t => t.tagId === serial) || this.myQrs().find((q: any) => q.serialNumber === serial);
    const resolvedTagId = existingTag?.id || existingTag?.qrTagId;

    if (!resolvedTagId) {
      this.modalService.showError('Tag Not Found', 'Could not locate this QR tag in your account.');
      return;
    }

    this.isLinkingTag.set(true);
    this.http.post<any>(`${API_BASE_URL}/api/v1/pets/assign-tag`, {
      petId: petId,
      qrTagId: resolvedTagId
    }).subscribe({
      next: () => {
        this.isLinkingTag.set(false);
        this.loadPets();
        this.loadMyQrs();
        this.closeLinkPetTag();
        this.modalService.showSuccess('Tag Linked', 'My Happy Pet Tag successfully linked to your pet.');
      },
      error: (err) => {
        this.isLinkingTag.set(false);
        this.modalService.showError('Linking Failed', err?.error?.message || 'Could not link QR tag to pet.');
      }
    });
  }

  async deletePet(id: string) {
    const confirmed = await this.modalService.confirm({
      title: 'Remove Pet',
      message: 'Are you sure you want to remove this pet? Any linked QR tag will be unlinked.',
      confirmText: 'Delete Pet',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (confirmed) {
      this.http.delete<any>(`${API_BASE_URL}/api/v1/pets/${id}`)
        .subscribe({
          next: () => {
            this.loadPets();
            this.loadMyQrs();
            this.modalService.showSuccess('Pet Removed', 'The pet has been successfully removed.');
          },
          error: () => this.modalService.showError('Deletion Failed', 'Failed to remove pet.')
        });
    }
  }

  togglePetActive(event: {id: string, active: boolean}) {
    this.http.put<any>(`${API_BASE_URL}/api/v1/pets/${event.id}/toggle-active`, { active: event.active })
      .subscribe({
        next: () => {
          this.loadPets();
        },
        error: () => this.modalService.showError('Update Failed', 'Failed to update pet active status.')
      });
  }

  downloadPetQrCode(pet: any) {
    if (!pet.serialNumber || pet.serialNumber === 'Not Assigned') {
      this.modalService.showWarning(
        'Tag Assignment Required',
        `Pet "${pet.name}" does not have an assigned QR Tag yet. Please assign a QR Tag first before downloading.`
      );
      return;
    }

    const tagId = pet.serialNumber || pet.qrTagId;
    const scanUrl = this.getScanUrl(tagId);
    this.downloadingVehicleId.set('pet-' + pet.id);

    const pseudoVeh: any = {
      id: pet.id,
      make: pet.name,
      model: pet.species || 'Pet',
      plate: 'N/A'
    };

    this.http.get(`${API_BASE_URL}/api/v1/qrtags/${encodeURIComponent(tagId)}/image`, {
      responseType: 'blob'
    }).subscribe({
      next: (blob: Blob) => {
        if (blob && blob.size > 0 && blob.type.startsWith('image/')) {
          this.qrDecalService.generateAndDownloadPdfWithFrame(pseudoVeh, blob, tagId)
            .then(() => this.downloadingVehicleId.set(null))
            .catch(() => this.downloadingVehicleId.set(null));
        } else {
          this.qrDecalService.generateAndDownloadCanvasQr(pseudoVeh, tagId, scanUrl)
            .then(() => this.downloadingVehicleId.set(null));
        }
      },
      error: () => {
        this.qrDecalService.generateAndDownloadCanvasQr(pseudoVeh, tagId, scanUrl)
          .then(() => this.downloadingVehicleId.set(null));
      }
    });
  }

  downloadHomeQrCode(home: any) {
    if (!home.serialNumber || home.serialNumber === 'Not Assigned') {
      this.modalService.showWarning(
        'Tag Assignment Required',
        `Home "${home.name}" does not have an assigned QR Tag yet. Please assign a QR Tag first before downloading.`
      );
      return;
    }

    const tagId = home.serialNumber || home.qrTagId;
    const scanUrl = this.getScanUrl(tagId);
    this.downloadingVehicleId.set("home-" + home.id);

    const pseudoVeh: any = {
      id: home.id,
      make: home.name,
      model: "Home",
      plate: "N/A"
    };

    // Fetch image from API endpoint
    this.http.get(`${API_BASE_URL}/api/v1/qrtags/${encodeURIComponent(tagId)}/image`, {
      responseType: 'blob'
    }).subscribe({
      next: (blob: Blob) => {
        if (blob && blob.size > 0 && blob.type.startsWith('image/')) {
          this.qrDecalService.generateAndDownloadPdfWithFrame(pseudoVeh, blob, tagId)
            .then(() => this.downloadingVehicleId.set(null))
            .catch(() => this.downloadingVehicleId.set(null));
        } else {
          this.qrDecalService.generateAndDownloadCanvasQr(pseudoVeh, tagId, scanUrl)
            .then(() => this.downloadingVehicleId.set(null));
        }
      },
      error: () => {
        this.qrDecalService.generateAndDownloadCanvasQr(pseudoVeh, tagId, scanUrl)
          .then(() => this.downloadingVehicleId.set(null));
      }
    });
  }

  openScanner() {
    this.modalService.showWarning('Scanner', 'QR Code Scanner is not available on desktop. Please use the mobile app.');
  }

  redirectToShop() {
    window.open('https://shop.trafftag.com', '_blank');
  }
}



















