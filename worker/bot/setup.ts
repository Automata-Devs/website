import { features, type Feature, type Field, type Value } from '../../src/lib/settings.ts';
import { audit, changes } from '../audit.ts';
import { permission } from '../discord.ts';
import { readSettings, saveSettings } from '../settings.ts';
import { form, Problem, slow, whisper, type Handler, type Part, type Use } from './kit.ts';
import { postPanel, type Panel } from './panels.ts';
import { button, card, cut, emoji, icon, input, label, line, plain, row, text, type Component, type Input } from './ui.ts';

type Values = Record<string, Value>;
const PER_FORM = 5;
// The staff applications are set with the website on the dashboard, and here too, because they are decided in Discord.
const mine: Feature[] = features.filter((f) => f.area === 'bot' || f.id === 'applications');
const find = (id: string) => {
  const feature = mine.find((f) => f.id === id);
  if (!feature) throw new Problem('This setting no longer exists.');
  return feature;
};
/** Tables don't fit in a Discord form, so those are only on the dashboard. The "on" switch has its own button. */
const editable = (f: Feature) => f.fields.filter((field) => field.type !== 'rows' && field.id !== 'on');

function shown(field: Field, value: Value): string {
  const none = '-# not set';
  switch (field.type) {
    case 'toggle': return value ? 'Yes' : 'No';
    case 'channel': return value ? `<#${value}>` : none;
    case 'role': return value ? `<@&${value}>` : none;
    case 'channels': return (value as string[]).map((id) => `<#${id}>`).join(' ') || none;
    case 'roles': return (value as string[]).map((id) => `<@&${id}>`).join(' ') || none;
    case 'choice': return field.options.find((o) => o.value === value)?.label ?? none;
    case 'choices': return field.options.filter((o) => (value as string[]).includes(o.value)).map((o) => o.label).join(', ') || none;
    case 'list': return plain(cut((value as string[]).join(', '), 200)) || none;
    case 'rows': return `${(value as unknown[]).length}, change these on the dashboard`;
    default: return plain(cut(String(value).replace(/\n/g, ' '), 120)) || none;
  }
}

const picker = (current?: string): Component => row({ type: 3, custom_id: 'settings', placeholder: 'Choose a feature', options: mine.map((f) => ({ label: f.name, value: f.id, description: cut(f.about, 100), default: f.id === current, ...emoji(f.icon) })) });

function overview(use: Use): Component {
  const state = mine.filter((f) => f.fields[0].id === 'on').map((f) => ({ name: f.name, on: (use.settings as unknown as Record<string, { on: boolean }>)[f.id].on }));
  const names = (on: boolean) => state.filter((f) => f.on === on).map((f) => f.name).join(', ') || 'nothing';
  return card('settings', 'Settings', `${icon('check')}**On** ${names(true)}\n${icon('close')}**Off** ${names(false)}`, [picker()]);
}

function page(f: Feature, values: Values): Component {
  const fields = editable(f);
  const forms = Math.ceil(fields.length / PER_FORM);
  const lines = f.fields.filter((field) => field.id !== 'on').map((field) => `**${field.label}**\n${shown(field, values[field.id])}`);
  return card(f.icon, f.name, f.about, [
    line(), ...(lines.length ? [text(cut(lines.join('\n'), 3000))] : []),
    row(...('on' in values ? [button(`settings-on:${f.id}:${values.on ? 0 : 1}`, values.on ? 'Switch off' : 'Switch on', values.on ? 'plain' : 'good', values.on ? 'close' : 'check')] : []),
      ...Array.from({ length: forms }, (_, i) => button(`settings-edit:${f.id}:${i}`, forms > 1 ? `Change, part ${i + 1}` : 'Change', 'main', 'edit')),
      ...(f.id === 'tickets' || f.id === 'rolemenu' ? [button(`panel:${f.id}`, 'Post it in this channel', 'plain', 'promote')] : [])),
    picker(f.id),
  ]);
}

/** The Discord form field for a setting. */
function control(field: Field, value: Value): Input {
  const custom_id = field.id;
  const required = !!field.required;
  const some = (type: string, ids: string[]) => (ids.length ? { default_values: ids.map((id) => ({ id, type })) } : {});
  switch (field.type) {
    case 'toggle': return { type: 23, custom_id, default: value === true };
    case 'number': return input(custom_id, { max: 6, value: String(value), placeholder: `${field.min} to ${field.max}` });
    case 'choice': return { type: 21, custom_id, options: field.options.map((o) => ({ ...o, default: o.value === value })) };
    case 'choices': return { type: 22, custom_id, required, min_values: required ? 1 : 0, options: field.options.map((o) => ({ ...o, default: (value as string[]).includes(o.value) })) };
    case 'channel': return { type: 8, custom_id, required, min_values: required ? 1 : 0, channel_types: field.kinds ?? [0, 5], ...some('channel', value ? [value as string] : []) };
    case 'channels': return { type: 8, custom_id, required, min_values: required ? 1 : 0, max_values: Math.min(25, field.max ?? 25), channel_types: [0, 5], ...some('channel', value as string[]) };
    case 'role': return { type: 6, custom_id, required, min_values: required ? 1 : 0, ...some('role', value ? [value as string] : []) };
    case 'roles': return { type: 6, custom_id, required, min_values: required ? 1 : 0, max_values: Math.min(25, field.max ?? 25), ...some('role', value as string[]) };
    case 'list': return input(custom_id, { long: true, max: 4000, optional: !required, value: cut((value as string[]).join('\n'), 4000) });
    case 'text': case 'long': return input(custom_id, { long: field.type === 'long', max: field.max, optional: !required, value: value as string });
    case 'rows': throw new Error('not in a form');
  }
}

/** What someone filled in, as the value of the setting. */
function typed(field: Field, value: unknown): unknown {
  switch (field.type) {
    case 'toggle': return value === true;
    case 'number': return /^\d+$/.test(String(value).trim()) ? Number(value) : NaN;
    case 'channel': case 'role': return (value as string[] | undefined)?.[0] ?? '';
    case 'channels': case 'roles': case 'choices': return value ?? [];
    case 'list': return String(value ?? '').split('\n');
    default: return value ?? '';
  }
}

const values = (use: Use, id: string) => (use.settings as unknown as Record<string, Values>)[id];
const guard = (run: Handler): Handler => (use) => (use.can(permission.server) ? run(use) : whisper(card('lock', 'You can’t change settings', 'That needs the Manage Server permission.')));

const save = (use: Use, f: Feature, change: Record<string, unknown>) => slow(use, async () => {
  const result = await saveSettings(use.env, f.id, { ...values(use, f.id), ...change }, { id: use.user.id, name: use.user.username });
  const after = (await readSettings(use.env) as unknown as Record<string, Values>)[f.id], now = page(f, after);
  if ('ok' in result) await audit(use.env, use.user, f.area, f.id, ...changes(f, values(use, f.id), after));
  return 'error' in result ? [card('error', 'Nothing was saved', result.error), now] : now;
}, 'update');

const panel = (use: Use, which: Panel, channel: string) => slow(use, async () => {
  const result = await postPanel(use.env, which, channel);
  if ('error' in result) throw new Problem(result.error);
  await audit(use.env, use.user, 'bot', which, `Posted it in <#${channel}>`);
  return card('check', 'Posted', `It’s in <#${channel}>.`);
});

/** /settings and /panel: the same settings as on the dashboard, without leaving Discord. */
export const setup: Part = {
  id: 'setup',
  commands: [
    { name: 'settings', description: 'Change what the bot does', needs: permission.server, run: (use) => whisper(overview(use)) },
    { name: 'panel', description: 'Post the ticket button or the role menu', needs: permission.server, options: [
      { type: 3, name: 'which', description: 'What should I post?', required: true, choices: [{ name: 'Ticket button', value: 'tickets' }, { name: 'Role menu', value: 'rolemenu' }] },
      { type: 7, name: 'channel', description: 'Where? Leave empty for this channel', channel_types: [0, 5] },
    ], run: (use) => panel(use, use.values.which as Panel, String(use.values.channel ?? use.channel)) },
  ],
  actions: {
    settings: guard((use) => { const f = find(use.event.data.values![0]); return { type: 7, data: { components: [page(f, values(use, f.id))], flags: 1 << 15, allowed_mentions: { parse: [] } } }; }),
    'settings-on': guard((use) => save(use, find(use.args[0]), { on: use.args[1] === '1' })),
    'settings-edit': guard((use) => {
      const f = find(use.args[0]);
      const from = (Number(use.args[1]) || 0) * PER_FORM;
      return form(`settings-save:${f.id}:${use.args[1]}`, f.name, editable(f).slice(from, from + PER_FORM).map((field) => label(field.label, control(field, values(use, f.id)[field.id]), field.type === 'list' ? `One per line. ${field.hint ?? ''}` : field.hint)));
    }),
    'settings-save': guard((use) => {
      const f = find(use.args[0]);
      const from = (Number(use.args[1]) || 0) * PER_FORM;
      return save(use, f, Object.fromEntries(editable(f).slice(from, from + PER_FORM).map((field) => [field.id, typed(field, use.values[field.id])])));
    }),
    panel: guard((use) => panel(use, use.args[0] as Panel, use.channel)),
  },
};
