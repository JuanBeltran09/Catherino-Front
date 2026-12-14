import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  DollarSign,
  Download,
  Package,
  PackagePlus,
  PackageX,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useBrands } from '../../hooks/useBrands';
import { useCategories } from '../../hooks/useCategories';
import { usePagination } from '../../hooks/usePagination';
import {
  useDeleteProduct,
  useProducts,
  useUpdateVariantStock,
} from '../../hooks/useProducts';
import type { Product, ProductVariant } from '../../types';
import { formatCOP } from '../../utils/formatters';
import Button from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import {
  ConfirmDialog,
  EmptyState,
  SkeletonGrid,
} from '../../components/ui/Feedback';
import { Select } from '../../components/ui/FormControls';
import MarqueeText from '../../components/ui/MarqueeText';
import PaginationBar from '../../components/ui/PaginationBar';
import SearchableSelect from '../../components/ui/SearchableSelect';
import ProductFormModal from './ProductFormModal';

type StockTab = 'in_stock' | 'out_of_stock';

const ProductCard = React.memo(
  ({
    product,
    isOutOfStockTab,
    onEdit,
    onDelete,
    onAdjustStock,
  }: {
    product: Product;
    isOutOfStockTab: boolean;
    onEdit: (p: Product) => void;
    onDelete: (p: Product) => void;
    onAdjustStock: (variant: ProductVariant, nextStock: number) => void;
  }) => {
    const [variantsOpen, setVariantsOpen] = useState(false);

    const visibleVariants = product.variants.filter(
      (v) => v.stock > 0 || v.reservedStock > 0,
    );

    const sizeCounts = new Map<string, number>();
    for (const v of visibleVariants) {
      sizeCounts.set(v.size, (sizeCounts.get(v.size) ?? 0) + 1);
    }

    return (
      <Card className="p-5 flex flex-col justify-between gap-4 card-virtual-item overflow-hidden">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                {product.code && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)]">
                    {product.code}
                  </span>
                )}
                <Badge tone="neutral">{product.brand.name}</Badge>
                <Badge tone="info">{product.category.name}</Badge>
              </div>
              <MarqueeText
                text={product.name}
                as="h3"
                className="font-display text-base font-bold mt-2"
              />
              {product.color && (
                <p className="text-xs text-[var(--color-text-muted)] truncate">
                  Color: {product.color}
                </p>
              )}
            </div>

            <div className="text-right shrink-0">
              <Badge
                tone={
                  product.totalStock === 0
                    ? 'danger'
                    : product.totalStock <= 5
                      ? 'crimson'
                      : product.totalStock <= 10
                        ? 'warning'
                        : 'success'
                }
              >
                {product.totalStock === 0
                  ? 'Sin stock'
                  : `${product.totalStock} disp.`}
              </Badge>
              {product.totalReservedStock > 0 && (
                <p className="text-[11px] text-amber-600 font-semibold mt-1">
                  {product.totalReservedStock} en apartado
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 p-3 rounded-xl bg-[var(--color-surface-muted)] text-xs">
            <div>
              <span className="text-[var(--color-text-muted)] block">Compra</span>
              <span className="font-bold">{formatCOP(product.purchasePrice)}</span>
            </div>
            <div>
              <span className="text-[var(--color-text-muted)] block">Mínimo</span>
              <span className="font-bold">{formatCOP(product.minSalePrice)}</span>
            </div>
            <div>
              <span className="text-[var(--color-text-muted)] block">Venta</span>
              <span className="font-bold text-[#e74c3c]">
                {formatCOP(product.salePrice)}
              </span>
            </div>
          </div>

          {/* Acordeón desplegable de Tallas y Lotes */}
          <div className="mt-4 rounded-xl border border-[var(--color-border)] overflow-hidden">
            <button
              type="button"
              onClick={() => setVariantsOpen((prev) => !prev)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[var(--color-surface-muted)] hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors text-xs font-semibold cursor-pointer"
              aria-expanded={variantsOpen}
            >
              <span className="flex items-center gap-2 truncate">
                <span>Tallas y Lotes ({visibleVariants.length})</span>
                {!variantsOpen && visibleVariants.length > 0 && (
                  <span className="text-[11px] font-normal text-[var(--color-text-muted)] truncate">
                    {visibleVariants
                      .slice(0, 4)
                      .map((v) => `${v.size}:${v.stock}`)
                      .join(' • ')}
                    {visibleVariants.length > 4 ? '…' : ''}
                  </span>
                )}
              </span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${
                  variantsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {variantsOpen && (
              <div className="p-3 bg-[var(--color-surface)] border-t border-[var(--color-border)]">
                {visibleVariants.length === 0 ? (
                  <p className="text-xs text-[var(--color-text-muted)] text-center py-2">
                    Sin tallas con stock disponible. Pulsa "Reponer stock" o registra una factura para sumar unidades.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {visibleVariants.map((v) => {
                      const hasMultipleLots = (sizeCounts.get(v.size) ?? 0) > 1;
                      return (
                        <div
                          key={v.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-xs"
                        >
                          <span className="font-bold">{v.size}</span>
                          {hasMultipleLots && (
                            <span className="text-[10px] text-amber-600 font-semibold">
                              ({formatCOP(v.purchasePrice)})
                            </span>
                          )}
                          <span className="text-[var(--color-text-muted)]">•</span>
                          <button
                            type="button"
                            onClick={() =>
                              onAdjustStock(v, Math.max(0, v.stock - 1))
                            }
                            disabled={v.stock === 0}
                            className="w-6 h-6 rounded bg-white dark:bg-slate-800 border border-[var(--color-border)] hover:bg-slate-100 disabled:opacity-40 font-bold cursor-pointer"
                            title="Restar 1"
                          >
                            -
                          </button>
                          <span className="font-bold min-w-[16px] text-center">
                            {v.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdjustStock(v, v.stock + 1)}
                            className="w-6 h-6 rounded bg-white dark:bg-slate-800 border border-[var(--color-border)] hover:bg-slate-100 font-bold cursor-pointer"
                            title="Sumar 1"
                          >
                            +
                          </button>
                          {v.reservedStock > 0 && (
                            <span className="text-[10px] text-amber-600 font-semibold">
                              +{v.reservedStock} ap.
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
          {isOutOfStockTab ? (
            <Button size="sm" variant="primary" onClick={() => onEdit(product)}>
              <PackagePlus className="w-3.5 h-3.5" />
              Reponer stock
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => onEdit(product)}>
              <Pencil className="w-3.5 h-3.5" />
              Editar
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => onDelete(product)}>
            <Trash2 className="w-4 h-4 text-red-500" />
          </Button>
        </div>
      </Card>
    );
  },
);
ProductCard.displayName = 'ProductCard';

export const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const stockTab: StockTab =
    searchParams.get('vista') === 'sin-stock' ? 'out_of_stock' : 'in_stock';

  const setStockTab = (tab: StockTab) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tab === 'out_of_stock') {
        next.set('vista', 'sin-stock');
      } else {
        next.delete('vista');
      }
      return next;
    });
    if (tab === 'out_of_stock') {
      setLowStockOnly(false);
    }
  };

  const [search, setSearch] = useState('');
  const [brandId, setBrandId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [toDelete, setToDelete] = useState<Product | null>(null);

  const { data: brands = [] } = useBrands();
  const { data: categories = [] } = useCategories();

  // Consultamos todos los productos activos que coinciden con búsqueda/marca/categoría/talla
  // y separamos con precisión Con Stock vs Sin Stock en dos apartados independientes
  const { data: allFilteredProducts = [], isLoading } = useProducts({
    search,
    brandId,
    categoryId,
    size: sizeFilter,
    stockStatus: 'all',
  });

  const inStockProducts = useMemo(() => {
    const withStock = allFilteredProducts.filter((p) => p.totalStock > 0);
    if (lowStockOnly) {
      return withStock.filter((p) => p.totalStock <= 10);
    }
    return withStock;
  }, [allFilteredProducts, lowStockOnly]);

  const outOfStockProducts = useMemo(
    () => allFilteredProducts.filter((p) => p.totalStock === 0),
    [allFilteredProducts],
  );

  const activeList =
    stockTab === 'out_of_stock' ? outOfStockProducts : inStockProducts;

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
  } = usePagination(activeList, {
    defaultPageSize: 12,
    resetDeps: [stockTab, search, brandId, categoryId, sizeFilter, lowStockOnly],
  });

  const updateStock = useUpdateVariantStock();
  const deleteProduct = useDeleteProduct();

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    allFilteredProducts.forEach((p) => p.variants.forEach((v) => set.add(v.size)));
    return Array.from(set).sort();
  }, [allFilteredProducts]);

  const inventoryStats = useMemo(() => {
    let valueAtCost = 0;
    let valueAtSale = 0;
    let totalUnits = 0;
    let totalReserved = 0;
    for (const p of allFilteredProducts) {
      for (const v of p.variants) {
        valueAtCost += v.purchasePrice * v.stock;
        valueAtSale += v.effectiveSalePrice * v.stock;
        totalUnits += v.stock;
        totalReserved += v.reservedStock;
      }
    }
    return { valueAtCost, valueAtSale, totalUnits, totalReserved };
  }, [allFilteredProducts]);

  const brandOptions = useMemo(
    () => brands.map((b) => ({ value: b.id, label: b.name })),
    [brands],
  );
  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: c.id, label: c.name })),
    [categories],
  );

  const handleEdit = useCallback((p: Product) => {
    setEditing(p);
    setFormOpen(true);
  }, []);

  const handleCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const handleAdjustStock = useCallback(
    (variant: ProductVariant, nextStock: number) => {
      updateStock.mutate({ variantId: variant.id, stock: nextStock });
    },
    [updateStock],
  );

  const exportCsv = () => {
    const headers = [
      'Código',
      'Nombre',
      'Marca',
      'Categoría',
      'Talla',
      'Costo Compra',
      'Precio Mínimo',
      'Precio Venta',
      'Stock Disponible',
      'Stock Apartado',
    ];
    const rows = activeList.flatMap((p) =>
      p.variants.length > 0
        ? p.variants.map((v) => [
            p.code ?? '',
            p.name,
            p.brand.name,
            p.category.name,
            v.size,
            v.purchasePrice,
            v.effectiveMinSalePrice,
            v.effectiveSalePrice,
            v.stock,
            v.reservedStock,
          ])
        : [
            [
              p.code ?? '',
              p.name,
              p.brand.name,
              p.category.name,
              'Sin stock',
              p.purchasePrice,
              p.minSalePrice,
              p.salePrice,
              0,
              0,
            ],
          ],
    );
    const csv = [
      headers.join(','),
      ...rows.map((r) =>
        r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','),
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventario_${stockTab === 'out_of_stock' ? 'sin_stock' : 'catherino'}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Inventario de Productos
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Control por talla, marca, categoría y lotes de costo de compra.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={exportCsv}
            disabled={activeList.length === 0}
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="w-4 h-4" />
            Nuevo Producto
          </Button>
        </div>
      </div>

      {/* Valor de Inventario */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--color-text-muted)]">
              Valor Inventario (al Costo)
            </p>
            <p className="font-display text-xl font-extrabold mt-0.5">
              {formatCOP(inventoryStats.valueAtCost)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
            <DollarSign className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--color-text-muted)]">
              Valor Potencial de Venta
            </p>
            <p className="font-display text-xl font-extrabold text-[#e74c3c] mt-0.5">
              {formatCOP(inventoryStats.valueAtSale)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#fdecea] dark:bg-red-950/50 text-[#e74c3c]">
            <DollarSign className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--color-text-muted)]">
              Existencias Totales
            </p>
            <p className="font-display text-xl font-extrabold mt-0.5">
              {inventoryStats.totalUnits} und.
            </p>
            <p className="text-[11px] text-[var(--color-text-muted)]">
              {inStockProducts.length} con stock • {outOfStockProducts.length} sin stock
              {inventoryStats.totalReserved > 0
                ? ` • ${inventoryStats.totalReserved} en apartado`
                : ''}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600">
            <Package className="w-5 h-5" />
          </div>
        </Card>
      </section>

      {/* Apartados: Con Stock vs Sin Stock */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStockTab('in_stock')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-bold transition-all cursor-pointer ${
            stockTab === 'in_stock'
              ? 'bg-[#e74c3c] text-white shadow-md shadow-[#e74c3c]/25'
              : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] hover:border-[#e74c3c]'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Con Stock</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
              stockTab === 'in_stock'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)]'
            }`}
          >
            {inStockProducts.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStockTab('out_of_stock')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-bold transition-all cursor-pointer ${
            stockTab === 'out_of_stock'
              ? 'bg-[#1a1a1a] text-white dark:bg-red-600 shadow-md'
              : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] hover:border-red-500'
          }`}
        >
          <PackageX className="w-4 h-4" />
          <span>Sin Stock</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
              stockTab === 'out_of_stock'
                ? 'bg-white/20 text-white'
                : outOfStockProducts.length > 0
                  ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)]'
            }`}
          >
            {outOfStockProducts.length}
          </span>
        </button>
      </div>

      {/* Filtros */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, código o color..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[#e74c3c]/40"
            />
          </div>

          <SearchableSelect
            placeholder="Todas las marcas"
            searchPlaceholder="Buscar marca..."
            options={brandOptions}
            value={brandId}
            onChange={setBrandId}
            allowClear
          />

          <SearchableSelect
            placeholder="Todas las categorías"
            searchPlaceholder="Buscar categoría..."
            options={categoryOptions}
            value={categoryId}
            onChange={setCategoryId}
            allowClear
          />

          <div className="flex items-center gap-2">
            <Select
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
            >
              <option value="">Talla</option>
              {availableSizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            {stockTab === 'in_stock' && (
              <button
                type="button"
                onClick={() => setLowStockOnly((prev) => !prev)}
                className={`px-3 py-2.5 min-h-[44px] rounded-xl border text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                  lowStockOnly
                    ? 'bg-[#e74c3c] text-white border-[#e74c3c]'
                    : 'border-[var(--color-border)] hover:border-[#e74c3c]'
                }`}
              >
                Bajo stock
              </button>
            )}
          </div>
        </div>
      </Card>

      {isLoading ? (
        <SkeletonGrid count={6} />
      ) : activeList.length === 0 ? (
        stockTab === 'out_of_stock' ? (
          <EmptyState
            icon={<Package className="w-6 h-6 text-emerald-500" />}
            title="No tienes productos sin stock"
            description="Todas las referencias que coinciden con los filtros tienen unidades disponibles."
            action={
              <Button variant="outline" onClick={() => setStockTab('in_stock')}>
                Ver productos con stock
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title="No hay productos con stock que coincidan"
            description="Registra tus productos existentes, revisa el apartado Sin Stock o ingresa una factura de proveedor."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {outOfStockProducts.length > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => setStockTab('out_of_stock')}
                  >
                    Ver Sin Stock ({outOfStockProducts.length})
                  </Button>
                )}
                <Button onClick={handleCreate}>Agregar producto</Button>
              </div>
            }
          />
        )
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {paginatedItems.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isOutOfStockTab={stockTab === 'out_of_stock'}
                onEdit={handleEdit}
                onDelete={setToDelete}
                onAdjustStock={handleAdjustStock}
              />
            ))}
          </div>

          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            pageSizeOptions={[12, 24, 48]}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            itemLabel={
              stockTab === 'out_of_stock'
                ? 'productos sin stock'
                : 'productos con stock'
            }
          />
        </div>
      )}

      <ProductFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        product={editing}
      />

      <ConfirmDialog
        isOpen={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            await deleteProduct.mutateAsync(toDelete.id);
            setToDelete(null);
          } catch {
            // Toast ya mostrado
          }
        }}
        title="Eliminar Producto"
        message={
          toDelete
            ? `¿Eliminar "${toDelete.name}"? Si tiene historial de ventas o facturas, se archivará preservando los registros contables.`
            : ''
        }
        confirmLabel="Eliminar"
        loading={deleteProduct.isPending}
        loadingLabel="Eliminando producto..."
      />
    </div>
  );
};

export default ProductsPage;
