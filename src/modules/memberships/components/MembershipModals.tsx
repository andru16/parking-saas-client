import { formatCurrency, formatDate, formatDateTime } from '@/utils/localeFormat';
import { useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import type {
  MembershipGroup,
  MembershipPlanOption,
  MembershipPricingSuggestion,
  MembershipStatus,
  ParkingMembership,
} from '@/api/parkingMemberships';
import { getMember, listMembers } from '@/api/members';
import { listVehicleCategories } from '@/api/tickets';
import { listVehicles } from '@/api/vehicles';
import {
  useChangeMembershipStatus,
  useCreateMembership,
  useMembershipGroupDetail,
  useMembershipPricing,
  useRenewMembership,
  useRenewMembershipGroup,
  useUpdateMembership,
} from '@/modules/memberships/hooks/useMemberships';
import { useOrgPaymentMethods } from '@/modules/payments/hooks/useOrgPayments';
import { usePrintMembership } from '@/modules/printing/hooks/usePrinting';
import { useAuth } from '@/modules/auth/AuthProvider';
import { validatePersonContactFields } from '@/lib/validation/contactFields';
import {
  normalizePlate,
  plateKindLabel,
  resolveCategoryFromPlate,
} from '@/modules/operations/utils/colombianPlate';

function formatMoney(amount: number) {
  return formatCurrency(amount);
}

function addDays(isoDate: string, days: number): string {
  const base = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

function extractError(err: unknown, fallback: string) {
  if (isAxiosError(err)) return err.response?.data?.message ?? fallback;
  if (err instanceof Error) return err.message;
  return fallback;
}

export const DISPLAY_STATUS_LABELS: Record<string, string> = {
  active: 'Activa',
  expiring: 'Próxima a vencer',
  expired: 'Vencida',
  suspended: 'Suspendida',
  cancelled: 'Cancelada',
};

export const DISPLAY_STATUS_COLORS: Record<string, string> = {
  active: 'bg-teal-50 text-teal-800',
  expiring: 'bg-amber-50 text-amber-800',
  expired: 'bg-red-50 text-red-800',
  suspended: 'bg-violet-50 text-violet-800',
  cancelled: 'bg-slate-100 text-slate-600',
};

type VehicleRow = {
  key: string;
  mode: 'existing' | 'plate';
  vehicleId: string;
  plate: string;
  vehicleCategoryId: string;
  planId: string;
  amount: string;
  amountTouched: boolean;
};

function emptyVehicleRow(): VehicleRow {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mode: 'plate',
    vehicleId: '',
    plate: '',
    vehicleCategoryId: '',
    planId: '',
    amount: '',
    amountTouched: false,
  };
}

function suggestionFor(
  suggestions: MembershipPricingSuggestion[],
  categoryId: string,
  planId: string,
  plans: MembershipPlanOption[],
): { amount: number; planId: string; durationDays: number | null } {
  if (planId) {
    const plan = plans.find((p) => p.id === planId);
    if (plan) {
      return { amount: plan.price, planId: plan.id, durationDays: plan.durationDays };
    }
  }
  const suggestion = suggestions.find((s) => s.vehicleCategoryId === categoryId);
  if (suggestion) {
    return {
      amount: suggestion.price,
      planId: suggestion.planId ?? '',
      durationDays: suggestion.durationDays,
    };
  }
  return { amount: 0, planId: '', durationDays: null };
}

export function MembershipFormModal({
  membership,
  onClose,
}: {
  membership?: ParkingMembership | null;
  onClose: () => void;
}) {
  if (membership) {
    return <EditMembershipModal membership={membership} onClose={onClose} />;
  }
  return <CreateMembershipModal onClose={onClose} />;
}

function EditMembershipModal({
  membership,
  onClose,
}: {
  membership: ParkingMembership;
  onClose: () => void;
}) {
  const update = useUpdateMembership();
  const [membershipType, setMembershipType] = useState(
    membership.membershipType ?? membership.name ?? 'Mensualidad',
  );
  const [startDate, setStartDate] = useState(membership.startDate?.slice(0, 10) ?? '');
  const [endDate, setEndDate] = useState(membership.endDate?.slice(0, 10) ?? '');
  const [amount, setAmount] = useState(String(membership.amount ?? ''));
  const [autoRenew, setAutoRenew] = useState(membership.autoRenew ?? false);
  const [notes, setNotes] = useState(membership.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          try {
            await update.mutateAsync({
              id: membership._id,
              payload: {
                name: membershipType,
                membershipType,
                startDate,
                endDate,
                amount: amount ? Number(amount) : undefined,
                autoRenew,
                notes: notes || null,
              },
            });
            onClose();
          } catch (err) {
            setError(extractError(err, 'No se pudo guardar'));
          }
        }}
      >
        <h2 className="text-lg font-semibold text-slate-900">Editar mensualidad</h2>
        <p className="text-sm text-slate-500">
          {membership.memberId?.name ?? '—'} · {membership.vehicleId?.plate ?? '—'}
        </p>
        <input
          required
          value={membershipType}
          onChange={(e) => setMembershipType(e.target.value)}
          placeholder="Tipo de mensualidad *"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-slate-500">Inicio *</label>
            <input
              required
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Fin *</label>
            <input
              required
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <input
          type="number"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Valor mensual"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={autoRenew}
            onChange={(e) => setAutoRenew(e.target.checked)}
          />
          Renovación automática
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Observaciones"
          rows={2}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border px-3 py-1.5 text-sm">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={update.isPending}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
          >
            {update.isPending ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}

function CreateMembershipModal({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const orgCountry = user?.organization?.country ?? null;
  const orgCurrency = user?.organization?.currency ?? null;
  const create = useCreateMembership();
  const { data: methods } = useOrgPaymentMethods();
  const pricingQuery = useMembershipPricing();

  const [clientMode, setClientMode] = useState<'existing' | 'new'>('existing');
  const [memberId, setMemberId] = useState('');
  const [newClient, setNewClient] = useState({
    name: '',
    documentType: 'CC',
    documentNumber: '',
    phone: '',
    email: '',
    address: '',
  });
  const [rows, setRows] = useState<VehicleRow[]>([emptyVehicleRow()]);
  const [membershipType, setMembershipType] = useState('Mensualidad');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(addDays(new Date().toISOString().slice(0, 10), 30));
  const [autoRenew, setAutoRenew] = useState(false);
  const [notes, setNotes] = useState('');
  const [recordPayment, setRecordPayment] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('');
  const selectedPaymentMethod = paymentMethod || methods?.[0]?.code || '';
  const [error, setError] = useState<string | null>(null);

  const [members, setMembers] = useState<Array<{ _id: string; name: string }>>([]);
  const [clientVehicles, setClientVehicles] = useState<
    Array<{ _id: string; plate: string; vehicleCategoryId?: string }>
  >([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; icon: string }>>(
    [],
  );
  const [loadingOptions, setLoadingOptions] = useState(true);

  const plans = pricingQuery.data?.plans ?? [];
  const suggestions = pricingQuery.data?.suggestions ?? [];

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [membersRes, catsRes] = await Promise.all([
          listMembers({ limit: 100, status: 'active' }),
          listVehicleCategories(),
        ]);
        if (!active) return;
        setMembers(membersRes.data.items.map((m) => ({ _id: m._id, name: m.name })));
        setCategories(
          catsRes.data.categories.map((c) => ({ id: c.id, name: c.name, icon: c.icon })),
        );
      } finally {
        if (active) setLoadingOptions(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (clientMode !== 'existing' || !memberId) {
      return;
    }
    let active = true;
    void (async () => {
      try {
        const [detail, vehiclesRes] = await Promise.all([
          getMember(memberId),
          listVehicles({ memberId, limit: 100, status: 'active' }),
        ]);
        if (!active) return;
        const fromList = vehiclesRes.data.items.map((v) => ({
          _id: v._id,
          plate: v.plate,
          vehicleCategoryId: v.vehicleCategoryId?._id,
        }));
        const fromMember = detail.data.vehicles.map((v) => ({
          _id: v._id,
          plate: v.plate,
          vehicleCategoryId:
            v.vehicleCategoryId && typeof v.vehicleCategoryId === 'object'
              ? v.vehicleCategoryId._id
              : undefined,
        }));
        const merged = [...fromList];
        for (const vehicle of fromMember) {
          if (!merged.some((item) => item._id === vehicle._id)) merged.push(vehicle);
        }
        setClientVehicles(merged);
        setRows((prev) =>
          prev.map((row, index) =>
            index === 0 && merged.length > 0
              ? { ...row, mode: 'existing', vehicleId: '', plate: '' }
              : { ...row, mode: merged.length > 0 ? row.mode : 'plate' },
          ),
        );
      } catch {
        if (active) {
          setClientVehicles([]);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [memberId, clientMode]);

  const applySuggestion = (row: VehicleRow, categoryId: string, planId: string): VehicleRow => {
    const resolved = suggestionFor(suggestions, categoryId, planId, plans);
    return {
      ...row,
      vehicleCategoryId: categoryId,
      planId: planId || resolved.planId,
      amount: row.amountTouched ? row.amount : String(resolved.amount || ''),
    };
  };

  const updateRow = (key: string, patch: Partial<VehicleRow>) => {
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const totalAmount = useMemo(
    () => rows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0),
    [rows],
  );

  const applyDurationFromPlan = (planId: string) => {
    const plan = plans.find((p) => p.id === planId);
    if (plan?.durationDays) {
      setEndDate(addDays(startDate, plan.durationDays));
      if (plan.name) setMembershipType(plan.name);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        className="max-h-[90vh] w-full max-w-2xl space-y-3 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          try {
            if (clientMode === 'existing' && !memberId) {
              setError('Seleccione un cliente');
              return;
            }
            if (clientMode === 'new') {
              const clientError = validatePersonContactFields({
                name: newClient.name,
                email: newClient.email,
                phone: newClient.phone,
              });
              if (clientError) {
                setError(clientError);
                return;
              }
            }

            const vehiclesPayload = [];
            for (const [index, row] of rows.entries()) {
              if (row.mode === 'existing') {
                if (!row.vehicleId) {
                  setError(`Seleccione el vehículo #${index + 1}`);
                  return;
                }
                vehiclesPayload.push({
                  vehicleId: row.vehicleId,
                  vehicleCategoryId: row.vehicleCategoryId || undefined,
                  planId: row.planId || undefined,
                  amount: row.amount === '' ? undefined : Number(row.amount),
                });
                continue;
              }

              const normalizedPlate = normalizePlate(row.plate);
              if (!normalizedPlate) {
                setError(`Ingrese la placa del vehículo #${index + 1}`);
                return;
              }
              let categoryId = row.vehicleCategoryId;
              if (!categoryId) {
                const resolved = resolveCategoryFromPlate(normalizedPlate, categories, {
                  country: orgCountry,
                  currency: orgCurrency,
                });
                if (resolved.message) {
                  setError(resolved.message);
                  return;
                }
                categoryId = resolved.categoryId ?? '';
              }
              if (!categoryId) {
                setError(
                  `Seleccione la categoría del vehículo #${index + 1}. En este país no se detecta automáticamente.`,
                );
                return;
              }
              vehiclesPayload.push({
                plate: normalizedPlate,
                vehicleCategoryId: categoryId,
                planId: row.planId || undefined,
                amount: row.amount === '' ? undefined : Number(row.amount),
              });
            }

            if (recordPayment && !selectedPaymentMethod) {
              setError('Seleccione el método de pago');
              return;
            }

            await create.mutateAsync({
              ...(clientMode === 'existing'
                ? { memberId }
                : {
                    member: {
                      name: newClient.name.trim(),
                      documentType: newClient.documentType,
                      documentNumber: newClient.documentNumber.trim() || null,
                      phone: newClient.phone.trim() || null,
                      email: newClient.email.trim() || null,
                      address: newClient.address.trim() || null,
                    },
                  }),
              vehicles: vehiclesPayload,
              planType: membershipType,
              membershipType,
              startDate,
              endDate,
              autoRenew,
              recordPayment,
              paymentMethod: recordPayment ? selectedPaymentMethod : undefined,
              method: recordPayment ? selectedPaymentMethod : undefined,
              notes: notes || null,
            });
            onClose();
          } catch (err) {
            setError(extractError(err, 'No se pudo guardar'));
          }
        }}
      >
        <h2 className="text-lg font-semibold text-slate-900">Nueva mensualidad</h2>
        <p className="text-sm text-slate-500">
          Un cliente puede cubrir 1, 2 o más vehículos. El cobro se calcula por vehículo.
        </p>

        <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setClientMode('existing');
              setClientVehicles([]);
              setRows((prev) => prev.map((row) => ({ ...row, mode: 'plate', vehicleId: '' })));
            }}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
              clientMode === 'existing' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Cliente existente
          </button>
          <button
            type="button"
            onClick={() => {
              setClientMode('new');
              setMemberId('');
              setClientVehicles([]);
              setRows((prev) => prev.map((row) => ({ ...row, mode: 'plate', vehicleId: '' })));
            }}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
              clientMode === 'new' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Nuevo cliente
          </button>
        </div>

        {clientMode === 'existing' ? (
          <select
            required
            value={memberId}
            onChange={(e) => {
              setMemberId(e.target.value);
              setClientVehicles([]);
            }}
            disabled={loadingOptions}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Seleccionar cliente *</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
              </option>
            ))}
          </select>
        ) : (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Datos del cliente
            </p>
            <input
              required
              value={newClient.name}
              onChange={(e) => setNewClient((c) => ({ ...c, name: e.target.value }))}
              placeholder="Nombre completo *"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newClient.documentType}
                onChange={(e) => setNewClient((c) => ({ ...c, documentType: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="CC">CC</option>
                <option value="CE">CE</option>
                <option value="NIT">NIT</option>
                <option value="PASSPORT">Pasaporte</option>
                <option value="OTHER">Otro</option>
              </select>
              <input
                value={newClient.documentNumber}
                onChange={(e) => setNewClient((c) => ({ ...c, documentNumber: e.target.value }))}
                placeholder="Documento"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={newClient.phone}
                onChange={(e) => setNewClient((c) => ({ ...c, phone: e.target.value }))}
                placeholder="Teléfono"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="email"
                value={newClient.email}
                onChange={(e) => setNewClient((c) => ({ ...c, email: e.target.value }))}
                placeholder="Correo"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              value={newClient.address}
              onChange={(e) => setNewClient((c) => ({ ...c, address: e.target.value }))}
              placeholder="Dirección"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Vehículos
            </p>
            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, emptyVehicleRow()])}
              className="text-sm font-medium text-teal-700 hover:underline"
            >
              + Agregar vehículo
            </button>
          </div>

          {rows.map((row, index) => {
            const selectedVehicle = clientVehicles.find((v) => v._id === row.vehicleId);
            const plateValue = row.mode === 'existing' ? (selectedVehicle?.plate ?? '') : row.plate;
            const resolved = resolveCategoryFromPlate(normalizePlate(plateValue), categories, {
              country: orgCountry,
              currency: orgCurrency,
            });
            const detected = categories.find(
              (c) => c.id === (row.vehicleCategoryId || resolved.categoryId),
            );

            return (
              <div
                key={row.key}
                className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-800">Vehículo {index + 1}</p>
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((item) => item.key !== row.key))}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Quitar
                    </button>
                  )}
                </div>

                {clientMode === 'existing' && clientVehicles.length > 0 && (
                  <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateRow(row.key, { mode: 'existing', plate: '', vehicleId: '' })
                      }
                      className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium ${
                        row.mode === 'existing'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      Vehículo del cliente
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateRow(row.key, { mode: 'plate', vehicleId: '', plate: '' })
                      }
                      className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium ${
                        row.mode === 'plate'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      Nueva placa
                    </button>
                  </div>
                )}

                {row.mode === 'existing' && clientVehicles.length > 0 ? (
                  <select
                    required
                    value={row.vehicleId}
                    onChange={(e) => {
                      const vehicle = clientVehicles.find((v) => v._id === e.target.value);
                      const categoryId = vehicle?.vehicleCategoryId ?? '';
                      setRows((prev) =>
                        prev.map((item) =>
                          item.key === row.key
                            ? applySuggestion(
                                { ...item, vehicleId: e.target.value, mode: 'existing' },
                                categoryId,
                                item.planId,
                              )
                            : item,
                        ),
                      );
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Seleccionar vehículo *</option>
                    {clientVehicles.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.plate}
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input
                      required
                      value={row.plate}
                      onChange={(e) => {
                        const plate = normalizePlate(e.target.value);
                        const nextResolved = resolveCategoryFromPlate(plate, categories, {
                          country: orgCountry,
                          currency: orgCurrency,
                        });
                        setRows((prev) =>
                          prev.map((item) => {
                            if (item.key !== row.key) return item;
                            const categoryId =
                              item.vehicleCategoryId && !nextResolved.autoDetected
                                ? item.vehicleCategoryId
                                : nextResolved.categoryId || item.vehicleCategoryId;
                            return applySuggestion(
                              { ...item, plate, mode: 'plate' },
                              categoryId,
                              item.planId,
                            );
                          }),
                        );
                      }}
                      placeholder="Placa *"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                    />
                    {normalizePlate(row.plate) && resolved.message && (
                      <p className="text-xs text-amber-700">{resolved.message}</p>
                    )}
                    {detected && resolved.autoDetected && (
                      <p className="text-xs text-emerald-700">
                        Categoría detectada: <strong>{detected.name}</strong>
                        {resolved.plateKind !== 'unknown' && (
                          <> (placa de {plateKindLabel(resolved.plateKind)})</>
                        )}
                      </p>
                    )}
                  </>
                )}

                <div className="grid gap-2 sm:grid-cols-3">
                  <select
                    value={row.vehicleCategoryId}
                    onChange={(e) => {
                      const categoryId = e.target.value;
                      setRows((prev) =>
                        prev.map((item) =>
                          item.key === row.key
                            ? applySuggestion(item, categoryId, item.planId)
                            : item,
                        ),
                      );
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Categoría</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={row.planId}
                    onChange={(e) => {
                      const planId = e.target.value;
                      applyDurationFromPlan(planId);
                      setRows((prev) =>
                        prev.map((item) =>
                          item.key === row.key
                            ? applySuggestion(
                                { ...item, amountTouched: false },
                                item.vehicleCategoryId,
                                planId,
                              )
                            : item,
                        ),
                      );
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Plan (opcional)</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {formatMoney(p.price)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    value={row.amount}
                    onChange={(e) =>
                      updateRow(row.key, { amount: e.target.value, amountTouched: true })
                    }
                    placeholder="Valor mensual"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <input
          required
          value={membershipType}
          onChange={(e) => setMembershipType(e.target.value)}
          placeholder="Tipo de mensualidad *"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-slate-500">Inicio *</label>
            <input
              required
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Fin *</label>
            <input
              required
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={autoRenew}
            onChange={(e) => setAutoRenew(e.target.checked)}
          />
          Renovación automática
        </label>

        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Observaciones"
          rows={2}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        <div className="rounded-xl border border-teal-100 bg-teal-50 p-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
            Cobro por vehículo
          </p>
          <ul className="mt-2 space-y-1">
            {rows.map((row, index) => {
              const plate =
                row.mode === 'existing'
                  ? (clientVehicles.find((v) => v._id === row.vehicleId)?.plate ??
                    `Vehículo ${index + 1}`)
                  : normalizePlate(row.plate) || `Vehículo ${index + 1}`;
              return (
                <li key={row.key} className="flex justify-between gap-3">
                  <span className="font-mono">{plate}</span>
                  <span className="font-medium">{formatMoney(Number(row.amount) || 0)}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex justify-between border-t border-teal-200 pt-2 font-semibold text-teal-950">
            <span>Total mensualidad a cobrar</span>
            <span>{formatMoney(totalAmount)}</span>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={recordPayment}
            onChange={(e) => setRecordPayment(e.target.checked)}
          />
          Registrar pago ahora
        </label>
        {recordPayment && (
          <select
            value={selectedPaymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Método de pago *</option>
            {(methods ?? []).map((m) => (
              <option key={m.code} value={m.code}>
                {m.label}
              </option>
            ))}
          </select>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border px-3 py-1.5 text-sm">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={create.isPending}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
          >
            {create.isPending ? 'Guardando...' : 'Crear mensualidad'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function RenewMembershipModal({
  membershipId,
  groupId,
  onClose,
}: {
  membershipId?: string;
  groupId?: string;
  onClose: () => void;
}) {
  const detailId = groupId || membershipId;
  const { data: group, isLoading } = useMembershipGroupDetail(detailId);
  const renewSingle = useRenewMembership();
  const renewGroup = useRenewMembershipGroup();
  const { data: methods } = useOrgPaymentMethods();
  const [days, setDays] = useState('30');
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [recordPayment, setRecordPayment] = useState(true);
  const [method, setMethod] = useState('');
  const selectedMethod = method || methods?.[0]?.code || '';
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const amountFor = (membershipId: string, fallback: number) =>
    amounts[membershipId] ?? String(fallback ?? 0);

  const total = (group?.vehicles ?? []).reduce(
    (sum, vehicle) => sum + (Number(amountFor(vehicle.parkingMembershipId, vehicle.amount)) || 0),
    0,
  );
  const newEndDate = (() => {
    if (!group?.endDate) return null;
    const currentEnd = new Date(group.endDate);
    const base = currentEnd > new Date() ? currentEnd : new Date();
    const daysNum = Number(days) || 30;
    return new Date(base.getTime() + daysNum * 86400000);
  })();

  const pending = renewSingle.isPending || renewGroup.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          if (!group) return;
          try {
            const amountLines = group.vehicles.map((vehicle) => ({
              parkingMembershipId: vehicle.parkingMembershipId,
              amount: Number(amountFor(vehicle.parkingMembershipId, vehicle.amount)) || 0,
            }));
            const realGroupId = group.memberships[0]?.groupId;
            if (realGroupId) {
              await renewGroup.mutateAsync({
                groupId: String(realGroupId),
                payload: {
                  days: Number(days) || 30,
                  amounts: amountLines,
                  recordPayment,
                  method: recordPayment ? selectedMethod : undefined,
                  notes: notes || undefined,
                },
              });
            } else {
              const first = group.vehicles[0];
              await renewSingle.mutateAsync({
                id: first.parkingMembershipId,
                payload: {
                  days: Number(days) || 30,
                  amount: Number(amountFor(first.parkingMembershipId, first.amount)) || 0,
                  method: recordPayment ? selectedMethod : undefined,
                  recordPayment,
                  notes: notes || undefined,
                },
              });
            }
            onClose();
          } catch (err) {
            setError(extractError(err, 'No se pudo renovar'));
          }
        }}
      >
        <h2 className="text-lg font-semibold text-slate-900">Renovar mensualidad</h2>
        {isLoading || !group ? (
          <p className="text-sm text-slate-400">Cargando vehículos...</p>
        ) : (
          <>
            <p className="text-sm text-slate-500">
              {group.member?.name ?? 'Cliente'} · {group.vehicleCount} vehículo
              {group.vehicleCount === 1 ? '' : 's'}
            </p>
            <div>
              <label className="mb-1 block text-xs text-slate-500">Días a renovar *</label>
              <input
                required
                type="number"
                min="1"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-2 rounded-xl border border-slate-200 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Valor mensual por vehículo
              </p>
              {group.vehicles.map((vehicle) => (
                <label
                  key={vehicle.parkingMembershipId}
                  className="flex items-center gap-2 text-sm"
                >
                  <span className="w-28 font-mono">{vehicle.plate ?? '—'}</span>
                  <input
                    type="number"
                    min="0"
                    value={amountFor(vehicle.parkingMembershipId, vehicle.amount)}
                    onChange={(e) =>
                      setAmounts((prev) => ({
                        ...prev,
                        [vehicle.parkingMembershipId]: e.target.value,
                      }))
                    }
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
              ))}
            </div>
            <div className="rounded-xl border border-teal-100 bg-teal-50 p-3 text-sm">
              <div className="flex justify-between font-semibold text-teal-950">
                <span>Total a cobrar</span>
                <span>{formatMoney(total)}</span>
              </div>
              <p className="mt-1 text-xs text-teal-800">
                Nueva fecha de vencimiento:{' '}
                <strong>{newEndDate ? formatDate(newEndDate.toISOString()) : '—'}</strong>
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={recordPayment}
                onChange={(e) => setRecordPayment(e.target.checked)}
              />
              Registrar pago ahora
            </label>
            {recordPayment && (
              <select
                value={selectedMethod}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {(methods ?? []).map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas"
              rows={2}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border px-3 py-1.5 text-sm">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={pending || !group}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
          >
            {pending ? 'Renovando...' : 'Renovar'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function MembershipDetailPanel({
  membershipId,
  groupId,
  onClose,
  onEdit,
  onRenew,
  onChangeStatus,
}: {
  membershipId?: string;
  groupId?: string;
  onClose: () => void;
  onEdit: (membership: ParkingMembership) => void;
  onRenew: () => void;
  onChangeStatus: (status: MembershipStatus) => void;
}) {
  const detailId = groupId || membershipId;
  const { data, isLoading } = useMembershipGroupDetail(detailId);
  const changeStatus = useChangeMembershipStatus();
  const printMembership = usePrintMembership();
  const [statusError, setStatusError] = useState<string | null>(null);

  if (isLoading || !data) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-400">Cargando detalle...</p>
      </div>
    );
  }

  const group: MembershipGroup = data;
  const displayStatus = group.displayStatus ?? group.status ?? 'active';
  const firstMembership = group.memberships[0];
  const payments = group.payments ?? [];

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Mensualidad
          </p>
          <h2 className="text-xl font-semibold text-slate-900">{group.name ?? 'Mensualidad'}</h2>
          <p className="text-sm text-slate-500">
            {group.member?.name ?? '—'} · {group.vehicleCount} vehículo
            {group.vehicleCount === 1 ? '' : 's'}
          </p>
          <span
            className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${DISPLAY_STATUS_COLORS[displayStatus] ?? ''}`}
          >
            {DISPLAY_STATUS_LABELS[displayStatus] ?? displayStatus}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => firstMembership && onEdit(firstMembership)}
            className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={onRenew}
            className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50"
          >
            Renovar
          </button>
          <button
            type="button"
            disabled={printMembership.isPending || !firstMembership}
            onClick={() => {
              if (!firstMembership) return;
              void printMembership.mutateAsync({
                membershipId: firstMembership._id,
                type: 'membership_new',
                scope: 'group',
              });
            }}
            className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            {printMembership.isPending ? 'Imprimiendo...' : 'Imprimir recibo'}
          </button>
          <select
            value={group.status ?? 'active'}
            onChange={async (e) => {
              const status = e.target.value as MembershipStatus;
              setStatusError(null);
              try {
                for (const vehicle of group.vehicles) {
                  await changeStatus.mutateAsync({
                    id: vehicle.parkingMembershipId,
                    status,
                  });
                }
                onChangeStatus(status);
              } catch (err) {
                setStatusError(extractError(err, 'No se pudo cambiar el estado'));
              }
            }}
            className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
          >
            <option value="active">Activa</option>
            <option value="suspended">Suspendida</option>
            <option value="expired">Vencida</option>
            <option value="cancelled">Cancelada</option>
          </select>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
          >
            Cerrar
          </button>
        </div>
      </div>

      {statusError && <p className="text-sm text-red-600">{statusError}</p>}

      <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="text-slate-500">Tipo</dt>
          <dd className="font-medium">{group.membershipType ?? group.name ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Vigencia</dt>
          <dd className="font-medium">
            {group.startDate ? formatDate(group.startDate) : '—'} –{' '}
            {group.endDate ? formatDate(group.endDate) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Total mensual</dt>
          <dd className="font-medium">{formatMoney(group.totalAmount)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Auto-renovación</dt>
          <dd className="font-medium">{group.autoRenew ? 'Sí' : 'No'}</dd>
        </div>
      </dl>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Cobro por vehículo</h3>
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Placa</th>
                <th className="px-3 py-2">Categoría</th>
                <th className="px-3 py-2">Valor mensual</th>
                <th className="px-3 py-2">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {group.vehicles.map((vehicle) => {
                const vehicleStatus = vehicle.displayStatus ?? vehicle.status;
                return (
                  <tr key={vehicle.parkingMembershipId}>
                    <td className="px-3 py-2 font-mono">{vehicle.plate ?? '—'}</td>
                    <td className="px-3 py-2">{vehicle.vehicleCategoryName ?? '—'}</td>
                    <td className="px-3 py-2">{formatMoney(vehicle.amount)}</td>
                    <td className="px-3 py-2">
                      {DISPLAY_STATUS_LABELS[vehicleStatus] ?? vehicleStatus}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Pagos de la mensualidad</h3>
        {payments.length === 0 ? (
          <p className="text-sm text-slate-400">Sin pagos registrados</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Fecha</th>
                  <th className="px-3 py-2">Monto</th>
                  <th className="px-3 py-2">Método</th>
                  <th className="px-3 py-2">Tipo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-3 py-2 whitespace-nowrap">{formatDateTime(p.paidAt)}</td>
                    <td className="px-3 py-2">{formatMoney(p.amount)}</td>
                    <td className="px-3 py-2">{p.method}</td>
                    <td className="px-3 py-2 capitalize">{p.kind ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
