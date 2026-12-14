import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateBrand } from '../../hooks/useBrands';
import type { Brand } from '../../types';
import Button from '../ui/Button';
import { Input } from '../ui/FormControls';
import Modal from '../ui/Modal';

const schema = z.object({
  name: z.string().trim().min(1, 'El nombre de la marca es obligatorio'),
  contactInfo: z.string().trim().optional(),
});

type FormValues = z.infer<typeof schema>;

export const QuickBrandModal = ({
  isOpen,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (brand: Brand) => void;
}) => {
  const createBrand = useCreateBrand();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', contactInfo: '' },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      const created = await createBrand.mutateAsync(values);
      reset();
      onCreated(created);
      onClose();
    } catch {
      // Toast ya mostrado
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Nueva Marca / Proveedor"
      subtitle="Se guardará y seleccionará sin perder los datos del formulario actual."
      size="sm"
      isSubmitting={createBrand.isPending}
      submittingLabel="Creando marca..."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          id="quick-brand-name"
          label="Nombre de la Marca *"
          placeholder="Ej: Naga, Concorde, Patprimo"
          {...register('name')}
          error={errors.name?.message}
          autoFocus
        />
        <Input
          id="quick-brand-contact"
          label="Contacto / Teléfono (opcional)"
          placeholder="Ej: 310 000 0000"
          {...register('contactInfo')}
          error={errors.contactInfo?.message}
        />
        <div className="flex justify-end gap-3 pt-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={createBrand.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            loading={createBrand.isPending}
            loadingText="Creando marca..."
          >
            Crear y Seleccionar
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default QuickBrandModal;
