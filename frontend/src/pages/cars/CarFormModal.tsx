import { useEffect, useId, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCar, updateCar } from '../../api/cars';
import { extractErrorMessage, extractValidationErrors } from '../../api/client';
import {
  FormErrorBanner,
  FormField,
  FormFooter,
  FormInput,
  FormSelect,
} from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { CAR_SIZE_OPTIONS, FUEL_TYPE_OPTIONS } from '../../constants/cars';
import { useToast } from '../../hooks/useToast';
import { invalidateCatalogQueries } from '../../hooks/useUrlFilters';
import type { Car, CarPayload, CarSize, FilterMetadata, FuelType } from '../../types/models';

export interface CarFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  car: Car | null;
  metadata?: FilterMetadata;
}

function CarFormBody({
  car,
  metadata,
  onClose,
  onPendingChange,
}: {
  car: Car | null;
  metadata?: FilterMetadata;
  onClose: () => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const isEditing = car !== null;
  const queryClient = useQueryClient();
  const toast = useToast();
  const formId = useId();
  const colorDatalistId = useId();

  const [model, setModel] = useState(car?.model ?? '');
  const [manufacturerId, setManufacturerId] = useState(car ? String(car.manufacturer_id) : '');
  const [dealerId, setDealerId] = useState(car ? String(car.dealer_id) : '');
  const [size, setSize] = useState<CarSize>(car?.size ?? 'sedan');
  const [color, setColor] = useState(car?.color ?? '');
  const [fuel, setFuel] = useState<FuelType>(car?.fuel ?? 'petrol');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const sizeOptions = metadata?.sizes.length ? metadata.sizes : CAR_SIZE_OPTIONS;
  const fuelOptions = metadata?.fuels.length ? metadata.fuels : FUEL_TYPE_OPTIONS;

  const mutation = useMutation({
    mutationFn: (payload: CarPayload) =>
      isEditing ? updateCar(car.id, payload) : createCar(payload),
    onSuccess: async (savedCar) => {
      await invalidateCatalogQueries(queryClient);
      toast.success(
        isEditing ? 'Car updated' : 'Car added',
        `"${savedCar.model}" has been ${isEditing ? 'updated' : 'added to inventory'}.`,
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
        isEditing ? 'Failed to update car.' : 'Failed to create car.',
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
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setGeneralError(null);

    const parsedManufacturerId = manufacturerId !== '' ? Number(manufacturerId) : NaN;
    const parsedDealerId = dealerId !== '' ? Number(dealerId) : NaN;
    const clientErrors: Record<string, string[]> = {};

    if (!Number.isSafeInteger(parsedManufacturerId) || parsedManufacturerId < 1) {
      clientErrors.manufacturer_id = ['Please select a manufacturer.'];
    }
    if (!Number.isSafeInteger(parsedDealerId) || parsedDealerId < 1) {
      clientErrors.dealer_id = ['Please select a dealer.'];
    }
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    mutation.mutate({
      model: model.trim(),
      manufacturer_id: parsedManufacturerId,
      dealer_id: parsedDealerId,
      size,
      color: color.trim(),
      fuel,
    });
  };

  const fieldError = (field: string) => fieldErrors[field]?.[0];

  return (
    <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-4">
      <FormErrorBanner message={generalError} />

      <FormField id={`${formId}-model`} label="Model" required error={fieldError('model')}>
        <FormInput
          id={`${formId}-model`}
          type="text"
          value={model}
          maxLength={255}
          disabled={mutation.isPending}
          onChange={(e) => {
            setModel(e.target.value);
            clearError('model');
          }}
          placeholder="e.g. RAV4 Hybrid"
          hasError={Boolean(fieldError('model'))}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id={`${formId}-manufacturer`}
          label="Manufacturer"
          required
          error={fieldError('manufacturer_id')}
        >
          <FormSelect
            id={`${formId}-manufacturer`}
            value={manufacturerId}
            disabled={mutation.isPending}
            onChange={(e) => {
              setManufacturerId(e.target.value);
              clearError('manufacturer_id');
            }}
            hasError={Boolean(fieldError('manufacturer_id'))}
          >
            <option value="">Select manufacturer…</option>
            {(metadata?.manufacturers ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </FormSelect>
        </FormField>

        <FormField id={`${formId}-dealer`} label="Dealer" required error={fieldError('dealer_id')}>
          <FormSelect
            id={`${formId}-dealer`}
            value={dealerId}
            disabled={mutation.isPending}
            onChange={(e) => {
              setDealerId(e.target.value);
              clearError('dealer_id');
            }}
            hasError={Boolean(fieldError('dealer_id'))}
          >
            <option value="">Select dealer…</option>
            {(metadata?.dealers ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.city}, {item.country})
              </option>
            ))}
          </FormSelect>
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField id={`${formId}-size`} label="Size" required error={fieldError('size')}>
          <FormSelect
            id={`${formId}-size`}
            value={size}
            disabled={mutation.isPending}
            onChange={(e) => {
              setSize(e.target.value as CarSize);
              clearError('size');
            }}
            hasError={Boolean(fieldError('size'))}
          >
            {sizeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FormSelect>
        </FormField>

        <FormField id={`${formId}-color`} label="Color" required error={fieldError('color')}>
          <FormInput
            id={`${formId}-color`}
            type="text"
            list={colorDatalistId}
            value={color}
            maxLength={50}
            disabled={mutation.isPending}
            onChange={(e) => {
              setColor(e.target.value);
              clearError('color');
            }}
            placeholder="e.g. Pearl White"
            hasError={Boolean(fieldError('color'))}
          />
          <datalist id={colorDatalistId}>
            {(metadata?.colors ?? []).map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </FormField>

        <FormField id={`${formId}-fuel`} label="Fuel" required error={fieldError('fuel')}>
          <FormSelect
            id={`${formId}-fuel`}
            value={fuel}
            disabled={mutation.isPending}
            onChange={(e) => {
              setFuel(e.target.value as FuelType);
              clearError('fuel');
            }}
            hasError={Boolean(fieldError('fuel'))}
          >
            {fuelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FormSelect>
        </FormField>
      </div>

      <FormFooter
        onCancel={onClose}
        submitLabel={isEditing ? 'Save changes' : 'Add car'}
        isSubmitting={mutation.isPending}
      />
    </form>
  );
}

export function CarFormModal({ isOpen, onClose, car, metadata }: CarFormModalProps) {
  const isEditing = car !== null;
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeDisabled={isSubmitting}
      title={isEditing ? `Edit Car: ${car.model}` : 'Add New Car'}
      description={
        isEditing
          ? 'Update car specifications, dealer assignment, or manufacturer.'
          : 'Add a new car to inventory. Dealer and manufacturer will be linked automatically.'
      }
      size="lg"
    >
      <CarFormBody
        key={car ? `edit-${car.id}-${car.updated_at ?? ''}` : 'create'}
        car={car}
        metadata={metadata}
        onClose={onClose}
        onPendingChange={setIsSubmitting}
      />
    </Modal>
  );
}
