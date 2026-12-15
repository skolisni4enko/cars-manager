import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { extractErrorMessage, extractValidationErrors } from '../../api/client';
import {
  createManufacturer,
  getManufacturer,
  updateManufacturer,
} from '../../api/manufacturers';
import { FormErrorBanner, FormField, FormFooter, FormInput } from '../../components/ui/FormField';
import { ErrorAlert } from '../../components/ui/ListStates';
import { Modal } from '../../components/ui/Modal';
import { RelationPicker, type RelationOption } from '../../components/ui/RelationPicker';
import { useToast } from '../../hooks/useToast';
import { invalidateCatalogQueries } from '../../hooks/useUrlFilters';
import type { FilterMetadata, Manufacturer, ManufacturerPayload } from '../../types/models';

export interface ManufacturerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  manufacturer: Manufacturer | null;
  metadata?: FilterMetadata;
}

function ManufacturerFormBody({
  manufacturer,
  metadata,
  onClose,
  onPendingChange,
}: {
  manufacturer: Manufacturer | null;
  metadata?: FilterMetadata;
  onClose: () => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const isEditing = manufacturer !== null;
  const queryClient = useQueryClient();
  const toast = useToast();
  const formId = useId();
  const countryDatalistId = useId();

  const [name, setName] = useState(manufacturer?.name ?? '');
  const [country, setCountry] = useState(manufacturer?.country ?? '');
  const [dealerIds, setDealerIds] = useState<number[]>(
    () => manufacturer?.dealers?.map((item) => item.id) ?? [],
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const dealerOptions = useMemo<RelationOption[]>(() => {
    const map = new Map<number, RelationOption>();
    for (const item of metadata?.dealers ?? []) {
      map.set(item.id, { id: item.id, label: item.name, sublabel: `${item.city}, ${item.country}` });
    }
    for (const item of manufacturer?.dealers ?? []) {
      if (!map.has(item.id)) {
        map.set(item.id, { id: item.id, label: item.name, sublabel: `${item.city}, ${item.country}` });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [manufacturer?.dealers, metadata?.dealers]);

  const mutation = useMutation({
    mutationFn: (payload: ManufacturerPayload) =>
      isEditing ? updateManufacturer(manufacturer.id, payload) : createManufacturer(payload),
    onSuccess: async (savedManufacturer) => {
      await invalidateCatalogQueries(queryClient);
      toast.success(
        isEditing ? 'Manufacturer updated' : 'Manufacturer added',
        `"${savedManufacturer.name}" has been ${isEditing ? 'updated' : 'created'}.`,
      );
      onClose();
    },
    onError: (error) => {
      const validation = extractValidationErrors(error);
      if (Object.keys(validation).length > 0) {
        setFieldErrors(validation);
        setGeneralError(null);
        return;
      }
      const message = extractErrorMessage(
        error,
        isEditing ? 'Failed to update manufacturer.' : 'Failed to create manufacturer.',
      );
      setGeneralError(message);
      toast.error(isEditing ? 'Update failed' : 'Create failed', message);
    },
  });

  useEffect(() => {
    onPendingChange(mutation.isPending);
    return () => onPendingChange(false);
  }, [mutation.isPending, onPendingChange]);

  const clearError = (field: string) => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const key of Object.keys(next)) {
        if (key === field || key.startsWith(`${field}.`)) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  };

  const fieldError = (field: string): string | undefined => {
    if (fieldErrors[field]?.[0]) return fieldErrors[field][0];
    const nestedKey = Object.keys(fieldErrors).find((key) => key.startsWith(`${field}.`));
    return nestedKey ? fieldErrors[nestedKey]?.[0] : undefined;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setGeneralError(null);

    const trimmedCountry = country.trim();
    mutation.mutate({
      name: name.trim(),
      country: trimmedCountry !== '' ? trimmedCountry : null,
      dealer_ids: dealerIds,
    });
  };

  return (
    <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-4">
      <FormErrorBanner message={generalError} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField id={`${formId}-name`} label="Name" required error={fieldError('name')}>
          <FormInput
            id={`${formId}-name`}
            type="text"
            value={name}
            maxLength={255}
            disabled={mutation.isPending}
            onChange={(e) => {
              setName(e.target.value);
              clearError('name');
            }}
            placeholder="e.g. Toyota"
            hasError={Boolean(fieldError('name'))}
          />
        </FormField>

        <FormField id={`${formId}-country`} label="Country" error={fieldError('country')}>
          <FormInput
            id={`${formId}-country`}
            type="text"
            list={countryDatalistId}
            value={country}
            maxLength={100}
            disabled={mutation.isPending}
            onChange={(e) => {
              setCountry(e.target.value);
              clearError('country');
            }}
            placeholder="e.g. Japan (optional)"
            hasError={Boolean(fieldError('country'))}
          />
          <datalist id={countryDatalistId}>
            {(metadata?.countries ?? []).map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </FormField>
      </div>

      <RelationPicker
        label="Dealers"
        options={dealerOptions}
        selectedIds={dealerIds}
        onChange={(next) => {
          setDealerIds(next);
          clearError('dealer_ids');
        }}
        placeholder="Filter dealers by name or location..."
        emptyText="No dealers found"
        disabled={mutation.isPending}
        error={fieldError('dealer_ids')}
      />

      <FormFooter
        onCancel={onClose}
        submitLabel={isEditing ? 'Save changes' : 'Add manufacturer'}
        isSubmitting={mutation.isPending}
      />
    </form>
  );
}

export function ManufacturerFormModal({
  isOpen,
  onClose,
  manufacturer,
  metadata,
}: ManufacturerFormModalProps) {
  const isEditing = manufacturer !== null;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['manufacturer', manufacturer?.id],
    queryFn: ({ signal }) => getManufacturer(manufacturer!.id, signal),
    enabled: isOpen && isEditing,
  });

  const resolvedManufacturer = isEditing ? (detailQuery.data ?? null) : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeDisabled={isSubmitting}
      title={isEditing ? `Edit Manufacturer: ${manufacturer.name}` : 'Add New Manufacturer'}
      description={
        isEditing
          ? 'Update manufacturer information and linked dealerships.'
          : 'Register a new car manufacturer and optionally link partner dealers.'
      }
      size="lg"
    >
      {isEditing && detailQuery.isPending ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-sm text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" aria-hidden="true" />
          <span>Loading manufacturer details…</span>
        </div>
      ) : isEditing && detailQuery.isError ? (
        <ErrorAlert
          title="Failed to load manufacturer details"
          message={extractErrorMessage(detailQuery.error, 'Unable to fetch manufacturer relations.')}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <ManufacturerFormBody
          key={
            resolvedManufacturer
              ? `edit-${resolvedManufacturer.id}-${resolvedManufacturer.updated_at ?? ''}`
              : 'create'
          }
          manufacturer={resolvedManufacturer}
          metadata={metadata}
          onClose={onClose}
          onPendingChange={setIsSubmitting}
        />
      )}
    </Modal>
  );
}
