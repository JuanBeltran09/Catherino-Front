import { useState } from 'react';
import { CheckCircle2, Eye, FileSpreadsheet, Pencil, Plus } from 'lucide-react';
import { useBrands } from '../../hooks/useBrands';
import { useInvoices, useUpdateInvoiceStatus } from '../../hooks/useInvoices';
import { usePagination } from '../../hooks/usePagination';
import type { InvoiceStatus, PurchaseInvoice } from '../../types';
import { formatCOP, formatDate } from '../../utils/formatters';
import Button from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import { EmptyState, SkeletonGrid } from '../../components/ui/Feedback';
import { Select } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';
import PaginationBar from '../../components/ui/PaginationBar';
import SearchableSelect from '../../components/ui/SearchableSelect';
import CreateInvoiceModal from './CreateInvoiceModal';

export const InvoicesPage = () => {
  const [brandId, setBrandId] = useState('');
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | ''>('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<PurchaseInvoice | null>(
    null,
  );
  const [detailInvoice, setDetailInvoice] = useState<PurchaseInvoice | null>(
    null,
  );

  const { data: brands = [] } = useBrands();
  const { data: invoices = [], isLoading } = useInvoices({
    brandId,
    status: statusFilter,
  });
  const updateStatus = useUpdateInvoiceStatus();

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: paginatedInvoices,
  } = usePagination(invoices, {
    defaultPageSize: 10,
    resetDeps: [brandId, statusFilter],
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Facturas de Proveedores
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Registra compras con múltiples prendas/tallas, fechas límite y control de lotes.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingInvoice(null);
            setCreateOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Registrar Factura
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <SearchableSelect
            placeholder="Todas las marcas"
            searchPlaceholder="Buscar marca..."
            options={brands.map((b) => ({ value: b.id, label: b.name }))}
            value={brandId}
            onChange={setBrandId}
            allowClear
          />

          <Select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as InvoiceStatus | '')
            }
          >
            <option value="">Todos los estados</option>
            <option value="PENDIENTE">Pendientes</option>
            <option value="PAGADA">Pagadas</option>
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : invoices.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="w-6 h-6" />}
          title="Sin facturas registradas"
          description="Cuando registres una factura de proveedor, las prendas y tallas se cargarán automáticamente a tu inventario."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              Registrar primera factura
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {paginatedInvoices.map((inv) => {
            const overdue =
              inv.status === 'PENDIENTE' && new Date(inv.dueDate) < new Date();
            const totalUnits = inv.items.reduce((s, i) => s + i.quantity, 0);

            return (
              <Card
                key={inv.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 card-virtual-item"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold">
                      {inv.invoiceNumber}
                    </span>
                    <Badge tone="neutral">{inv.brand.name}</Badge>
                    <Badge
                      tone={
                        inv.status === 'PAGADA'
                          ? 'success'
                          : overdue
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {inv.status === 'PAGADA'
                        ? 'Pagada'
                        : overdue
                          ? 'Vencida'
                          : 'Pendiente'}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Registrada: {formatDate(inv.issueDate)} • Fecha límite:{' '}
                    <strong className={overdue ? 'text-red-500' : ''}>
                      {formatDate(inv.dueDate)}
                    </strong>{' '}
                    • {totalUnits} prendas ingresadas
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right mr-2">
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Valor Factura
                    </p>
                    <p className="font-display text-lg font-extrabold">
                      {formatCOP(inv.totalAmount)}
                    </p>
                  </div>

                  {inv.status === 'PENDIENTE' && (
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() =>
                        updateStatus.mutate({ id: inv.id, status: 'PAGADA' })
                      }
                      disabled={updateStatus.isPending}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Marcar Pagada
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingInvoice(inv);
                      setCreateOpen(true);
                    }}
                  >
                    <Pencil className="w-4 h-4" />
                    Editar
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDetailInvoice(inv)}
                  >
                    <Eye className="w-4 h-4" />
                    Detalle
                  </Button>
                </div>
              </Card>
            );
          })}
          </div>

          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50]}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            itemLabel="facturas"
          />
        </div>
      )}

      <CreateInvoiceModal
        isOpen={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setEditingInvoice(null);
        }}
        invoice={editingInvoice}
      />

      <Modal
        isOpen={Boolean(detailInvoice)}
        onClose={() => setDetailInvoice(null)}
        title={`Factura ${detailInvoice?.invoiceNumber ?? ''}`}
        subtitle={
          detailInvoice
            ? `${detailInvoice.brand.name} • Registrada el ${formatDate(detailInvoice.issueDate)}`
            : undefined
        }
        size="lg"
      >
        {detailInvoice && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[var(--color-surface-muted)] text-xs">
              <div>
                <span className="text-[var(--color-text-muted)] block">Estado</span>
                <span className="font-bold">{detailInvoice.status}</span>
              </div>
              <div>
                <span className="text-[var(--color-text-muted)] block">
                  Fecha Límite
                </span>
                <span className="font-bold">{formatDate(detailInvoice.dueDate)}</span>
              </div>
              <div>
                <span className="text-[var(--color-text-muted)] block">Total</span>
                <span className="font-bold text-[#e74c3c]">
                  {formatCOP(detailInvoice.totalAmount)}
                </span>
              </div>
              <div>
                <span className="text-[var(--color-text-muted)] block">
                  Pagada el
                </span>
                <span className="font-bold">
                  {detailInvoice.paidAt ? formatDate(detailInvoice.paidAt) : '—'}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-[var(--color-text-muted)] border-b border-[var(--color-border)]">
                  <tr>
                    <th className="py-2 pr-3">Producto</th>
                    <th className="py-2 px-3">Talla</th>
                    <th className="py-2 px-3 text-right">Cant.</th>
                    <th className="py-2 px-3 text-right">Costo Unit.</th>
                    <th className="py-2 pl-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {detailInvoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-3 font-medium">
                        {item.productVariant.product.name}
                      </td>
                      <td className="py-2.5 px-3 font-bold">
                        {item.productVariant.size}
                      </td>
                      <td className="py-2.5 px-3 text-right">{item.quantity}</td>
                      <td className="py-2.5 px-3 text-right">
                        {formatCOP(item.unitCost)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-bold">
                        {formatCOP(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default InvoicesPage;
