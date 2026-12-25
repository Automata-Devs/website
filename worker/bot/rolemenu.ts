import { giveRole, takeRole, unsafe } from '../discord.ts';
import { Problem, slow, whisper, type Part, type Use } from './kit.ts';
import { button, card, emoji, row, type Component } from './ui.ts';

export const rolePanel = (title: string, body: string): Component => card('roles', title, body, [row(button('roles', 'Choose roles', 'main', 'roles'))]);

function menu(use: Use) {
  const s = use.settings.rolemenu;
  if (!s.roles.length) return whisper(card('roles', 'No roles yet', 'Staff still have to add roles to this menu.'));
  return whisper(card('roles', s.title, s.text, [row({
    type: 3, custom_id: 'roles-pick', placeholder: s.single ? 'Choose a role' : 'Choose your roles', min_values: 0, max_values: s.single ? 1 : s.roles.length,
    options: s.roles.map((r) => ({ label: r.label, value: r.role, ...(r.about && { description: r.about }), ...emoji('roles'), default: use.member.roles.includes(r.role) })).map((o, i, all) => (s.single && all.findIndex((x) => x.default) !== i ? { ...o, default: false } : o)),
  })]));
}

/** Members pick their own roles, from the list in the settings and nothing else. */
export const rolemenu: Part = {
  id: 'rolemenu',
  commands: [{ name: 'roles', description: 'Pick your own roles', run: menu }],
  actions: {
    roles: menu,
    'roles-pick': (use) => slow(use, async () => {
      const listed = use.settings.rolemenu.roles.map((r) => r.role);
      const chosen = (use.event.data.values ?? []).filter((r) => listed.includes(r));
      const add = chosen.filter((r) => !use.member.roles.includes(r));
      const remove = listed.filter((r) => use.member.roles.includes(r) && !chosen.includes(r));
      const [refused] = (add.length ? await unsafe(use.env, add) : new Map<string, string>()).values();
      if (refused) throw new Problem(`${refused} Please tell our staff.`);
      for (const r of add) await giveRole(use.env, use.user.id, r, 'Role menu');
      for (const r of remove) await takeRole(use.env, use.user.id, r, 'Role menu');
      const list = (ids: string[]) => ids.map((r) => `<@&${r}>`).join(' ');
      return card('check', 'Your roles are up to date', [add.length ? `Added ${list(add)}` : '', remove.length ? `Removed ${list(remove)}` : ''].filter(Boolean).join('\n') || 'Nothing changed.');
    }),
  },
};
