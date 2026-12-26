import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-accent text-on-accent hover:brightness-110',
  creative: 'bg-creative text-on-accent hover:brightness-110',
  ghost: 'border border-line hover:bg-raised',
  quiet: 'text-muted hover:text-fg hover:bg-raised',
  danger: 'text-warn-text border border-warn/50 hover:bg-warn/15',
};
export function Button({ variant = 'ghost', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return <button type="button" {...p} className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition disabled:opacity-50 disabled:pointer-events-none ${VARIANTS[variant]} ${className}`} />;
}

const TONES: Record<string, string> = {
  Approved: 'text-ok-text bg-ok/20', Shot: 'text-ok-text bg-ok/20', Wrapped: 'text-ok-text bg-ok/20',
  Review: 'text-warn-text bg-warn/20', Draft: 'text-muted bg-line/60',
  Production: 'text-creative-text bg-creative/15', 'Pre-production': 'text-accent-text bg-accent/15',
  Development: 'text-info-text bg-info/20', Post: 'text-info-text bg-info/20',
};
export const Status = ({ value }: { value: string }) => (
  <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${TONES[value] ?? 'bg-line/60'}`}>{value}</span>
);

export function Modal({ title, onClose, children, wide }: { title: string; onClose(): void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Native dialog gives focus trapping and Escape handling.
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}
      className={`panel m-auto max-h-[92vh] w-[94vw] overflow-auto p-0 text-fg backdrop:bg-black/65 ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Button variant="quiet" aria-label="Close" onClick={onClose}><X size={18} /></Button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

export interface FieldDef { key: string; label: string; type?: 'text' | 'number' | 'date' | 'time' | 'email' | 'textarea' | 'select'; options?: readonly string[]; required?: boolean; wide?: boolean }

/** Schema-driven edit form shared by every module. */
export function FormModal<T extends object>({ title, fields, initial, onSave, onDelete, onClose, children }: {
  title: string; fields: FieldDef[]; initial: T; onSave(v: T): void; onDelete?(): void; onClose(): void;
  children?: (v: T, set: (patch: Partial<T>) => void) => ReactNode;
}) {
  const [v, setV] = useState<T>(initial);
  const [confirm, setConfirm] = useState(false);
  const set = (patch: Partial<T>) => setV((old) => ({ ...old, ...patch }));
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(v); onClose(); }} className="grid grid-cols-2 gap-3">
        {fields.map((f) => {
          const value = (v as Record<string, unknown>)[f.key] as string | number | undefined;
          const common = {
            className: 'field mt-1', required: f.required, value: value ?? '',
            onChange: (e: { target: { value: string } }) => set({ [f.key]: f.type === 'number' ? Math.max(0, Number(e.target.value)) : e.target.value } as Partial<T>),
          };
          return (
            <label key={f.key} className={`label ${f.wide || f.type === 'textarea' ? 'col-span-2' : 'col-span-2 sm:col-span-1'}`}>
              {f.label}
              {f.type === 'textarea' ? <textarea rows={3} maxLength={4000} {...common} />
                : f.type === 'select' ? <select {...common}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
                : <input type={f.type ?? 'text'} min={f.type === 'number' ? 0 : undefined} maxLength={200} {...common} />}
            </label>
          );
        })}
        <div className="col-span-2">{children?.(v, set)}</div>
        <div className="col-span-2 flex justify-between pt-2">
          {onDelete ? (
            <Button variant="danger" onClick={() => (confirm ? (onDelete(), onClose()) : setConfirm(true))}>{confirm ? 'Confirm delete' : 'Delete'}</Button>
          ) : <span />}
          <Button variant="primary" type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  );
}

export function Page({ title, kicker, actions, children }: { title: string; kicker?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          {kicker && <p className="text-sm text-muted">{kicker}</p>}
          <h1 className="text-3xl font-semibold">{title}</h1>
        </div>
        <div className="no-print flex flex-wrap gap-2">{actions}</div>
      </div>
      {children}
    </div>
  );
}

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="rounded-xl border border-dashed border-line p-10 text-center">
    <h3 className="text-lg font-semibold">{title}</h3>
    <div className="mt-2 flex flex-col items-center gap-3 text-sm text-muted">{children}</div>
  </div>
);

export const Bar = ({ value, label, tone = 'bg-accent' }: { value: number; label: string; tone?: string }) => (
  <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-line">
    <div className={`h-full ${tone}`} style={{ width: `${Math.min(100, value)}%` }} />
  </div>
);
