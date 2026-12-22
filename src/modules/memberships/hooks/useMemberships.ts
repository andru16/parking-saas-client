import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  changeMembershipStatus,
  createMembership,
  createMembershipPayment,
  getMembership,
  getMembershipGroupOrLegacy,
  getMembershipPricing,
  listMembershipGroups,
  listMembershipPayments,
  listMemberships,
  renewMembership,
  renewMembershipGroup,
  updateMembership,
  type MembershipPayload,
  type MembershipStatus,
} from '@/api/parkingMemberships';
import { memberKeys } from '@/modules/members/hooks/useMembers';

export const membershipKeys = {
  all: ['memberships'] as const,
  list: (params: object) => [...membershipKeys.all, 'list', params] as const,
  groups: (params: object) => [...membershipKeys.all, 'groups', params] as const,
  detail: (id: string) => [...membershipKeys.all, 'detail', id] as const,
  group: (id: string) => [...membershipKeys.all, 'group', id] as const,
  pricing: (params: object) => [...membershipKeys.all, 'pricing', params] as const,
  payments: (params: object) => [...membershipKeys.all, 'payments', params] as const,
};

export function useMembershipsList(params: {
  page?: number;
  search?: string;
  status?: string;
  memberId?: string;
}) {
  return useQuery({
    queryKey: membershipKeys.list(params),
    queryFn: async () => (await listMemberships({ ...params, limit: 15 })).data,
  });
}

export function useMembershipGroupsList(params: {
  page?: number;
  search?: string;
  status?: string;
  memberId?: string;
}) {
  return useQuery({
    queryKey: membershipKeys.groups(params),
    queryFn: async () => (await listMembershipGroups({ ...params, limit: 15 })).data,
  });
}

export function useMembershipDetail(id: string | undefined) {
  return useQuery({
    queryKey: membershipKeys.detail(id ?? ''),
    enabled: Boolean(id),
    queryFn: async () => (await getMembership(id!)).data,
  });
}

export function useMembershipGroupDetail(id: string | undefined) {
  return useQuery({
    queryKey: membershipKeys.group(id ?? ''),
    enabled: Boolean(id),
    queryFn: async () => getMembershipGroupOrLegacy(id!),
  });
}

export function useMembershipPricing(params?: { vehicleCategoryId?: string; planId?: string }) {
  return useQuery({
    queryKey: membershipKeys.pricing(params ?? {}),
    queryFn: async () => (await getMembershipPricing(params)).data,
  });
}

export function useMembershipPaymentsList(params: { page?: number; memberId?: string }) {
  return useQuery({
    queryKey: membershipKeys.payments(params),
    queryFn: async () => (await listMembershipPayments({ ...params, limit: 15 })).data,
  });
}

export function useCreateMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: MembershipPayload) => createMembership(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: membershipKeys.all });
      void qc.invalidateQueries({ queryKey: memberKeys.all });
    },
  });
}

export function useUpdateMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<Omit<MembershipPayload, 'memberId' | 'vehicleId' | 'vehicles'>>;
    }) => updateMembership(id, payload),
    onSuccess: (_d, vars) => {
      void qc.invalidateQueries({ queryKey: membershipKeys.detail(vars.id) });
      void qc.invalidateQueries({ queryKey: membershipKeys.all });
    },
  });
}

export function useChangeMembershipStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: MembershipStatus }) =>
      changeMembershipStatus(id, status),
    onSuccess: (_d, vars) => {
      void qc.invalidateQueries({ queryKey: membershipKeys.detail(vars.id) });
      void qc.invalidateQueries({ queryKey: membershipKeys.all });
    },
  });
}

export function useRenewMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: {
        days?: number;
        amount?: number;
        method?: string;
        recordPayment?: boolean;
        notes?: string;
      };
    }) => renewMembership(id, payload),
    onSuccess: (_d, vars) => {
      void qc.invalidateQueries({ queryKey: membershipKeys.detail(vars.id) });
      void qc.invalidateQueries({ queryKey: membershipKeys.all });
      void qc.invalidateQueries({ queryKey: membershipKeys.payments({}) });
    },
  });
}

export function useRenewMembershipGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      groupId,
      payload,
    }: {
      groupId: string;
      payload: {
        days?: number;
        amounts?: Array<{ parkingMembershipId: string; amount: number }>;
        recordPayment?: boolean;
        method?: string;
        notes?: string;
      };
    }) => renewMembershipGroup(groupId, payload),
    onSuccess: (_d, vars) => {
      void qc.invalidateQueries({ queryKey: membershipKeys.group(vars.groupId) });
      void qc.invalidateQueries({ queryKey: membershipKeys.all });
      void qc.invalidateQueries({ queryKey: membershipKeys.payments({}) });
    },
  });
}

export function useCreateMembershipPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      memberId: string;
      vehicleId?: string | null;
      parkingMembershipId?: string | null;
      groupId?: string | null;
      amount: number;
      method: string;
      paidAt?: string;
      notes?: string | null;
      kind?: 'new' | 'renewal' | 'other';
      lines?: Array<{
        parkingMembershipId?: string | null;
        vehicleId?: string | null;
        amount: number;
        plate?: string | null;
      }>;
    }) => createMembershipPayment(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: membershipKeys.payments({}) });
      void qc.invalidateQueries({ queryKey: membershipKeys.all });
      void qc.invalidateQueries({ queryKey: memberKeys.all });
    },
  });
}
