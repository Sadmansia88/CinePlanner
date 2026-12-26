import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import type { Member } from '../lib/types';
import { firebaseEnabled } from '../lib/firebase';
import { uid } from '../lib/utils';
import { Button, Empty, FormModal, Page } from '../components/ui';

export default function Team() {
  const { data, project, upsert, remove, userName, canEdit } = useStore();
  const [editing, setEditing] = useState<Member | null>(null);
  const [text, setText] = useState('');
  const members = data.members.filter((m) => m.projectId === project?.id);
  const comments = data.comments.filter((c) => c.projectId === project?.id).sort((a, b) => a.at.localeCompare(b.at));
  return (
    <Page title="Team" kicker={project?.title} actions={<Button variant="primary" disabled={!project || !canEdit} onClick={() => setEditing({ id: uid(), projectId: project!.id, name: '', role: '', email: '', access: 'Viewer' })}><Plus size={16} />Add crew member</Button>}>
      <p className="mb-5 text-sm text-muted">{firebaseEnabled ? 'Members who sign in with a listed, verified email can open this project. Only the owner can change access.' : 'Demo mode: this is a crew directory stored in your browser. Shared access needs Firebase (see README).'}</p>
      <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <section>
          {members.length === 0 ? <Empty title="No crew yet" /> : (
            <ul className="border-t border-line">{members.map((m) => (
              <li key={m.id} className="flex items-center gap-4 border-b border-line py-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ok/25 font-display font-bold text-ok-text">{m.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                <div className="min-w-0 flex-1"><p className="font-semibold">{m.name}</p><p className="truncate text-sm text-muted">{m.role}{m.email && ` · ${m.email}`}</p></div>
                <span className="text-xs text-info-text">{m.access}</span>
                <Button variant="quiet" disabled={!canEdit} onClick={() => setEditing(m)}>Edit</Button>
              </li>
            ))}</ul>
          )}
        </section>
        <section aria-label="Production notes">
          <h2 className="mb-3 text-xl font-semibold">Production notes</h2>
          <ul className="space-y-3">{comments.map((c) => (
            <li key={c.id} className="panel p-3 text-sm"><p>{c.text}</p><p className="mt-1 text-xs text-muted">{c.author} · {new Date(c.at).toLocaleString('en-GB')}</p></li>
          ))}</ul>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim() || !project) return; upsert('comments', { id: uid(), projectId: project.id, author: userName, text: text.trim(), at: new Date().toISOString() }); setText(''); }}>
            <input aria-label="New note" className="field" maxLength={1000} placeholder="Write a note to the team…" value={text} onChange={(e) => setText(e.target.value)} />
            <Button type="submit" disabled={!canEdit}>Post</Button>
          </form>
        </section>
      </div>
      {editing && <FormModal title="Crew member" initial={editing} onClose={() => setEditing(null)} onSave={(m) => upsert('members', { ...m, email: m.email.trim().toLowerCase() }, `${m.name} added or updated`)}
        onDelete={members.some((m) => m.id === editing.id) ? () => remove('members', editing.id) : undefined}
        fields={[{ key: 'name', label: 'Name', required: true }, { key: 'role', label: 'Role' }, { key: 'email', label: 'Email', type: 'email' }, { key: 'access', label: 'Access', type: 'select', options: ['Viewer', 'Editor'] }]} />}
    </Page>
  );
}
