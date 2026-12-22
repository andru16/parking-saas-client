import api from '@/services/api';
import type { ApiResponse } from '@/api/types';
import type { Pagination } from '@/api/vehicles';

export type MembershipStatus = 'active' | 'expired' | 'suspended' | 'cancelled';
export type MembershipDisplayStatus = MembershipStatus | 'expiring';

export interface ParkingMembership {
  _id: string;
  name: string;
  membershipType?: string;
  startDate: string;
  endDate: string;
  status: MembershipStatus;
  displayStatus?: MembershipDisplayStatus;
  amount?: number;
  autoRenew?: boolean;
  notes?: string | null;
  usageCount?: number;
  lastUsedAt?: string | null;
  groupId?: string | null;
  planId?: string | null;
  memberId?: {
    _id: string;
    name?: string;
    documentNumber?: string;
    phone?: string;
    email?: string;
    status?: string;
  } | null;
  vehicleId?: {
    _id: string;
    plate?: string;
    status?: string;
    vehicleCategoryId?: { _id?: string; name?: string; color?: string } | string | null;
  } | null;
}

export interface MembershipPaymentLine {
  parkingMembershipId?: string | null;
  vehicleId?: string | null;
  amount: number;
  plate?: string | null;
}

export interface MembershipPayment {
  _id: string;
  amount: number;
  method: string;
  paidAt: string;
  notes?: string | null;
  kind?: 'new' | 'renewal' | 'other';
  groupId?: string | null;
  lines?: MembershipPaymentLine[];
  memberId?: { _id: string; name?: string; documentNumber?: string } | null;
  vehicleId?: { _id: string; plate?: string } | null;
  parkingMembershipId?: { _id: string; name?: string } | null;
  receivedByUserId?: { firstName?: string; lastName?: string } | null;
}

export interface MembershipPlanOption {
  id: string;
  name: string;
  durationDays: number;
  price: number;
  benefits?: string[];
  reminderDaysBefore?: number;
  isActive?: boolean;
  vehicleCategoryId?: string | null;
}

export interface MembershipPricingSuggestion {
  vehicleCategoryId: string;
  vehicleCategoryName: string;
  color?: string | null;
  icon?: string | null;
  planId: string | null;
  planName: string | null;
  durationDays: number | null;
  price: number;
  source: 'explicit' | 'plan' | 'category' | 'general' | 'fallback' | string;
}

export interface MembershipGroupVehicle {
  parkingMembershipId: string;
  vehicleId?: string | null;
  plate?: string | null;
  vehicleCategoryId?: string | null;
  vehicleCategoryName?: string | null;
  amount: number;
  planId?: string | null;
  status: MembershipStatus;
  displayStatus?: MembershipDisplayStatus;
  startDate?: string;
  endDate?: string;
}

export interface MembershipGroup {
  groupId: string;
  memberId?: string | null;
  member?: {
    _id: string;
    name?: string;
    documentNumber?: string;
    phone?: string;
    email?: string;
    status?: string;
  } | null;
  name?: string | null;
  membershipType?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: MembershipStatus | null;
  displayStatus?: MembershipDisplayStatus | null;
  autoRenew?: boolean;
  vehicles: MembershipGroupVehicle[];
  memberships: ParkingMembership[];
  totalAmount: number;
  vehicleCount: number;
  payments?: MembershipPayment[];
}

export type MembershipVehicleInput = {
  vehicleId?: string;
  plate?: string;
  vehicleCategoryId?: string;
  planId?: string;
  amount?: number;
};

export type MembershipPayload = {
  memberId?: string;
  vehicleId?: string;
  plate?: string;
  vehicleCategoryId?: string;
  vehicles?: MembershipVehicleInput[];
  member?: {
    name: string;
    memberType?: 'person' | 'company';
    documentType?: string;
    documentNumber?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    notes?: string | null;
  };
  name?: string;
  membershipType?: string;
  planType?: string;
  planId?: string;
  startDate: string;
  endDate: string;
  amount?: number;
  autoRenew?: boolean;
  notes?: string | null;
  recordPayment?: boolean;
  paymentMethod?: string;
  method?: string;
};

export async function listMemberships(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  memberId?: string;
  grouped?: boolean;
}): Promise<
  ApiResponse<{
    items: ParkingMembership[];
    grouped?: boolean;
    pagination: Pagination;
  }>
> {
  const { data } = await api.get('/parking-memberships', {
    params: {
      ...params,
      grouped: params?.grouped ? 'true' : params?.grouped === false ? 'false' : undefined,
    },
  });
  return data;
}

export async function listMembershipGroups(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  memberId?: string;
}): Promise<
  ApiResponse<{
    items: MembershipGroup[];
    grouped: true;
    pagination: Pagination;
  }>
> {
  const { data } = await api.get('/parking-memberships', {
    params: { ...params, grouped: 'true' },
  });
  return data;
}

export async function getMembership(id: string): Promise<
  ApiResponse<{
    membership: ParkingMembership;
    payments: MembershipPayment[];
    group?: MembershipGroup | null;
  }>
> {
  const { data } = await api.get(`/parking-memberships/${id}`);
  return data;
}

export async function getMembershipGroup(groupId: string): Promise<ApiResponse<MembershipGroup>> {
  const { data } = await api.get(`/parking-memberships/groups/${groupId}`);
  return data;
}

export async function getMembershipPricing(params?: {
  vehicleCategoryId?: string;
  planId?: string;
}): Promise<
  ApiResponse<{
    plans: MembershipPlanOption[];
    suggestions: MembershipPricingSuggestion[];
  }>
> {
  const { data } = await api.get('/parking-memberships/pricing', { params });
  return data;
}

export async function createMembership(payload: MembershipPayload): Promise<
  ApiResponse<{
    membership: ParkingMembership;
    payments?: MembershipPayment[];
    group?: MembershipGroup;
    groupId?: string;
    memberships?: ParkingMembership[];
    vehicles?: MembershipGroupVehicle[];
    totalAmount?: number;
    payment?: MembershipPayment | null;
  }>
> {
  const { data } = await api.post('/parking-memberships', payload);
  return data;
}

export async function updateMembership(
  id: string,
  payload: Partial<Omit<MembershipPayload, 'memberId' | 'vehicleId' | 'vehicles'>>,
): Promise<ApiResponse<{ membership: ParkingMembership; payments?: MembershipPayment[] }>> {
  const { data } = await api.put(`/parking-memberships/${id}`, payload);
  return data;
}

export async function changeMembershipStatus(
  id: string,
  status: MembershipStatus,
): Promise<ApiResponse<{ membership: ParkingMembership; payments?: MembershipPayment[] }>> {
  const { data } = await api.patch(`/parking-memberships/${id}/status`, { status });
  return data;
}

export async function renewMembership(
  id: string,
  payload?: {
    days?: number;
    amount?: number;
    method?: string;
    paymentMethod?: string;
    recordPayment?: boolean;
    notes?: string;
  },
): Promise<
  ApiResponse<{
    membership: ParkingMembership;
    payments?: MembershipPayment[];
    payment?: MembershipPayment;
    totalAmount?: number;
  }>
> {
  const { data } = await api.post(`/parking-memberships/${id}/renew`, payload ?? {});
  return data;
}

export async function renewMembershipGroup(
  groupId: string,
  payload: {
    days?: number;
    amounts?: Array<{ parkingMembershipId: string; amount: number }>;
    recordPayment?: boolean;
    method?: string;
    paymentMethod?: string;
    notes?: string;
  },
): Promise<
  ApiResponse<{
    group: MembershipGroup;
    memberships: ParkingMembership[];
    vehicles: MembershipGroupVehicle[];
    totalAmount: number;
    payment?: MembershipPayment | null;
  }>
> {
  const { data } = await api.post(`/parking-memberships/groups/${groupId}/renew`, payload);
  return data;
}

export async function listMembershipPayments(params?: {
  page?: number;
  limit?: number;
  memberId?: string;
  groupId?: string;
}): Promise<ApiResponse<{ items: MembershipPayment[]; pagination: Pagination }>> {
  const { data } = await api.get('/parking-memberships/payments', { params });
  return data;
}

export async function createMembershipPayment(payload: {
  memberId: string;
  vehicleId?: string | null;
  parkingMembershipId?: string | null;
  groupId?: string | null;
  amount: number;
  method: string;
  paidAt?: string;
  notes?: string | null;
  kind?: 'new' | 'renewal' | 'other';
  lines?: MembershipPaymentLine[];
}): Promise<ApiResponse<{ payment: MembershipPayment }>> {
  const { data } = await api.post('/parking-memberships/payments', payload);
  return data;
}

/** Carga un grupo real o sintetiza uno de 1 vehículo para membresías legado. */
export async function getMembershipGroupOrLegacy(id: string): Promise<MembershipGroup> {
  try {
    const groupRes = await getMembershipGroup(id);
    if (groupRes.data?.vehicles) return groupRes.data;
  } catch {
    // Puede ser una membresía legado sin groupId.
  }

  const detail = await getMembership(id);
  if (detail.data.group) {
    return { ...detail.data.group, payments: detail.data.payments };
  }

  const membership = detail.data.membership;
  const vehicle = membership.vehicleId;
  const category =
    vehicle?.vehicleCategoryId && typeof vehicle.vehicleCategoryId === 'object'
      ? vehicle.vehicleCategoryId
      : null;

  return {
    groupId: membership.groupId || membership._id,
    memberId: membership.memberId?._id ?? null,
    member: membership.memberId ?? null,
    name: membership.name,
    membershipType: membership.membershipType ?? null,
    startDate: membership.startDate,
    endDate: membership.endDate,
    status: membership.status,
    displayStatus: membership.displayStatus ?? membership.status,
    autoRenew: membership.autoRenew,
    vehicles: [
      {
        parkingMembershipId: membership._id,
        vehicleId: vehicle?._id ?? null,
        plate: vehicle?.plate ?? null,
        vehicleCategoryId: category?._id ?? null,
        vehicleCategoryName: category?.name ?? null,
        amount: Number(membership.amount) || 0,
        planId: membership.planId ?? null,
        status: membership.status,
        displayStatus: membership.displayStatus ?? membership.status,
        startDate: membership.startDate,
        endDate: membership.endDate,
      },
    ],
    memberships: [membership],
    totalAmount: Number(membership.amount) || 0,
    vehicleCount: 1,
    payments: detail.data.payments,
  };
}
