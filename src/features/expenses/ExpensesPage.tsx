import { useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react';
import {
  useCreateExpense,
  useCreateRecurringTemplate,
  useDeleteExpense,
  useDeleteRecurringTemplate,
  useExpenses,
  usePayRecurringExpense,
  useRecurringExpenses,
} from '../../hooks/useExpenses';
import { usePagination } from '../../hooks/usePagination';
import type {
  DateRangePeriod,
  DirectPaymentMethod,
  RecurrenceFrequency,
  RecurringExpenseStatus,
} from '../../types';
import {
  formatCOP,
  formatDate,
  toLocalDateInputValue,
} from '../../utils/formatters';
import PaymentMethodSelector from '../../components/PaymentMethodSelector';
import Button from '../../components/ui/Button';
import CurrencyInput from '../../components/ui/CurrencyInput';
import { Badge, Card } from '../../components/ui/Card';
import { ConfirmDialog, EmptyState, SkeletonGrid } from '../../components/ui/Feedback';
import { Input, Select } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';
import PaginationBar from '../../components/ui/PaginationBar';

export const ExpensesPage = () => {
  const [refDate, setRefDate] = useState(toLocalDateInputValue());
  const [period, setPeriod] = useState<DateRangePeriod>('month');
  const [startDate, setStartDate] = useState(toLocalDateInputValue());
  const [endDate, setEndDate] = useState(toLocalDateInputValue());

  const { data: recurring = [], isLoading: loadingRecurring } =
    useRecurringExpenses(refDate);
  const { data: expenses = [], isLoading: loadingExpenses } = useExpenses({
    period,
    date: period !== 'custom' ? refDate : undefined,
    startDate: period === 'custom' ? startDate : undefined,
    endDate: period === 'custom' ? endDate : undefined,
  });

  const createExpense = useCreateExpense();
  const deleteExpense = useDeleteExpense();
  const createTemplate = useCreateRecurringTemplate();
  const deleteTemplate = useDeleteRecurringTemplate();
  const payRecurring = usePayRecurringExpense();

  // Modal Gasto Directo
  const [directOpen, setDirectOpen] = useState(false);
  const [concept, setConcept] = useState('');
  const [category, setCategory] = useState('Refrigerios');
  const [amount, setAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<DirectPaymentMethod>('EFECTIVO');
  const [nequiAcc, setNequiAcc] = useState('');
  const [nequiErr, setNequiErr] = useState('');

  // Modal Nueva Plantilla Recurrente
  const [tplOpen, setTplOpen] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplCategory, setTplCategory] = useState('Servicios Públicos');
  const [tplAmount, setTplAmount] = useState(0);
  const [tplFreq, setTplFreq] = useState<RecurrenceFrequency>('MENSUAL');
  const [tplDueDay, setTplDueDay] = useState(15);

  // Modal Pagar Recurrente
  const [payTarget, setPayTarget] = useState<{
    template: RecurringExpenseStatus;
    periodKey: string;
  } | null>(null);
  const [recAmount, setRecAmount] = useState(0);
  const [recMethod, setRecMethod] = useState<DirectPaymentMethod>('EFECTIVO');
  const [recNequi, setRecNequi] = useState('');
  const [recNequiErr, setRecNequiErr] = useState('');
  const [updateEstimated, setUpdateEstimated] = useState(false);

  const [expenseToDelete, setExpenseToDelete] = useState<string | null>(null);
  const [tplToDelete, setTplToDelete] = useState<string | null>(null);

  const handleCreateDirect = async () => {
    if (!concept.trim() || amount <= 0) return;
    if (payMethod === 'NEQUI' && !nequiAcc.trim()) {
      setNequiErr('Indica la cuenta Nequi usada.');
      return;
    }
    setNequiErr('');
    try {
      await createExpense.mutateAsync({
        concept: concept.trim(),
        category: category.trim() || 'Otros',
        amount,
        paymentMethod: payMethod,
        nequiAccount: payMethod === 'NEQUI' ? nequiAcc.trim() : undefined,
      });
      setConcept('');
      setAmount(0);
      setNequiAcc('');
      setDirectOpen(false);
    } catch {
      // Toast ya mostrado
    }
  };

  const handleCreateTemplate = async () => {
    if (!tplName.trim() || tplAmount < 0) return;
    try {
      await createTemplate.mutateAsync({
        name: tplName.trim(),
        category: tplCategory.trim() || 'Servicios Públicos',
        estimatedAmount: tplAmount,
        frequency: tplFreq,
        dueDay: tplDueDay || undefined,
      });
      setTplName('');
      setTplAmount(0);
      setTplOpen(false);
    } catch {
      // Toast ya mostrado
    }
  };

  const openPayRecurring = (
    template: RecurringExpenseStatus,
    periodKey: string,
  ) => {
    setPayTarget({ template, periodKey });
    setRecAmount(template.estimatedAmount);
    setRecMethod('EFECTIVO');
    setRecNequi('');
    setRecNequiErr('');
    setUpdateEstimated(false);
  };

  const handlePayRecurring = async () => {
    if (!payTarget || recAmount <= 0) return;
    if (recMethod === 'NEQUI' && !recNequi.trim()) {
      setRecNequiErr('Indica la cuenta Nequi usada.');
      return;
    }
    setRecNequiErr('');

    try {
      await payRecurring.mutateAsync({
        id: payTarget.template.id,
        amount: recAmount,
        paymentMethod: recMethod,
        nequiAccount: recMethod === 'NEQUI' ? recNequi.trim() : undefined,
        periodKey: payTarget.periodKey,
        updateEstimatedAmount: updateEstimated,
      });
      setPayTarget(null);
    } catch {
      // Toast ya mostrado
    }
  };

  const totalPeriodExpenses = expenses.reduce((s, e) => s + e.amount, 0);

  const recurringPagination = usePagination(recurring, {
    defaultPageSize: 8,
    resetDeps: [refDate],
  });

  const expensesPagination = usePagination(expenses, {
    defaultPageSize: 10,
    resetDeps: [period, refDate, startDate, endDate],
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Control de Gastos
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Gastos directos inmediatos y gastos recurrentes (arriendo, luz, agua, internet) con confirmación por período.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setTplOpen(true)}>
            <CalendarClock className="w-4 h-4" />
            Nuevo Gasto Recurrente
          </Button>
          <Button onClick={() => setDirectOpen(true)}>
            <Plus className="w-4 h-4" />
            Registrar Gasto Directo
          </Button>
        </div>
      </div>

      {/* Sección 1: Gastos Recurrentes */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold">
              Gastos Recurrentes del Período
            </h3>
            <p className="text-xs text-[var(--color-text-muted)]">
              No se descuentan solos: pulsa <strong>Pagado</strong> cuando canceles el recibo (puedes ajustar el valor si llegó diferente). El botón se bloquea hasta el siguiente ciclo.
            </p>
          </div>
          <div className="w-48">
            <Input
              type="date"
              label="Fecha de referencia"
              value={refDate}
              onChange={(e) => setRefDate(e.target.value)}
            />
          </div>
        </div>

        {loadingRecurring ? (
          <SkeletonGrid count={4} />
        ) : recurring.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="w-6 h-6" />}
            title="Sin gastos recurrentes configurados"
            description="Crea plantillas para Arriendo, Luz, Agua o Internet y márcalas como pagadas cada período."
            action={
              <Button onClick={() => setTplOpen(true)}>
                Crear plantilla recurrente
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {recurringPagination.paginatedItems.map((tpl) => (
              <Card
                key={tpl.id}
                className="p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-display text-base font-bold">
                        {tpl.name}
                      </h4>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {tpl.category} • {tpl.frequency} ({tpl.currentPeriodKey})
                      </p>
                    </div>
                    <Badge tone={tpl.paidInPeriod ? 'success' : 'warning'}>
                      {tpl.paidInPeriod ? 'Pagado' : 'Pendiente'}
                    </Badge>
                  </div>

                  {tpl.paidInPeriod && tpl.paidExpense ? (
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs space-y-1">
                      <p className="font-bold text-emerald-800 dark:text-emerald-300">
                        Pagado: {formatCOP(tpl.paidExpense.amount)}
                      </p>
                      <p className="text-emerald-700 dark:text-emerald-400">
                        {formatDate(tpl.paidExpense.date)} •{' '}
                        {tpl.paidExpense.paymentMethod}
                        {tpl.paidExpense.nequiAccount
                          ? ` (${tpl.paidExpense.nequiAccount})`
                          : ''}
                      </p>
                      <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                        Se reactiva automáticamente en: {tpl.nextPeriodLabel}
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-[var(--color-surface-muted)] text-xs">
                      <span className="text-[var(--color-text-muted)]">
                        Valor estimado:
                      </span>
                      <p className="font-display text-lg font-extrabold mt-0.5">
                        {formatCOP(tpl.estimatedAmount)}
                      </p>
                    </div>
                  )}

                  {tpl.unpaidPreviousPeriods.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] space-y-1.5">
                      <div className="flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-300">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        Períodos anteriores sin pagar:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {tpl.unpaidPreviousPeriods.map((pk) => (
                          <button
                            key={pk}
                            type="button"
                            onClick={() => openPayRecurring(tpl, pk)}
                            className="px-2 py-0.5 rounded bg-amber-200/70 dark:bg-amber-900 font-semibold hover:underline cursor-pointer"
                          >
                            Pagar {pk}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--color-border)]">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setTplToDelete(tpl.id)}
                    title="Eliminar plantilla"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>

                  <Button
                    size="sm"
                    variant={tpl.paidInPeriod ? 'outline' : 'success'}
                    disabled={tpl.paidInPeriod}
                    onClick={() =>
                      openPayRecurring(tpl, tpl.currentPeriodKey)
                    }
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {tpl.paidInPeriod ? 'Ya Pagado' : 'Pagado'}
                  </Button>
                </div>
              </Card>
            ))}
            </div>

            <PaginationBar
              currentPage={recurringPagination.currentPage}
              totalPages={recurringPagination.totalPages}
              totalItems={recurringPagination.totalItems}
              pageSize={recurringPagination.pageSize}
              pageSizeOptions={[8, 16, 32]}
              onPageChange={recurringPagination.setCurrentPage}
              onPageSizeChange={recurringPagination.setPageSize}
              itemLabel="gastos recurrentes"
            />
          </div>
        )}
      </section>

      {/* Sección 2: Historial de Gastos Aplicados */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold">
              Historial de Gastos Aplicados
            </h3>
            <p className="text-xs text-[var(--color-text-muted)]">
              Total en el período seleccionado:{' '}
              <strong className="text-[#e74c3c]">
                {formatCOP(totalPeriodExpenses)}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['day', 'Hoy'],
                ['month', 'Mes'],
                ['year', 'Año'],
                ['custom', 'Rango'],
              ] as Array<[DateRangePeriod, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPeriod(val)}
                className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer ${
                  period === val
                    ? 'bg-[#1a1a1a] text-white dark:bg-[#e74c3c]'
                    : 'bg-[var(--color-surface)] border border-[var(--color-border)]'
                }`}
              >
                {label}
              </button>
            ))}
            {period === 'custom' && (
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            )}
          </div>
        </div>

        {loadingExpenses ? (
          <SkeletonGrid count={3} />
        ) : expenses.length === 0 ? (
          <EmptyState
            icon={<Receipt className="w-6 h-6" />}
            title="Sin gastos registrados en este período"
            description="Registra gastos de onces, bolsas, elementos de aseo o confirma un gasto recurrente."
          />
        ) : (
          <div className="space-y-4">
            <div className="space-y-2.5">
              {expensesPagination.paginatedItems.map((exp) => (
              <Card
                key={exp.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 card-virtual-item"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm">{exp.concept}</span>
                    <Badge tone="neutral">{exp.category}</Badge>
                    <Badge tone="info">
                      {exp.paymentMethod}
                      {exp.nequiAccount ? ` (${exp.nequiAccount})` : ''}
                    </Badge>
                    {exp.periodKey && (
                      <Badge tone="success">Recurrente {exp.periodKey}</Badge>
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1">
                    {formatDate(exp.date)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-display text-base font-extrabold text-red-500">
                    -{formatCOP(exp.amount)}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setExpenseToDelete(exp.id)}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </Card>
            ))}
            </div>

            <PaginationBar
              currentPage={expensesPagination.currentPage}
              totalPages={expensesPagination.totalPages}
              totalItems={expensesPagination.totalItems}
              pageSize={expensesPagination.pageSize}
              pageSizeOptions={[10, 20, 50]}
              onPageChange={expensesPagination.setCurrentPage}
              onPageSizeChange={expensesPagination.setPageSize}
              itemLabel="gastos"
            />
          </div>
        )}
      </section>

      {/* Modal Gasto Directo */}
      <Modal
        isOpen={directOpen}
        onClose={() => setDirectOpen(false)}
        title="Registrar Gasto Directo"
        subtitle="Se aplica inmediatamente a los gastos y al flujo de caja del día."
        size="sm"
        isSubmitting={createExpense.isPending}
        submittingLabel="Registrando gasto directo..."
      >
        <div className="space-y-4">
          <Input
            label="Concepto *"
            placeholder="Ej: Refrigerios tarde, Bolsas, Jabón"
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Categoría *"
              placeholder="Refrigerios / Aseo / Insumos"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
            <CurrencyInput
              label="Valor *"
              value={amount}
              onChange={setAmount}
            />
          </div>
          <PaymentMethodSelector
            paymentMethod={payMethod}
            nequiAccount={nequiAcc}
            onChangeMethod={(m) => setPayMethod(m as DirectPaymentMethod)}
            onChangeNequiAccount={setNequiAcc}
            nequiError={nequiErr}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setDirectOpen(false)}
              disabled={createExpense.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreateDirect}
              disabled={!concept.trim() || amount <= 0}
              loading={createExpense.isPending}
              loadingText="Guardando gasto..."
            >
              Guardar Gasto
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Nueva Plantilla Recurrente */}
      <Modal
        isOpen={tplOpen}
        onClose={() => setTplOpen(false)}
        title="Nuevo Gasto Recurrente"
        subtitle="Se mostrará pendiente cada ciclo hasta que pulses Pagado."
        size="sm"
        isSubmitting={createTemplate.isPending}
        submittingLabel="Creando plantilla recurrente..."
      >
        <div className="space-y-4">
          <Input
            label="Nombre *"
            placeholder="Ej: Arriendo, Luz, Internet"
            value={tplName}
            onChange={(e) => setTplName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Categoría"
              value={tplCategory}
              onChange={(e) => setTplCategory(e.target.value)}
            />
            <CurrencyInput
              label="Valor Estimado"
              value={tplAmount}
              onChange={setTplAmount}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Frecuencia"
              value={tplFreq}
              onChange={(e) =>
                setTplFreq(e.target.value as RecurrenceFrequency)
              }
            >
              <option value="MENSUAL">Mensual</option>
              <option value="QUINCENAL">Quincenal</option>
              <option value="SEMANAL">Semanal</option>
              <option value="ANUAL">Anual</option>
            </Select>
            <Input
              type="number"
              min={1}
              max={31}
              label="Día límite sugerido"
              value={tplDueDay}
              onChange={(e) => setTplDueDay(Number(e.target.value) || 1)}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setTplOpen(false)}
              disabled={createTemplate.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreateTemplate}
              disabled={!tplName.trim()}
              loading={createTemplate.isPending}
              loadingText="Creando plantilla..."
            >
              Crear Plantilla
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Confirmar Pago de Recurrente */}
      <Modal
        isOpen={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Confirmar Pago — ${payTarget?.template.name ?? ''}`}
        subtitle={
          payTarget
            ? `Período ${payTarget.periodKey}. Ajusta el monto si el recibo llegó diferente este mes.`
            : undefined
        }
        size="sm"
        isSubmitting={payRecurring.isPending}
        submittingLabel="Confirmando pago recurrente..."
      >
        <div className="space-y-4">
          <CurrencyInput
            label="Monto Real Pagado *"
            value={recAmount}
            onChange={setRecAmount}
          />

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={updateEstimated}
              onChange={(e) => setUpdateEstimated(e.target.checked)}
              className="w-4 h-4 accent-[#e74c3c]"
            />
            Actualizar también el valor estimado base para próximos meses
          </label>

          <PaymentMethodSelector
            paymentMethod={recMethod}
            nequiAccount={recNequi}
            onChangeMethod={(m) => setRecMethod(m as DirectPaymentMethod)}
            onChangeNequiAccount={setRecNequi}
            nequiError={recNequiErr}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setPayTarget(null)}
              disabled={payRecurring.isPending}
            >
              Cancelar
            </Button>
            <Button
              variant="success"
              onClick={handlePayRecurring}
              disabled={recAmount <= 0}
              loading={payRecurring.isPending}
              loadingText="Confirmando pago..."
            >
              Confirmar Pagado
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(expenseToDelete)}
        onClose={() => setExpenseToDelete(null)}
        onConfirm={async () => {
          if (!expenseToDelete) return;
          try {
            await deleteExpense.mutateAsync(expenseToDelete);
            setExpenseToDelete(null);
          } catch {
            // Toast ya mostrado
          }
        }}
        title="Eliminar Gasto"
        message="¿Deseas eliminar este gasto del historial?"
        confirmLabel="Eliminar"
        loading={deleteExpense.isPending}
        loadingLabel="Eliminando gasto..."
      />

      <ConfirmDialog
        isOpen={Boolean(tplToDelete)}
        onClose={() => setTplToDelete(null)}
        onConfirm={async () => {
          if (!tplToDelete) return;
          try {
            await deleteTemplate.mutateAsync(tplToDelete);
            setTplToDelete(null);
          } catch {
            // Toast ya mostrado
          }
        }}
        title="Eliminar Gasto Recurrente"
        message="¿Eliminar esta plantilla recurrente? Los gastos ya pagados en meses anteriores se conservarán."
        confirmLabel="Eliminar"
        loading={deleteTemplate.isPending}
        loadingLabel="Eliminando plantilla..."
      />
    </div>
  );
};

export default ExpensesPage;
