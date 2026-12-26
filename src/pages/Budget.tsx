import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import type { BudgetLine, Expense } from '../lib/types';
import { downloadFile, isoDate, money, toCsv, uid } from '../lib/utils';
import { Bar, Button, Empty, FormModal, Page } from '../components/ui';

export function useBudget() {
  const { data, project } = useStore();
  const lines = data.budget.filter((b) => b.projectId === project?.id);
  const expenses = data.expenses.filter((e) => e.projectId === project?.id).sort((a, b) => b.date.localeCompare(a.date));
  const rows = lines.map((l) => ({ line: l, actual: expenses.filter((e) => e.category === l.category).reduce((a, e) => a + e.amount, 0) }));
  const estimated = lines.reduce((a, l) => a + l.estimated, 0);
  const actual = expenses.reduce((a, e) => a + e.amount, 0);
  return { rows, expenses, estimated, actual, currency: project?.currency ?? 'BDT' };
}

const COMMON = ['Camera', 'Lighting', 'Location', 'Food', 'Transport', 'Cast', 'Crew', 'Post-production'];

export default function Budget() {
  const { data, project, upsert, update, remove, toast, canEdit } = useStore();
  const { rows, expenses, estimated, actual, currency } = useBudget();
  const [line, setLine] = useState<BudgetLine | null>(null);
  const [exp, setExp] = useState<Expense | null>(null);
  const [quick, setQuick] = useState({ category: '', amount: '', description: '' });
  const fmt = (n: number) => money(n, currency);
  const categories = rows.map((r) => r.line.category);
  const category = categories.includes(quick.category) ? quick.category : categories[0] ?? '';
  const left = estimated - actual;
  const percent = estimated > 0 ? Math.round((actual / estimated) * 100) : 0;
  const newLine = (name = '') => setLine({ id: uid(), projectId: project!.id, category: name, estimated: 0 });
  const newExpense = (name: string) => setExp({ id: uid(), projectId: project!.id, date: isoDate(new Date()), category: name, description: '', amount: 0 });

  const addQuick = (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(quick.amount);
    if (!project || !(amount > 0)) return toast('Enter an amount greater than zero.', true);
    const description = quick.description.trim() || category;
    upsert('expenses', { id: uid(), projectId: project.id, date: isoDate(new Date()), category, description, amount }, `Expense logged: ${description}`);
    setQuick({ category, amount: '', description: '' });
    toast(`${fmt(amount)} added to ${category}`);
  };

  // Renaming a category must carry its expenses along.
  const saveLine = (l: BudgetLine) => {
    const name = l.category.trim();
    if (data.budget.some((b) => b.projectId === l.projectId && b.id !== l.id && b.category.toLowerCase() === name.toLowerCase())) return toast(`“${name}” already exists.`, true);
    const old = data.budget.find((b) => b.id === l.id)?.category;
    update((w) => ({
      ...w,
      budget: w.budget.some((b) => b.id === l.id) ? w.budget.map((b) => (b.id === l.id ? { ...l, category: name } : b)) : [...w.budget, { ...l, category: name }],
      expenses: old && old !== name ? w.expenses.map((x) => (x.projectId === l.projectId && x.category === old ? { ...x, category: name } : x)) : w.expenses,
    }), 'Budget updated');
  };

  return (
    <Page title="Budget" kicker={project?.title} actions={<>
      <Button onClick={() => downloadFile(`${project?.title}-expenses.csv`, toCsv([['Date', 'Category', 'Description', `Amount (${currency})`], ...expenses.map((e) => [e.date, e.category, e.description, e.amount])]), 'text/csv')}>Export CSV</Button>
      <Button variant="primary" disabled={!project || !canEdit} onClick={() => newLine()}><Plus size={16} />Add category</Button>
    </>}>
      <section className="panel p-5" aria-label="Budget summary">
        <p className="text-lg">You have spent <strong>{fmt(actual)}</strong> of <strong>{fmt(estimated)}</strong>.{' '}
          <span className={left < 0 ? 'font-semibold text-warn-text' : 'font-semibold text-ok-text'}>{left < 0 ? `Over budget by ${fmt(-left)}.` : `${fmt(left)} left to spend.`}</span></p>
        <div className="mt-3"><Bar value={Math.min(100, percent)} label="Budget used" tone={left < 0 ? 'bg-warn' : 'bg-ok'} /></div>
        <p className="mt-1 text-sm text-muted">{percent}% used</p>
      </section>

      {canEdit && rows.length > 0 && (
        <form className="panel mt-4 grid gap-3 p-4 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end" onSubmit={addQuick}>
          <label className="label">Spent on<select className="field mt-1" value={category} onChange={(e) => setQuick({ ...quick, category: e.target.value })}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="label">Amount ({currency})<input className="field mt-1" type="number" min="0" step="any" inputMode="decimal" placeholder="0" value={quick.amount} onChange={(e) => setQuick({ ...quick, amount: e.target.value })} /></label>
          <label className="label">Note (optional)<input className="field mt-1" placeholder="Lunch for crew" value={quick.description} onChange={(e) => setQuick({ ...quick, description: e.target.value })} /></label>
          <Button type="submit" variant="primary" className="h-10"><Plus size={16} />Add expense</Button>
        </form>
      )}

      {canEdit && project && COMMON.some((c) => !categories.includes(c)) && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Quick add category:</span>
          {COMMON.filter((c) => !categories.includes(c)).map((c) => <Button key={c} onClick={() => newLine(c)}>+ {c}</Button>)}
        </div>
      )}

      {rows.length === 0 ? <div className="mt-6"><Empty title="Start in two steps">1. Pick a category above and set how much you plan to spend. 2. Add each expense as you pay it.</Empty></div> : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Spending by category">
          {rows.map(({ line: l, actual: a }) => {
            const over = a > l.estimated;
            return (
              <li key={l.id} className="panel lift p-4">
                <h3 className="font-semibold">{l.category}</h3>
                <p className="mt-1 font-display text-2xl tabular-nums">{fmt(a)} <span className="text-sm text-muted">of {fmt(l.estimated)}</span></p>
                <div className="mt-2"><Bar value={l.estimated > 0 ? Math.min(100, (a / l.estimated) * 100) : a > 0 ? 100 : 0} label={`${l.category} used`} tone={over ? 'bg-warn' : 'bg-accent'} /></div>
                <p className={`mt-1 text-sm ${over ? 'font-semibold text-warn-text' : 'text-muted'}`}>{over ? `Over by ${fmt(a - l.estimated)}` : `${fmt(l.estimated - a)} left`}</p>
                {canEdit && <div className="mt-3 flex gap-2"><Button onClick={() => newExpense(l.category)}>+ Expense</Button><Button variant="quiet" onClick={() => setLine(l)}>Edit budget</Button></div>}
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="mb-2 mt-10 text-xl font-semibold">Expense history</h2>
      <div className="overflow-x-auto"><table className="tbl">
        <thead><tr><th>Date</th><th>Category</th><th>Note</th><th className="text-right">Amount</th><th /></tr></thead>
        <tbody>
          {expenses.map((e) => <tr key={e.id}><td className="whitespace-nowrap">{e.date}</td><td>{e.category}</td><td>{e.description}</td><td className="text-right tabular-nums">{fmt(e.amount)}</td><td className="text-right">{canEdit && <Button variant="quiet" onClick={() => setExp(e)}>Edit</Button>}</td></tr>)}
          {!expenses.length && <tr><td colSpan={5} className="text-muted">No expenses yet.</td></tr>}
        </tbody>
      </table></div>
      {line && <FormModal title="Budget category" initial={line} onClose={() => setLine(null)} onSave={saveLine}
        onDelete={data.budget.some((b) => b.id === line.id) ? () => remove('budget', line.id) : undefined}
        fields={[{ key: 'category', label: 'Category', required: true }, { key: 'estimated', label: `Estimate (${currency})`, type: 'number' }]} />}
      {exp && <FormModal title="Expense" initial={exp} onClose={() => setExp(null)} onSave={(e) => upsert('expenses', e, `Expense logged: ${e.description}`)}
        onDelete={data.expenses.some((x) => x.id === exp.id) ? () => remove('expenses', exp.id) : undefined}
        fields={[{ key: 'description', label: 'Description', required: true, wide: true }, { key: 'category', label: 'Category', type: 'select', options: categories }, { key: 'amount', label: `Amount (${currency})`, type: 'number', required: true }, { key: 'date', label: 'Date', type: 'date', required: true }]} />}
    </Page>
  );
}
