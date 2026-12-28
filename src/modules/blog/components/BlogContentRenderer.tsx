import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`b-${keyIdx++}`} className="font-bold text-[#0F1F17]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(<em key={`i-${keyIdx++}`}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith('[')) {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        const [, label, href] = m;
        const safeHref = href.trim();
        if (safeHref.startsWith('/') && !safeHref.startsWith('//')) {
          nodes.push(
            <Link key={`l-${keyIdx++}`} to={safeHref} className="font-semibold text-[#0B5D38] underline">
              {label}
            </Link>,
          );
        } else if (/^https?:\/\//i.test(safeHref)) {
          nodes.push(
            <a
              key={`a-${keyIdx++}`}
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#0B5D38] underline"
            >
              {label}
            </a>,
          );
        } else {
          nodes.push(label);
        }
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function BlogContentRenderer({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/);

  return (
    <div className="space-y-5 text-sm leading-relaxed text-[#3B4E44] sm:text-base">
      {blocks.map((rawBlock, idx) => {
        const block = rawBlock.trim();
        if (!block) return null;

        if (block.startsWith('### ')) {
          return (
            <h3 key={idx} className="pt-2 text-lg font-extrabold text-[#0F1F17]">
              {renderInline(block.slice(4))}
            </h3>
          );
        }
        if (block.startsWith('## ')) {
          return (
            <h2 key={idx} className="pt-3 text-xl font-extrabold tracking-tight text-[#0F1F17] sm:text-2xl">
              {renderInline(block.slice(3))}
            </h2>
          );
        }
        if (block.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="rounded-2xl border-l-4 border-[#0B5D38] bg-[#F4FBF7] px-5 py-4 text-sm font-medium text-[#062C1C]"
            >
              {renderInline(block.replace(/^>\s?/gm, ''))}
            </blockquote>
          );
        }

        const lines = block.split('\n').map((l) => l.trim());
        if (lines.every((l) => l.startsWith('- ') || l.startsWith('* '))) {
          return (
            <ul key={idx} className="list-disc space-y-2 pl-5">
              {lines.map((l, i) => (
                <li key={i}>{renderInline(l.slice(2))}</li>
              ))}
            </ul>
          );
        }
        if (lines.every((l) => /^\d+\.\s+/.test(l))) {
          return (
            <ol key={idx} className="list-decimal space-y-2 pl-5">
              {lines.map((l, i) => (
                <li key={i}>{renderInline(l.replace(/^\d+\.\s+/, ''))}</li>
              ))}
            </ol>
          );
        }

        return <p key={idx}>{renderInline(lines.join(' '))}</p>;
      })}
    </div>
  );
}
