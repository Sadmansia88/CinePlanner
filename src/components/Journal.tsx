import { useState } from 'react';
import type { Journal, Project } from '../lib/types';
import { useStore } from '../lib/store';
import { niceDate, readCover, uid } from '../lib/utils';
import { Button } from './ui';

function useJournal(project: Project, kind: Journal['kind']) {
  const { data, upsert, remove, userName, canEdit, toast } = useStore();
  const items = data.journal.filter((j) => j.projectId === project.id && j.kind === kind).sort((a, b) => a.at.localeCompare(b.at));
  const add = (text: string, image?: string) =>
    upsert('journal', { id: uid(), projectId: project.id, kind, author: userName, text, at: new Date().toISOString(), ...(image && { image }) });
  return { items, add, remove: (id: string) => remove('journal', id), canEdit, toast };
}

const Byline = ({ j, onDelete }: { j: Journal; onDelete?: () => void }) => (
  <p className="mt-1 flex items-center gap-2 text-xs text-muted">
    <span>{j.author} · {niceDate(j.at.slice(0, 10))}</span>
    {onDelete && <button type="button" className="ml-auto underline" onClick={onDelete}>Delete</button>}
  </p>
);

function Thread({ project, kind, title, hint }: { project: Project; kind: Journal['kind']; title: string; hint: string }) {
  const { items, add, remove, canEdit } = useJournal(project, kind);
  const [text, setText] = useState('');
  return (
    <div className="panel flex flex-col gap-3 p-4">
      <h3 className="font-semibold">{title}</h3>
      {items.length === 0 && <p className="text-sm text-muted">{hint}</p>}
      <ul className="space-y-3">
        {items.map((j) => (
          <li key={j.id} className="border-l-2 border-accent pl-3 text-sm">
            <p className="whitespace-pre-wrap break-words">{j.text}</p>
            <Byline j={j} onDelete={canEdit ? () => remove(j.id) : undefined} />
          </li>
        ))}
      </ul>
      {canEdit && (
        <form className="mt-auto space-y-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; add(text.trim()); setText(''); }}>
          <textarea className="field" rows={2} maxLength={2000} aria-label={title} placeholder="Write a comment… বাংলাতেও লিখতে পারেন" value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" variant="primary" disabled={!text.trim()}>Post comment</Button>
        </form>
      )}
    </div>
  );
}

export function Motivation({ project }: { project: Project }) {
  return (
    <section aria-label="Motivation and learning" className="space-y-3">
      <h2 className="text-2xl font-semibold">Motivation &amp; Learning</h2>
      <div className="grid gap-4 lg:grid-cols-3">
        <Thread project={project} kind="start" title="Why we started" hint="What motivated you to begin this project?" />
        <Thread project={project} kind="end" title="How we finished" hint="What kept you going until the work was done?" />
        <Thread project={project} kind="learning" title="What we learned" hint="Mistakes, discoveries and advice for next time." />
      </div>
    </section>
  );
}

export function Bts({ project }: { project: Project }) {
  const { items, add, remove, canEdit, toast } = useJournal(project, 'bts');
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  return (
    <section aria-label="Behind the scenes" className="space-y-3">
      <h2 className="text-2xl font-semibold">Behind the Scenes</h2>
      {canEdit && (
        <form className="panel space-y-3 p-4" onSubmit={(e) => { e.preventDefault(); if (!text.trim() && !image) return; add(text.trim(), image || undefined); setText(''); setImage(''); }}>
          <textarea className="field" rows={2} maxLength={2000} aria-label="Behind the scenes note" placeholder="What happened on set?" value={text} onChange={(e) => setText(e.target.value)} />
          {image && <img src={image} alt="Selected behind the scenes" className="h-32 rounded-md object-cover" />}
          <div className="flex flex-wrap gap-2">
            <label className="cursor-pointer rounded-md border border-line px-3 py-1.5 text-sm font-semibold hover:bg-raised focus-within:outline-2">
              {image ? 'Choose another photo' : 'Add photo'}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) readCover(f).then(setImage).catch((er) => toast(er.message, true)); }} />
            </label>
            <Button type="submit" variant="primary" disabled={!text.trim() && !image}>Post</Button>
          </div>
        </form>
      )}
      {items.length === 0 && <p className="text-sm text-muted">No behind-the-scenes moments yet.</p>}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[...items].reverse().map((j) => (
          <li key={j.id} className="panel lift overflow-hidden">
            {j.image && <img src={j.image} alt={j.text || 'Behind the scenes'} className="h-48 w-full object-cover" />}
            <div className="p-3 text-sm">
              {j.text && <p className="whitespace-pre-wrap break-words">{j.text}</p>}
              <Byline j={j} onDelete={canEdit ? () => remove(j.id) : undefined} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
