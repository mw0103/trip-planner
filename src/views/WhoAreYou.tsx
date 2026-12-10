import { useState, type FormEvent } from 'react';

export function WhoAreYou({ travelers, onPick }: { travelers: string[]; onPick: (name: string) => void }) {
  const [name, setName] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) onPick(name.trim());
  };
  return (
    <div className="center">
      <form className="card narrow" onSubmit={submit}>
        <h1>Who's planning?</h1>
        <p className="muted">Your name goes on the ideas you add, so everyone knows whose they are.</p>
        {travelers.length > 0 && (
          <div className="who">
            {travelers.map((t) => <button type="button" key={t} onClick={() => onPick(t)}>{t}</button>)}
          </div>
        )}
        <label>{travelers.length ? 'Someone else' : 'Your first name'}
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus={!travelers.length} />
        </label>
        <button className="primary" type="submit">Continue</button>
      </form>
    </div>
  );
}
