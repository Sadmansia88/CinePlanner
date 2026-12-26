import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import type { BudgetLine, Expense } from '../lib/types';
import { downloadFile, isoDate, money, toCsv, uid } from '../lib/utils';
import { Button, Empty, FormModal, Page } from '../components/ui';

export function useBudget() {
  const { data, project } = useStore();
  const lines = data.budget.filter((b) => b.projectId === project?.id);
  const expenses = data.expenses.filter((e) => e.projectId === project?.id).sort((a, b) => b.date.localeCompare(a.date));
  const rows = lines.map((l) => ({ line: l, actual: expenses.filter((e) => e.category === l.category).reduce((a, e) => a + e.amount, 0) }));
  const estimated = lines.reduce((a, l) => a + l.estimated, 0);
  const actual = expenses.reduce((a, e) => a + e.amount, 0);
  return { rows, expenses, estimated, actual, currency: project?.currency ?? 'BDT' };
}

export default function Budget() {
  const { data, project, upsert, remove, canEdit } = useStore();
  const { rows, expenses, estimated, actual, currency } = useBudget();
  const [line, setLine] = useState<BudgetLine | null>(null);
  const [exp, setExp] = useState<Expense | null>(null);
  const fmt = (n: number) => money(n, currency);
  const max = Math.max(1, ...rows.flatMap((r) => [r.line.estimated, r.actual]));
  const categories = rows.map((r) => r.line.category);

  return (
    <Page title="Budget" kicker={project?.title} actions={<>
      <Button onClick={() => downloadFile(`${project?.title}-expenses.csv`, toCsv([['Date', 'Category', 'Description', `Amount (${currency})`], ...expenses.map((e) => [e.date, e.category, e.description, e.amount])]), 'text/csv')}>Export CSV</Button>
      <Button disabled={!project || !canEdit} onClick={() => setLine({ id: uid(), projectId: project!.id, category: '', estimated: 0 })}>Add category</Button>
      <Button variant="primary" disabled={!rows.length || !canEdit} onClick={() => setExp({ id: uid(), projectId: project!.id, date: isoDate(new Date()), category: categories[0], description: '', amount: 0 })}><Plus size={16} />Log expense</Button>
    </>}>
      <dl className="grid gap-4 border-y-2 border-fg py-4 sm:grid-cols-3">
        {[['Estimated', estimated], ['Actual to date', actual], [estimated >= actual ? 'Remaining' : 'Over budget', Math.abs(estimated - actual)]].map(([k, v]) => (
          <div key={k as string}><dt className="label">{k}</dt><dd className={`font-display text-3xl font-semibold tabular-nums ${k === 'Over budget' ? 'text-warn-text' : ''}`}>{fmt(v as number)}</dd></div>
        ))}
      </dl>
      {rows.length === 0 ? <div className="mt-6"><Empty title="No budget yet">Add a category with an estimate to begin.</Empty></div> : (
        <section className="mt-8" aria-label="Estimated versus actual by category">
          <div className="mb-3 flex items-center gap-4"><h2 className="mr-auto text-xl font-semibold">By category</h2>
            <span className="flex items-center gap-1.5 text-xs"><i className="size-3 bg-info" />Estimated</span><span className="flex items-center gap-1.5 text-xs"><i className="size-3 bg-accent" />Actual</span></div>
          {rows.map(({ line: l, actual: a }) => (
            <div key={l.id} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[11rem_1fr_13rem] sm:items-center sm:gap-4">
              <button className="text-left font-semibold hover:underline" disabled={!canEdit} onClick={() => setLine(l)}>{l.category}</button>
              <div className="space-y-1"><div className="h-2.5 bg-info" style={{ width: `${(l.estimated / max) * 100}%` }} /><div className={`h-2.5 ${a > l.estimated ? 'bg-warn' : 'bg-accent'}`} style={{ width: `${(a / max) * 100}%` }} /></div>
              <p className="text-sm tabular-nums sm:text-right">{fmt(a)} <span className="text-muted">of {fmt(l.estimated)}</span>{a > l.estimated && <strong className="block text-warn-text">Over by {fmt(a - l.estimated)}</strong>}</p>
            </div>
          ))}
        </section>
      )}
      <h2 className="mb-2 mt-10 text-xl font-semibold">Expense history</h2>
      <div className="overflow-x-auto"><table className="tbl">
        <thead><tr><th>Date</th><th>Category</th><th>Description</th><th className="text-right">Amount</th></tr></thead>
        <tbody>
          {expenses.map((e) => <tr key={e.id}><td className="whitespace-nowrap">{e.date}</td><td>{e.category}</td><td><button disabled={!canEdit} className="text-left underline-offset-2 hover:underline" onClick={() => setExp(e)}>{e.description}</button></td><td className="text-right tabular-nums">{fmt(e.amount)}</td></tr>)}
          {!expenses.length && <tr><td colSpan={4} className="text-muted">No expenses logged.</td></tr>}
        </tbody>
      </table></div>
      {line && <FormModal title="Budget category" initial={line} onClose={() => setLine(null)} onSave={(l) => upsert('budget', l, 'Budget updated')}
        onDelete={data.budget.some((b) => b.id === line.id) ? () => remove('budget', line.id) : undefined}
        fields={[{ key: 'category', label: 'Category', required: true }, { key: 'estimated', label: `Estimate (${currency})`, type: 'number' }]} />}
      {exp && <FormModal title="Expense" initial={exp} onClose={() => setExp(null)} onSave={(e) => upsert('expenses', e, `Expense logged: ${e.description}`)}
        onDelete={data.expenses.some((x) => x.id === exp.id) ? () => remove('expenses', exp.id) : undefined}
        fields={[{ key: 'description', label: 'Description', required: true, wide: true }, { key: 'category', label: 'Category', type: 'select', options: categories }, { key: 'amount', label: `Amount (${currency})`, type: 'number', required: true }, { key: 'date', label: 'Date', type: 'date', required: true }]} />}
    </Page>
  );
}
