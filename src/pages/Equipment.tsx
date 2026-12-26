import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import type { Equipment as Item } from '../lib/types';
import { money, uid } from '../lib/utils';
import { Button, Empty, FormModal, Page } from '../components/ui';

const KINDS = ['Camera', 'Lens', 'Light', 'Grip', 'Audio'] as const;

export default function Equipment() {
  const { data, project, upsert, remove } = useStore();
  const [kind, setKind] = useState<string>('All');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Item | null>(null);
  const list = data.equipment.filter((e) => (kind === 'All' || e.kind === kind) && `${e.name} ${e.spec}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Page title="Equipment" kicker="Camera and lens database" actions={<Button variant="primary" onClick={() => setEditing({ id: uid(), kind: 'Lens', name: '', spec: '', dayRate: 0, available: true })}><Plus size={16} />Add item</Button>}>
      <div className="mb-4 flex flex-wrap items-center gap-1 border-b border-line pb-3">
        <div role="tablist" aria-label="Category" className="flex flex-wrap">
          {['All', ...KINDS].map((k) => <button key={k} role="tab" aria-selected={kind === k} onClick={() => setKind(k)} className={`border-b-2 px-3 py-1 text-sm font-semibold ${kind === k ? 'border-accent' : 'border-transparent text-muted'}`}>{k}</button>)}
        </div>
        <input aria-label="Search equipment" className="field ml-auto w-48" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {list.length === 0 ? <Empty title="No equipment found" /> : (
        <div className="overflow-x-auto"><table className="tbl">
          <thead><tr><th>Type</th><th>Name</th><th>Specification</th><th>Day rate</th><th>Availability</th><th /></tr></thead>
          <tbody>{list.map((e) => (
            <tr key={e.id}>
              <td className="text-info-text">{e.kind}</td><td className="font-semibold">{e.name}</td><td className="text-muted">{e.spec}</td><td>{money(e.dayRate, project?.currency ?? 'BDT')}</td>
              <td><button onClick={() => upsert('equipment', { ...e, available: !e.available })} className={`rounded px-2 py-0.5 text-xs font-semibold ${e.available ? 'bg-ok/20 text-ok-text' : 'bg-warn/20 text-warn-text'}`}>{e.available ? 'Available' : 'Unavailable'}</button></td>
              <td><Button variant="quiet" onClick={() => setEditing(e)}>Edit</Button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {editing && <FormModal title="Equipment" initial={editing} onClose={() => setEditing(null)} onSave={(e) => upsert('equipment', e)}
        onDelete={data.equipment.some((e) => e.id === editing.id) ? () => remove('equipment', editing.id) : undefined}
        fields={[{ key: 'name', label: 'Name', required: true }, { key: 'kind', label: 'Type', type: 'select', options: KINDS }, { key: 'dayRate', label: 'Day rate', type: 'number' }, { key: 'spec', label: 'Specification', type: 'textarea' }]} />}
    </Page>
  );
}
