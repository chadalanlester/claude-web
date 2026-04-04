import { useState, useRef } from 'react';

interface Props { onSend: (text: string) => void; disabled?: boolean; }

export default function PromptInput({ onSend, disabled }: Props) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function submit() {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue('');
    textareaRef.current?.focus();
  }

  return (
    <div style={{ display: 'flex', gap: '8px', padding: '12px 16px', borderTop: '3px solid var(--border-strong)', background: 'var(--bg-surface)' }}>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type a prompt… (Enter to send, Shift+Enter for newline)"
        disabled={disabled}
        rows={2}
        style={{
          flex: 1,
          resize: 'vertical',
          background: 'var(--bg-elevated)',
          border: '2px solid var(--border)',
          color: 'var(--text)',
          padding: '8px 12px',
          minHeight: '48px',
        }}
      />
      <button className="btn" onClick={submit} disabled={disabled} style={{ alignSelf: 'flex-end' }}>
        SEND
      </button>
    </div>
  );
}
