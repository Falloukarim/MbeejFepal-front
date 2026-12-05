// lib/api.ts
import axios, { AxiosError } from 'axios';
import toast from 'react-hot-toast';
import { safeLocalStorage } from './storage';

// ==========================================
// TYPES
// ==========================================
export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'ADMIN' | 'USER' | 'TECHNICIAN'; 
  owner_id?: string; // ✅ Ajout
  is_active: boolean;
  created_at: string;
  payout_phone?: string;
  payout_method?: string;
}

export interface Router {
  id: number;
  name: string;
  config_token: string;
  is_active: boolean;
  last_seen: string | null;
  created_at: string;
  connection_status?: 'online' | 'offline' | 'never_connected';
  status_display?: string;
  daily_quota_gb?: number;
  portal_name?: string;
  primary_color?: string;
  logo_url?: string;
}
// ==========================================
// QUOTA JOURNALIER
// ==========================================
export interface QuotaStatus {
  daily_quota_gb: number;
  used_gb: number;
  percent: number;
  is_blocked: boolean;
  date: string;
  monthly_used_gb: number;
  monthly_bytes: number;
  month_label: string;
}

export const getQuotaStatus = async (routerId: number): Promise<QuotaStatus> => {
  const response = await api.get<QuotaStatus>(`/api/routers/${routerId}/quota`);
  return response.data;
};
export interface HotspotProfile {
  id: number;
  router_id: number;
  profile_name: string;
  duration_minutes: number;
  price: number;
  currency: string;
  bandwidth_limit: string | null;
  max_devices: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Wallet {
  id: number;
  user_id: string;
  balance: number;
  currency: string;
  created_at?: string;
  updated_at?: string;
}

export interface Transaction {
  id: number;
  wallet_id: number;
  session_id: number | null;
  amount: number;
  type: 'CREDIT' | 'DEBIT' | 'COMMISSION';
  description: string;
  created_at: string;
}

// ==========================================
// ADMIN : VUE D'ENSEMBLE FINANCIÈRE
// ==========================================
export interface FinancialOverview {
  total_payin: number;
  total_wisp_wallets: number;
  total_mbeej_revenue: number;
  total_payouts_paid: number;
  total_subscription_revenue: number; // ✅ Nouveau
  total_withdrawal_fees: number;
}

export const getFinancialOverview = async (): Promise<FinancialOverview> => {
  const response = await api.get<FinancialOverview>('/admin/financial-overview');
  return response.data;
};

export interface Session {
  id: number;
  zone_code: string | null;
  users_id: string;
  router_id: number;
  hotspot_id: number;
  mac_address: string;
  ip_address: string | null;
  state: 'CREATED' | 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
  client_name?: string | null;   // ✅ NOUVEAU
  short_code?: string | null;
  created_at: string;
  expires_at: string;
}

export interface Payment {
  id: number;
  amount: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  provider_tx_id: string | null;
  created_at: string;
  confirmed_at: string | null;
}

export interface SubscriptionPlan {
  id: number;
  level: 'level1' | 'level2';
  name: string;
  base_price: number;
  included_routers: number;
  extra_router_price: number;
  is_active: boolean;
}

export interface Subscription {
  id: number;
  user_id: string;
  plan_id: number;
  plan: SubscriptionPlan;
  status: 'pending' | 'active' | 'past_due' | 'expired' | 'cancelled';
  router_count: number;
  monthly_amount: number;
  started_at: string;
  expires_at: string;
  next_billing_at: string;
  has_load_balancing: boolean; 

}

export interface SubscriptionStatus {
  active: boolean;
  is_exempt?: boolean; // ✅ NOUVEAU — admin exempté
  subscription?: Subscription;
  router_count: number;
  router_limit: number;
  can_add_router: boolean;
  suggested_plan?: SubscriptionPlan;
}

export interface LoginResponse { token: string; }

// ✅ role retiré : tous les inscrits sont USER (admin via route dédiée)
export interface RegisterData {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface ApiError {
  message: string;
  error?: string;       // ✅ NOUVEAU — code métier du backend
  statusCode?: number;
}
// ==========================================
// AXIOS SETUP
// ==========================================
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8090';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
  (config) => {
    const token = safeLocalStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ... (imports et types inchangés)

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 401) {
      safeLocalStorage.removeItem('token');
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        toast.error('Session expirée, veuillez vous reconnecter');
        window.location.href = '/login';
      }
    } else if (error.response?.status === 402) {
      const data = error.response.data as any;
      const message = data?.message || 'Un abonnement actif est requis.';
      
      // ✅ Si c'est un technicien, on affiche juste un toast (pas de redirection)
      const isTechnicianError = message.includes("propriétaire");
      
      if (isTechnicianError) {
        toast.error(message, { duration: 5000 });
      } else {
        // Pour le patron, on redirige vers la page d'abonnement
        toast.error(message);
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/subscription')) {
          window.location.href = '/subscription';
        }
      }
    } else if (error.response?.status === 403) {
      const data = error.response.data as any;
      if (data?.error === 'plan_limit_reached') {
        toast.error(data.message || 'Limite de routeurs atteinte.');
      } else {
        toast.error('Accès non autorisé');
      }
    } else if (error.code === 'ERR_NETWORK') {
      toast.error('Impossible de joindre le serveur.');
    } else if (error.response?.status === 500) {
      toast.error('Erreur serveur. Veuillez réessayer plus tard.');
    }
    return Promise.reject(error);
  }
);

// ==========================================
// AUTHENTIFICATION
// ==========================================
export const register = async (data: RegisterData) => {
  const response = await api.post<User>('/register', data);
  return response.data;
};

export const login = async (email: string, password: string) => {
  const response = await api.post<LoginResponse>('/login', { email, password });
  return response.data;
};

export const getMe = async () => {
  const response = await api.get<User>('/me');
  return response.data;
};

// ✅ NOUVEAU : Demande de réinitialisation (anti-énumération, toujours 200)
export const forgotPassword = async (email: string) => {
  const response = await api.post<{ message: string }>('/forgot-password', { email });
  return response.data;
};

// ✅ NOUVEAU : Réinitialisation via token
export const resetPassword = async (token: string, newPassword: string) => {
  const response = await api.post<{ message: string }>('/reset-password', {
    token,
    new_password: newPassword,
  });
  return response.data;
};

// ==========================================
// ROUTEURS
// ==========================================
export const getRouters = async () => {
  const response = await api.get<Router[]>('/routers');
  return response.data;
};

export const getRouter = async (id: number) => {
  const response = await api.get<Router>(`/routers/${id}`);
  return response.data;
};

export const getMonitoringRouters = async () => {
  const response = await api.get<any[]>('/monitoring/routers');
  return response.data;
};

export const createRouter = async (name: string) => {
  const response = await api.post<{ id: number; name: string; config_token: string; command: string }>('/routers', { name });
  return response.data;
};

export const deleteRouter = async (id: number) => {
  await api.delete(`/routers/${id}`);
};

// ✅ CORRIGÉ : accepte les champs de personnalisation (optionnels)
export const updateRouter = async (
  id: number,
  data: {
    name: string;
    daily_quota_gb: number;
    portal_name?: string;
    primary_color?: string;
    logo_url?: string;
  }
) => {
  const response = await api.put(`/routers/${id}`, data);
  return response.data;
};

// ==========================================
// PROFILS (FORFAITS)
// ==========================================
export const getProfiles = async (routerId?: number) => {
  const url = routerId ? `/routers/${routerId}/profiles` : '/profiles';
  const response = await api.get<HotspotProfile[]>(url);
  return response.data;
};

export const getProfile = async (id: number) => {
  const response = await api.get<HotspotProfile>(`/profiles/${id}`);
  return response.data;
};

export const createProfile = async (data: Omit<HotspotProfile, 'id' | 'created_at' | 'updated_at'>) => {
  const response = await api.post<HotspotProfile>('/profiles', data);
  return response.data;
};

export const updateProfile = async (id: number, data: Partial<HotspotProfile>) => {
  const response = await api.put<HotspotProfile>(`/profiles/${id}`, data);
  return response.data;
};

export const deleteProfile = async (id: number) => {
  await api.delete(`/profiles/${id}`);
};

// ==========================================
// WALLET & TRANSACTIONS
// ==========================================
export const getWallet = async () => {
  const response = await api.get<Wallet>('/api/wallet');
  return response.data;
};

export const getTransactions = async () => {
  const response = await api.get<Transaction[]>('/api/wallet/transactions');
  return response.data;
};

export const getMySessions = async () => {
  const response = await api.get<Session[]>('/api/sessions');
  return response.data || [];
};

// ==========================================
// ADMINISTRATION
// ==========================================
export const getUsers = async () => {
  const response = await api.get<User[]>('/admin/users');
  return response.data;
};

export const updateUserRole = async (id: string, role: 'ADMIN' | 'USER') => {
  const response = await api.put<User>(`/admin/users/${id}/role`, { role });
  return response.data;
};

export const getAllWallets = async () => {
  const response = await api.get<Wallet[]>('/admin/wallets');
  return response.data;
};

export const getAllTransactions = async () => {
  const response = await api.get<Transaction[]>('/admin/transactions');
  return response.data;
};

export const getAllPayments = async () => {
  const response = await api.get<Payment[]>('/admin/payments');
  return response.data;
};

// ==========================================
// ABONNEMENTS (SUBSCRIPTIONS)
// ==========================================
export const getSubscriptionPlans = async () => {
  const response = await api.get<SubscriptionPlan[]>('/api/subscription/plans');
  return response.data;
};

export const getSubscriptionStatus = async () => {
  const response = await api.get<SubscriptionStatus>('/api/subscription/status');
  return response.data;
};

export const chooseSubscription = async (planId: number, wantLoadBalancing: boolean = false) => {
  const response = await api.post<{
    subscription: Subscription;
    invoice: any;
    wave_url?: string;
    paydunya_url?: string; // déprécié — gardé pour compat
  }>('/api/subscription/choose', {
    plan_id: planId,
    want_load_balancing: wantLoadBalancing,
  });
  return response.data;
};
export const upgradeToLevel2 = async () => {
  await api.post('/api/subscription/upgrade');
};

// ==========================================
// Payout (Retrait)
// ==========================================
export interface PayoutInfo {
  payout_phone: string;
  payout_method: string;
}

export const updatePayoutInfo = async (data: PayoutInfo) => {
  const response = await api.put('/api/user/payout-info', data);
  return response.data;
};

export const requestWithdrawal = async () => {
  const response = await api.post('/api/wallet/withdraw');
  return response.data;
};

// ==========================================
// STATISTIQUES PROPRIÉTAIRE
// ==========================================
export interface OwnerStats {
  revenue_today: number;
  revenue_month: number;
  active_sessions: number;
  unique_clients_today: number;
}

export interface TopProfile {
  profile_name: string;
  sales_count: number;
}

export interface DashboardStatsResponse {
  stats: OwnerStats;
  top_profiles: TopProfile[];
}

export const getOwnerStats = async () => {
  const response = await api.get<DashboardStatsResponse>('/api/stats/dashboard');
  return response.data;
};

export const getStatsChart = async () => {
  const response = await api.get('/api/stats/chart');
  return response.data;
};

export const getRouterStats = async () => {
  const response = await api.get('/api/stats/routers');
  return response.data;
};

export const getProfileStats = async () => {
  const response = await api.get('/api/stats/profiles');
  return response.data;
};

export default api;
// ==========================================
// PPPOE (Abonnements Résidentiels)
// ==========================================
export interface PPPProfile {
  id: number;
  router_id: number;
  name: string;
  rate_limit: string;
  price: number;
}

export interface PPPUser {
  id: number;
  router_id: number;
  profile_id: number;
  username: string;
  password: string;
  status: 'active' | 'suspended' | 'expired';
  expires_at: string;
  profile_name?: string;
  rate_limit?: string;
}

export const getPPPProfiles = async (routerId: number) => {
  const response = await api.get<PPPProfile[]>(`/api/pppoe/profiles?router_id=${routerId}`);
  return response.data;
};

export const createPPPProfile = async (data: { router_id: number; name: string; rate_limit: string; price: number }) => {
  const response = await api.post<PPPProfile>('/api/pppoe/profiles', data);
  return response.data;
};

export const getPPPUsers = async (routerId: number) => {
  const response = await api.get<PPPUser[]>(`/api/pppoe/users?router_id=${routerId}`);
  return response.data;
};

export const createPPPUser = async (data: { router_id: number; profile_id: number; duration_days: number }) => {
  const response = await api.post<PPPUser>('/api/pppoe/users', data);
  return response.data;
};

export const suspendPPPUser = async (userId: number) => {
  await api.put(`/api/pppoe/users/${userId}/suspend`);
};

export const activatePPPUser = async (userId: number) => {
  await api.put(`/api/pppoe/users/${userId}/activate`);
};

export const deletePPPUser = async (userId: number) => {
  await api.delete(`/api/pppoe/users/${userId}`);
};

// ==========================================
// TICKETS MANUELS
// ==========================================
export interface TicketItem {
  id: number;
  short_code: string;
  expires_at: string;
  max_devices: number; 
  client_name?: string | null; // ✅ NOUVEAU

}

// ⚠️ MATCHE EXACTEMENT LA RÉPONSE BACKEND (POST /api/routers/{id}/tickets)
export interface ManualTicketResult {
  batch_id: string | null;
  tickets: TicketItem[];
  count: number;
  profile_id: number;
  profile_name: string;
  duration_minutes: number;
  whatsapp_url: string;
  client_name?: string | null; // ✅ NOUVEAU

}

export const generateManualTicket = async (
  routerId: number,
  profileId: number,
  whatsappNumber?: string,
  durationMinutes?: number,
  quantity: number = 1,
  clientName?: string, // ✅ NOUVEAU
): Promise<ManualTicketResult> => {
  const response = await api.post<ManualTicketResult>(
    `/api/routers/${routerId}/tickets`,
    {
      profile_id: profileId,
      whatsapp_number: whatsappNumber || '',
      duration_minutes: durationMinutes || 0,
      quantity,
      client_name: clientName?.trim() || undefined, // ✅ NOUVEAU
    }
  );
  return response.data;
};

export interface TicketSummary {
  id: number;
  short_code: string;
  profile_id: number;
  profile_name: string;
  max_devices: number;
  duration_minutes: number;
  created_at: string;
  expires_at: string;
  is_active: boolean;
  is_used: boolean;
  batch_id?: string | null;
  switch_count?: number;
  last_mac?: string | null;
  client_name?: string | null; // ✅ NOUVEAU

}

export const listRouterTickets = async (routerId: number): Promise<TicketSummary[]> => {
  const response = await api.get<TicketSummary[]>(`/api/routers/${routerId}/tickets`);
  return response.data;
};

export async function grantAccessByMAC(
  routerId: number,
  data: { mac_address: string; profile_id: number; duration_minutes?: number }
) {
  const token = localStorage.getItem('token');
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL || 'https://api.mbeejfepal.com'}/api/routers/${routerId}/grant-access`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  );
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || 'Erreur lors de l\'octroi d\'accès');
  }
  return res.json();
}
export const getTechnicians = async () => {
  const res = await api.get<User[]>('/api/technicians');
  return res.data;
};

export const createTechnician = async (data: any) => {
  const res = await api.post<User>('/api/technicians', data);
  return res.data;
};

export const setTechnicianActive = async (id: string, active: boolean) => {
  await api.put(`/api/technicians/${id}/active`, { active });
};

export const deleteTechnician = async (id: string) => {
  await api.delete(`/api/technicians/${id}`);
};