import { quote } from '../lib/quotes';

export default function Quote({ className = '' }: { className?: string }) {
  return (
    <figure className={`border-l-2 border-accent pl-3 ${className}`}>
      <blockquote className="font-display text-lg leading-snug">“{quote.text}”</blockquote>
      <figcaption className="mt-1 text-xs text-muted">{quote.by}</figcaption>
    </figure>
  );
}
