import type { Category, Item } from '../types';

export const CATEGORY_LABEL: Record<Category, string> = {
  food: '🍜 Food',
  sight: '🏯 Sight',
  shrine: '⛩️ Shrine / temple',
  onsen: '♨️ Onsen',
  shopping: '🛍️ Shopping',
  nightlife: '🌙 Night out',
  activity: '🎟️ Activity',
  other: '📌 Other',
};

export const CATEGORY_ICON: Record<Category, string> = {
  food: '🍜',
  sight: '🏯',
  shrine: '⛩️',
  onsen: '♨️',
  shopping: '🛍️',
  nightlife: '🌙',
  activity: '🎟️',
  other: '📌',
};

export function InterestButton({ item, me, onSave }: { item: Item; me: string; onSave: (i: Item) => void }) {
  const mine = item.interested.includes(me);
  const toggle = () =>
    onSave({ ...item, interested: mine ? item.interested.filter((n) => n !== me) : [...item.interested, me] });
  const title = item.interested.length ? `Want to go: ${item.interested.join(', ')}` : 'Nobody has said they want to go yet';
  return (
    <button className={`interest ${mine ? 'on' : ''}`} onClick={toggle} title={title} aria-pressed={mine}>
      {mine ? '♥' : '♡'} {item.interested.length || ''}
    </button>
  );
}

export function LinkOut({ href }: { href: string }) {
  if (!/^https?:\/\//i.test(href)) return null;
  return (
    <a className="linkout" href={href} target="_blank" rel="noopener noreferrer">
      Link ↗
    </a>
  );
}
