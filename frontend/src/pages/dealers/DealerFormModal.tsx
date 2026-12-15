import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { extractErrorMessage, extractValidationErrors } from '../../api/client';
import { createDealer, updateDealer } from '../../api/dealers';
import { FormErrorBanner, FormField, FormFooter, FormInput } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { RelationPicker, type RelationOption } from '../../components/ui/RelationPicker';
import { useToast } from '../../hooks/useToast';
import { invalidateCatalogQueries } from '../../hooks/useUrlFilters';
import type { Dealer, DealerPayload, FilterMetadata } from '../../types/models';

export interface DealerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  dealer: Dealer | null;
  metadata?: FilterMetadata;
}

function DealerFormBody({
  dealer,
  metadata,
  onClose,
  onPendingChange,
}: {
  dealer: Dealer | null;
  metadata?: FilterMetadata;
  onClose: () => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const isEditing = dealer !== null;
  const queryClient = useQueryClient();
  const toast = useToast();
  const formId = useId();
  const cityDatalistId = useId();
  const countryDatalistId = useId();

  const [name, setName] = useState(dealer?.name ?? '');
  const [city, setCity] = useState(dealer?.city ?? '');
  const [country, setCountry] = useState(dealer?.country ?? '');
  const [employeesInput, setEmployeesInput] = useState(dealer ? String(dealer.employees_count) : '0');
  const [manufacturerIds, setManufacturerIds] = useState<number[]>(
    () => dealer?.manufacturers?.map((item) => item.id) ?? [],
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const manufacturerOptions = useMemo<RelationOption[]>(() => {
    const map = new Map<number, string>();
    for (const item of metadata?.manufacturers ?? []) {
      map.set(item.id, item.name);
    }
    for (const item of dealer?.manufacturers ?? []) {
      if (!map.has(item.id)) {
        map.set(item.id, item.name);
      }
    }
    return Array.from(map.entries())
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [dealer?.manufacturers, metadata?.manufacturers]);

  const mutation = useMutation({
    mutationFn: (payload: DealerPayload) =>
      isEditing ? updateDealer(dealer.id, payload) : createDealer(payload),
    onSuccess: async (savedDealer) => {
      await invalidateCatalogQueries(queryClient);
      toast.success(
        isEditing ? 'Dealer updated' : 'Dealer added',
        `"${savedDealer.name}" has been ${isEditing ? 'updated' : 'created'}.`,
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
        isEditing ? 'Failed to update dealer.' : 'Failed to create dealer.',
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

    const trimmedEmployees = employeesInput.trim();
    const parsedEmployees = Number(trimmedEmployees);
    if (trimmedEmployees === '' || !/^\d+$/.test(trimmedEmployees) || !Number.isSafeInteger(parsedEmployees)) {
      setFieldErrors({ employees_count: ['Please enter a valid non-negative number of employees.'] });
      return;
    }

    mutation.mutate({
      name: name.trim(),
      city: city.trim(),
      country: country.trim(),
      employees_count: parsedEmployees,
      manufacturer_ids: manufacturerIds,
    });
  };

  return (
    <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-4">
      <FormErrorBanner message={generalError} />

      <FormField id={`${formId}-name`} label="Dealer Name" required error={fieldError('name')}>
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
          placeholder="e.g. AutoHub Kyiv"
          hasError={Boolean(fieldError('name'))}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField id={`${formId}-city`} label="City" required error={fieldError('city')}>
          <FormInput
            id={`${formId}-city`}
            type="text"
            list={cityDatalistId}
            value={city}
            maxLength={100}
            disabled={mutation.isPending}
            onChange={(e) => {
              setCity(e.target.value);
              clearError('city');
            }}
            placeholder="e.g. Kyiv"
            hasError={Boolean(fieldError('city'))}
          />
          <datalist id={cityDatalistId}>
            {(metadata?.cities ?? []).map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </FormField>

        <FormField id={`${formId}-country`} label="Country" required error={fieldError('country')}>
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
            placeholder="e.g. Ukraine"
            hasError={Boolean(fieldError('country'))}
          />
          <datalist id={countryDatalistId}>
            {(metadata?.countries ?? []).map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </FormField>

        <FormField
          id={`${formId}-employees`}
          label="Employees"
          required
          error={fieldError('employees_count')}
        >
          <FormInput
            id={`${formId}-employees`}
            type="number"
            min={0}
            max={1000000}
            step={1}
            inputMode="numeric"
            value={employeesInput}
            disabled={mutation.isPending}
            onChange={(e) => {
              setEmployeesInput(e.target.value);
              clearError('employees_count');
            }}
            hasError={Boolean(fieldError('employees_count'))}
          />
        </FormField>
      </div>

      <RelationPicker
        label="Manufacturers"
        options={manufacturerOptions}
        selectedIds={manufacturerIds}
        onChange={(next) => {
          setManufacturerIds(next);
          clearError('manufacturer_ids');
        }}
        placeholder="Filter manufacturers..."
        emptyText="No manufacturers found"
        disabled={mutation.isPending}
        error={fieldError('manufacturer_ids')}
      />

      <FormFooter
        onCancel={onClose}
        submitLabel={isEditing ? 'Save changes' : 'Add dealer'}
        isSubmitting={mutation.isPending}
      />
    </form>
  );
}

export function DealerFormModal({ isOpen, onClose, dealer, metadata }: DealerFormModalProps) {
  const isEditing = dealer !== null;
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeDisabled={isSubmitting}
      title={isEditing ? `Edit Dealer: ${dealer.name}` : 'Add New Dealer'}
      description={
        isEditing
          ? 'Update dealership details, headcount, and manufacturer partnerships.'
          : 'Create a new dealership and link its manufacturer partnerships.'
      }
      size="lg"
    >
      <DealerFormBody
        key={dealer ? `edit-${dealer.id}-${dealer.updated_at ?? ''}` : 'create'}
        dealer={dealer}
        metadata={metadata}
        onClose={onClose}
        onPendingChange={setIsSubmitting}
      />
    </Modal>
  );
}
