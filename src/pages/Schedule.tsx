import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import type { ShootDay } from '../lib/types';
import { isoDate, niceDate, uid } from '../lib/utils';
import { Button, FormModal, Modal, Page } from '../components/ui';

export default function Schedule() {
  const { data, project, upsert, remove, canEdit, toast } = useStore();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [sel, setSel] = useState(isoDate(new Date()));
  const [editing, setEditing] = useState<ShootDay | null>(null);
  const [sheet, setSheet] = useState<ShootDay | null>(null);
  const mine = <T extends { projectId: string }>(l: T[]) => l.filter((x) => x.projectId === project?.id);
  const days = mine(data.days), scenes = mine(data.scenes), crew = mine(data.members);
  const lead = (month.getDay() + 6) % 7; // Monday first
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(lead).fill(0), ...Array.from({ length: count }, (_, i) => i + 1)];
  const selected = days.filter((d) => d.date === sel);
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const add = () => setEditing({ id: uid(), projectId: project!.id, date: sel, callTime: '07:00', wrapTime: '18:00', location: '', sceneIds: [], crewIds: [], equipmentIds: [], notes: '' });

  const picker = (label: string, items: { id: string; name: string }[], value: string[], onChange: (v: string[]) => void) => (
    <fieldset className="mb-3"><legend className="label">{label}</legend>
      <div className="mt-1 flex max-h-28 flex-wrap gap-x-4 gap-y-1 overflow-auto text-sm">
        {items.length === 0 && <span className="text-muted">None added yet.</span>}
        {items.map((i) => <label key={i.id} className="flex items-center gap-1.5"><input type="checkbox" checked={value.includes(i.id)} onChange={(e) => onChange(e.target.checked ? [...value, i.id] : value.filter((x) => x !== i.id))} />{i.name}</label>)}
      </div>
    </fieldset>
  );

  function save(d: ShootDay) {
    const clash = data.days.find((o) => o.id !== d.id && o.date === d.date && o.equipmentIds.some((e) => d.equipmentIds.includes(e)));
    upsert('days', d, `Shoot day ${niceDate(d.date)} saved`);
    setSel(d.date);
    if (clash) toast('Warning: some equipment is also booked elsewhere that day.', true);
  }

  return (
    <Page title="Shooting Schedule" kicker={project?.title} actions={<Button variant="primary" disabled={!project || !canEdit} onClick={add}><Plus size={16} />Schedule day</Button>}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-label="Month calendar">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-semibold">{month.toLocaleString('en', { month: 'long', year: 'numeric' })}</h2>
            <span><Button variant="quiet" aria-label="Previous month" onClick={() => shift(-1)}><ChevronLeft size={16} /></Button><Button variant="quiet" aria-label="Next month" onClick={() => shift(1)}><ChevronRight size={16} /></Button></span>
          </div>
          <div className="grid grid-cols-7 border-l border-t border-line">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="label border-b border-r border-line p-2">{d}</div>)}
            {cells.map((n, i) => {
              if (!n) return <div key={i} className="border-b border-r border-line" />;
              const date = isoDate(new Date(month.getFullYear(), month.getMonth(), n));
              const events = days.filter((d) => d.date === date);
              return (
                <button key={i} onClick={() => setSel(date)} aria-pressed={sel === date} aria-label={`${niceDate(date)}, ${events.length} shoot(s)`}
                  className={`flex min-h-20 flex-col items-start gap-1 border-b border-r border-line p-1.5 text-left hover:bg-raised ${sel === date ? 'bg-accent/15' : ''}`}>
                  <span className={`text-sm ${date === isoDate(new Date()) ? 'rounded-full bg-accent px-1.5 font-bold text-on-accent' : ''}`}>{n}</span>
                  {events.map((e) => <span key={e.id} className="w-full truncate rounded bg-creative/20 px-1 text-xs text-creative-text">{e.callTime} <span className="hidden sm:inline">{e.location}</span></span>)}
                </button>
              );
            })}
          </div>
        </section>
        <section aria-label="Daily schedule">
          <h2 className="mb-3 text-xl font-semibold">{niceDate(sel)}</h2>
          {selected.length === 0 && <p className="text-sm text-muted">Nothing scheduled on this day.</p>}
          {selected.map((d) => (
            <div key={d.id} className="mb-4 border-l-4 border-creative pl-4">
              <p className="font-display text-2xl font-semibold">{d.callTime}–{d.wrapTime}</p>
              <p className="font-semibold">{d.location}</p>
              <ul className="my-2 text-sm">{scenes.filter((s) => d.sceneIds.includes(s.id)).map((s) => <li key={s.id}>Sc. {s.number} — {s.heading}</li>)}</ul>
              <p className="text-sm text-muted">{crew.filter((c) => d.crewIds.includes(c.id)).map((c) => c.name).join(', ') || 'No crew assigned'}</p>
              <p className="mt-1 text-sm">{d.notes}</p>
              <div className="mt-2 flex gap-2"><Button onClick={() => setSheet(d)}>Call sheet</Button><Button variant="quiet" disabled={!canEdit} onClick={() => setEditing(d)}>Edit</Button></div>
            </div>
          ))}
        </section>
      </div>

      {editing && (
        <FormModal title="Shoot day" initial={editing} onClose={() => setEditing(null)} onSave={save}
          onDelete={days.some((d) => d.id === editing.id) ? () => remove('days', editing.id) : undefined}
          fields={[{ key: 'date', label: 'Date', type: 'date', required: true }, { key: 'location', label: 'Location', required: true }, { key: 'callTime', label: 'Call time', type: 'time', required: true }, { key: 'wrapTime', label: 'Estimated wrap', type: 'time' }, { key: 'notes', label: 'Notes and safety', type: 'textarea' }]}>
          {(v, set) => <>
            {picker('Scenes', scenes.map((s) => ({ id: s.id, name: `${s.number}. ${s.heading}` })), v.sceneIds, (sceneIds) => set({ sceneIds }))}
            {picker('Crew', crew.map((c) => ({ id: c.id, name: c.name })), v.crewIds, (crewIds) => set({ crewIds }))}
            {picker('Equipment', data.equipment.filter((e) => e.available || v.equipmentIds.includes(e.id)), v.equipmentIds, (equipmentIds) => set({ equipmentIds }))}
          </>}
        </FormModal>
      )}

      {sheet && (
        <Modal wide title="Call sheet" onClose={() => setSheet(null)}>
          <div id="call-sheet">
            <div className="border-b-2 border-fg pb-3"><h3 className="text-2xl font-bold">{project?.title}</h3><p>{niceDate(sheet.date)} · General call <strong>{sheet.callTime}</strong> · Wrap {sheet.wrapTime}</p><p>Location: {sheet.location}</p><p className="text-sm text-muted">Director: {project?.director} · DP: {project?.dp}</p></div>
            <h4 className="mt-4 font-bold">Scenes</h4>
            <table className="tbl"><tbody>{scenes.filter((s) => sheet.sceneIds.includes(s.id)).map((s) => <tr key={s.id}><td>{s.number}</td><td>{s.heading}</td><td>{s.characters}</td></tr>)}</tbody></table>
            <h4 className="mt-4 font-bold">Crew</h4>
            <table className="tbl"><tbody>{crew.filter((c) => sheet.crewIds.includes(c.id)).map((c) => <tr key={c.id}><td>{c.name}</td><td>{c.role}</td><td>{sheet.callTime}</td></tr>)}</tbody></table>
            <h4 className="mt-4 font-bold">Equipment</h4>
            <p className="text-sm">{data.equipment.filter((e) => sheet.equipmentIds.includes(e.id)).map((e) => e.name).join(', ') || '—'}</p>
            <h4 className="mt-4 font-bold">Notes</h4><p className="text-sm">{sheet.notes || '—'}</p>
          </div>
          <Button className="no-print mr-2 mt-4" onClick={() => {
            const text = [
              `*CALL SHEET — ${project?.title}*`, `Date: ${niceDate(sheet.date)}`, `Call: ${sheet.callTime} | Wrap: ${sheet.wrapTime}`, `Location: ${sheet.location}`,
              '', '*Scenes*', ...scenes.filter((s) => sheet.sceneIds.includes(s.id)).map((s) => `${s.number}. ${s.heading}`),
              '', '*Crew*', ...crew.filter((c) => sheet.crewIds.includes(c.id)).map((c) => `${c.name} — ${c.role}`),
              ...(sheet.notes ? ['', `Notes: ${sheet.notes}`] : []),
            ].join('\n');
            navigator.clipboard.writeText(text).then(() => toast('Copied. Paste it in WhatsApp.'), () => toast('Could not copy.', true));
          }}>Copy for WhatsApp</Button>
          <Button variant="primary" className="no-print mt-4" onClick={() => {
            const w = window.open('', '_blank');
            if (!w) return toast('Allow pop-ups to print the call sheet.', true);
            w.document.title = 'Call sheet';
            const style = w.document.createElement('style');
            style.textContent = 'body{font:14px sans-serif;padding:24px}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #ccc;padding:6px}';
            w.document.head.append(style);
            w.document.body.append(document.getElementById('call-sheet')!.cloneNode(true));
            w.print();
          }}>Print / save as PDF</Button>
        </Modal>
      )}
    </Page>
  );
}
