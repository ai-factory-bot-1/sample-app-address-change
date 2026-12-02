/* eslint-disable -- generated code */
const ROLES = {
  Advisor: { name: 'Alex Morgan', role: 'ADVISOR' },
  'Supervising Principal': { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  Operations: { name: 'Sam Rivera', role: 'OPERATIONS' },
  'Tax Operations': { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const CLIENT_A = 'C-1001'; // Jordan Lee, NJ
const CLIENT_B = 'C-1003'; // Daniel Kim, WA
const OUT_OF_STATE = {
  line1: '12 Ocean Avenue',
  city: 'Los Angeles',
  state: 'CA',
  postalCode: '90001',
};

const S = { changes: {}, responses: [] };
const st = () => S;

async function view(ctx, clientId) {
  const res = await ctx.page.request.get(`${ctx.baseUrl}/api/clients/${clientId}`);
  return await res.json();
}
async function propose(ctx, clientId, roleName, address) {
  return await ctx.page.request.post(`${ctx.baseUrl}/api/clients/${clientId}/address-changes`, {
    data: { actor: ROLES[roleName], proposedAddress: address },
  });
}
async function approve(ctx, changeId, roleName) {
  return await ctx.page.request.post(`${ctx.baseUrl}/api/address-changes/${changeId}/approve`, {
    data: { actor: ROLES[roleName] },
  });
}
async function latest(ctx, clientId) {
  const v = await view(ctx, clientId);
  return v.addressChanges[0];
}
async function create(ctx, clientId, stages) {
  const res = await propose(ctx, clientId, 'Advisor', OUT_OF_STATE);
  ctx.assert(res.ok(), `Could not propose the address change: ${res.status()} ${await res.text()}`);
  const change = (await res.json()).addressChanges[0];
  for (const who of stages) {
    const r = await approve(ctx, change.id, who);
    ctx.assert(r.ok(), `Could not approve as ${who}: ${r.status()} ${await r.text()}`);
  }
  return change.id;
}
const mainClient = () => CLIENT_A;
const mainChange = async (ctx, clientId = CLIENT_A) => (await latest(ctx, clientId)).id;

async function gotoClient(ctx, clientId, roleName) {
  await ctx.page.goto(`${ctx.baseUrl}/clients/${clientId}`);
  await ctx.page.locator('#acting-as').selectOption({ label: roleName });
  await ctx.page.getByRole('heading', { level: 1 }).waitFor();
}
const approveButton = (ctx) => ctx.page.getByRole('button', { name: /approve/i });
const card = (ctx, id) =>
  ctx.page.getByRole('article', { name: new RegExp(`Address change ${id}`) });
const isTax = (s) => /TAX/i.test(s);
const isPrincipal = (s) => /PRINCIPAL/i.test(s);

async function expectRefused(ctx) {
  const rs = st(ctx).responses;
  ctx.assert(rs.length > 0, 'No request was made');
  for (const r of rs)
    ctx.assert(r.status() >= 400 && r.status() < 500, `Expected refusal, got ${r.status()}`);
}
async function apiApproveAs(ctx, roleName) {
  const r = await approve(ctx, await mainChange(ctx), roleName);
  st(ctx).responses = [r];
}

const principalWaiting = async (ctx) => {
  await create(ctx, CLIENT_A, []);
};
const taxWaiting = async (ctx) => {
  await create(ctx, CLIENT_A, ['Supervising Principal']);
};

async function openList(ctx, roleName) {
  await ctx.page.goto(`${ctx.baseUrl}/clients`);
  await ctx.page.locator('#acting-as').selectOption({ label: roleName });
  await ctx.page.locator('table').waitFor();
}
const approvalStat = (ctx) =>
  ctx.page.locator('.summary .stat', { hasText: 'Address changes to approve' });
const statNumber = async (loc, ctx) => Number((await loc.locator('.figure').innerText()).trim());

export default [
  {
    patterns: ['The application is open'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('#acting-as').waitFor();
    },
  },
  {
    patterns: ['A user opens the acting-role selector'],
    run: async (ctx) => {
      await ctx.page.locator('#acting-as').focus();
    },
  },
  {
    patterns: ['Tax Operations is available as an acting role'],
    run: async (ctx) => {
      const texts = await ctx.page.locator('#acting-as option').allInnerTexts();
      ctx.assert(
        texts.some((t) => t.trim() === 'Tax Operations'),
        `Tax Operations not offered: ${texts.join(', ')}`,
      );
    },
  },
  {
    patterns: ['The user selects Tax Operations'],
    run: async (ctx) => {
      await ctx.page.locator('#acting-as').selectOption({ label: 'Tax Operations' });
    },
  },
  {
    patterns: ['The acting role is Tax Operations'],
    run: async (ctx) => {
      const label = await ctx.page.locator('#acting-as option:checked').innerText();
      ctx.assert(label.trim() === 'Tax Operations', `Acting role is ${label}`);
    },
  },
  {
    patterns: ['An Advisor is preparing an address change for a client'],
    run: async (ctx) => {
      await gotoClient(ctx, CLIENT_A, 'Advisor');
    },
  },
  {
    patterns: ["The Advisor selects a state different from the client's current state"],
    run: async (ctx) => {
      await ctx.page.getByLabel('State').selectOption('CA');
    },
  },
  {
    patterns: [
      'The Advisor sees that both the Supervising Principal and Tax Operations must approve the change before it takes effect',
    ],
    run: async (ctx) => {
      const text = await ctx.page.locator('.route-hint').innerText();
      ctx.assert(/Supervising Principal/i.test(text), `Hint lacks Supervising Principal: ${text}`);
      ctx.assert(/Tax Operations/i.test(text), `Hint lacks Tax Operations: ${text}`);
      ctx.assert(/approv/i.test(text), `Hint lacks approval: ${text}`);
    },
  },
  {
    patterns: [
      'A client has an out-of-state address change waiting for Supervising Principal approval',
    ],
    run: principalWaiting,
  },
  {
    patterns: [
      'A client has an out-of-state address change waiting for Tax Operations approval after Supervising Principal approval',
      'The client list includes a client with an out-of-state address change waiting for Tax Operations approval after Supervising Principal approval',
    ],
    run: taxWaiting,
  },
  {
    patterns: [
      'Another client has an out-of-state address change waiting for Tax Operations approval after Supervising Principal approval',
    ],
    run: async (ctx) => {
      await create(ctx, CLIENT_B, ['Supervising Principal']);
    },
  },
  {
    patterns: [
      'An out-of-state address change has been approved by both the Supervising Principal and Tax Operations',
    ],
    run: async (ctx) => {
      await create(ctx, CLIENT_A, ['Supervising Principal', 'Tax Operations']);
    },
  },
  {
    patterns: ['A Supervising Principal approves the change'],
    run: async (ctx) => {
      const before = await latest(ctx, mainClient(ctx));
      st(ctx).before = JSON.parse(JSON.stringify(before.history));
      const r = await approve(ctx, await mainChange(ctx), 'Supervising Principal');
      ctx.assert(r.ok(), `Approval failed: ${r.status()} ${await r.text()}`);
    },
  },
  {
    patterns: ['A Tax Operations user approves the change'],
    run: async (ctx) => {
      const before = await latest(ctx, mainClient(ctx));
      st(ctx).before = JSON.parse(JSON.stringify(before.history));
      const r = await approve(ctx, await mainChange(ctx), 'Tax Operations');
      ctx.assert(r.ok(), `Approval failed: ${r.status()} ${await r.text()}`);
    },
  },
  {
    patterns: ['The approval is recorded'],
    run: async (ctx) => {
      const c = await latest(ctx, mainClient(ctx));
      const last = c.history.at(-1);
      ctx.assert(c.history.length > st(ctx).before.length, 'No history entry was added');
      ctx.assert(
        last.role === 'SUPERVISING_PRINCIPAL' && /approv/i.test(last.action),
        `Last entry is not the principal approval: ${JSON.stringify(last)}`,
      );
    },
  },
  {
    patterns: ['The change is waiting for Tax Operations approval'],
    run: async (ctx) => {
      const c = await latest(ctx, mainClient(ctx));
      ctx.assert(isTax(c.status), `Status is ${c.status}`);
    },
  },
  {
    patterns: ["The client's current address remains effective"],
    run: async (ctx) => {
      const v = await view(ctx, mainClient(ctx));
      const c = v.addressChanges[0];
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(c.previousAddress),
        `Effective address changed: ${JSON.stringify(v.client.effectiveAddress)}`,
      );
    },
  },
  {
    patterns: ['The change is effective'],
    run: async (ctx) => {
      const c = await latest(ctx, mainClient(ctx));
      ctx.assert(c.status === 'EFFECTIVE', `Status is ${c.status}`);
    },
  },
  {
    patterns: ["The client's effective address is the proposed address"],
    run: async (ctx) => {
      const v = await view(ctx, mainClient(ctx));
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) ===
          JSON.stringify(v.addressChanges[0].proposedAddress),
        `Effective address is ${JSON.stringify(v.client.effectiveAddress)}`,
      );
    },
  },
  {
    patterns: ['A Tax Operations user requests approval through the API'],
    run: async (ctx) => apiApproveAs(ctx, 'Tax Operations'),
  },
  {
    patterns: ['The Supervising Principal requests approval through the API'],
    run: async (ctx) => apiApproveAs(ctx, 'Supervising Principal'),
  },
  {
    patterns: [
      'The approval is refused',
      'The proposal is refused',
      'Each approval request is refused',
    ],
    run: expectRefused,
  },
  {
    patterns: ['The change remains waiting for Supervising Principal approval'],
    run: async (ctx) => {
      const c = await latest(ctx, mainClient(ctx));
      ctx.assert(isPrincipal(c.status), `Status is ${c.status}`);
    },
  },
  {
    patterns: [
      'The change remains waiting for Tax Operations approval',
      'The existing change remains waiting for Tax Operations approval',
    ],
    run: async (ctx) => {
      const c = await latest(ctx, mainClient(ctx));
      ctx.assert(isTax(c.status), `Status is ${c.status}`);
    },
  },
  {
    patterns: ['A Supervising Principal opens the client page'],
    run: async (ctx) => gotoClient(ctx, mainClient(ctx), 'Supervising Principal'),
  },
  {
    patterns: ['A Tax Operations user opens the client page'],
    run: async (ctx) => gotoClient(ctx, mainClient(ctx), 'Tax Operations'),
  },
  {
    patterns: ['An Advisor opens the client page'],
    run: async (ctx) => gotoClient(ctx, mainClient(ctx), 'Advisor'),
  },
  {
    patterns: ['A user opens the client page'],
    run: async (ctx) => gotoClient(ctx, mainClient(ctx), 'Advisor'),
  },
  {
    patterns: [
      'The Supervising Principal can approve the change',
      'The Tax Operations user can approve the change',
    ],
    run: async (ctx) => {
      const n = await ctx.page.getByRole('button', { name: /approve address change/i }).count();
      ctx.assert(n > 0, 'Approval action is not offered');
    },
  },
  {
    patterns: ['The approval action is not offered'],
    run: async (ctx) => {
      const n = await approveButton(ctx).count();
      ctx.assert(n === 0, 'Approval action is offered');
    },
  },
  {
    patterns: [
      'An Advisor and an Operations user open each client page and request approval of each change through the API',
    ],
    run: async (ctx) => {
      const s = st(ctx);
      s.responses = [];
      s.offered = 0;
      for (const roleName of ['Advisor', 'Operations']) {
        for (const clientId of [CLIENT_A, CLIENT_B]) {
          await gotoClient(ctx, clientId, roleName);
          await ctx.page.getByRole('article').first().waitFor();
          s.offered += await approveButton(ctx).count();
          s.responses.push(await approve(ctx, await mainChange(ctx, clientId), roleName));
        }
      }
    },
  },
  {
    patterns: ['Neither role is offered the approval action on either page'],
    run: async (ctx) => {
      ctx.assert(st(ctx).offered === 0, 'Approval action was offered');
    },
  },
  {
    patterns: ['The address change has existing history entries'],
    run: async (ctx) => {
      const c = await latest(ctx, mainClient(ctx));
      ctx.assert(c.history.length > 0, 'No history entries');
    },
  },
  {
    patterns: [
      "The history records the Supervising Principal's approval after the existing entries",
      'The history records the Tax Operations approval after the earlier entries',
    ],
    run: async (ctx) => {
      const c = await latest(ctx, mainClient(ctx));
      const before = st(ctx).before;
      ctx.assert(
        c.history.length === before.length + 1,
        `Expected one new entry, got ${c.history.length - before.length}`,
      );
      const last = c.history.at(-1);
      ctx.assert(/approv/i.test(last.action), `Last entry is ${last.action}`);
      const want = isTax(c.status) ? 'SUPERVISING_PRINCIPAL' : 'TAX_OPERATIONS';
      ctx.assert(c.status === 'EFFECTIVE' || last.role === want, `Unexpected role ${last.role}`);
      if (c.status === 'EFFECTIVE')
        ctx.assert(/TAX/.test(last.role), `Last approval role is ${last.role}`);
    },
  },
  {
    patterns: [
      'The existing entries are unchanged',
      "The earlier entries, including the Supervising Principal's approval, are unchanged",
    ],
    run: async (ctx) => {
      const c = await latest(ctx, mainClient(ctx));
      const before = st(ctx).before;
      ctx.assert(
        JSON.stringify(c.history.slice(0, before.length)) === JSON.stringify(before),
        'Earlier history entries changed',
      );
    },
  },
  {
    patterns: ['The change shows that neither approver has approved yet'],
    run: async (ctx) => {
      const text = await card(ctx, await mainChange(ctx)).innerText();
      ctx.assert(
        /Supervising Principal/i.test(text) && /Tax Operations/i.test(text),
        `Card does not show both approvers: ${text}`,
      );
      ctx.assert(
        !/(Supervising Principal|Tax Operations)[^\n]*\bapproved\b/i.test(text),
        `Card shows an approval: ${text}`,
      );
    },
  },
  {
    patterns: [
      'The change shows that Supervising Principal and Tax Operations approvals are outstanding',
    ],
    run: async (ctx) => {
      const text = await card(ctx, await mainChange(ctx)).innerText();
      ctx.assert(
        /Supervising Principal/i.test(text) && /Tax Operations/i.test(text),
        `Both approvers not shown: ${text}`,
      );
      ctx.assert(
        /outstanding|awaiting|waiting|pending|needed|required/i.test(text),
        `No outstanding indication: ${text}`,
      );
    },
  },
  {
    patterns: ['The change shows that the Supervising Principal has approved'],
    run: async (ctx) => {
      const text = await card(ctx, await mainChange(ctx)).innerText();
      ctx.assert(
        /Supervising Principal|Principal|Priya Shah/i.test(text) && /approved/i.test(text),
        `Principal approval not shown: ${text}`,
      );
    },
  },
  {
    patterns: ['The change shows that Tax Operations approval is outstanding'],
    run: async (ctx) => {
      const text = await card(ctx, await mainChange(ctx)).innerText();
      ctx.assert(
        /Tax Operations/i.test(text) &&
          /outstanding|awaiting|waiting|pending|needed|required/i.test(text),
        `Tax Operations outstanding not shown: ${text}`,
      );
    },
  },
  {
    patterns: ['The change shows that both approvers have approved'],
    run: async (ctx) => {
      const text = await card(ctx, await mainChange(ctx)).innerText();
      ctx.assert(
        /Supervising Principal|Principal|Priya Shah/i.test(text) &&
          /Tax Operations|Taylor Brooks/i.test(text) &&
          /approved/i.test(text),
        `Both approvals not shown: ${text}`,
      );
    },
  },
  {
    patterns: ['No approval is shown as outstanding'],
    run: async (ctx) => {
      const text = await card(ctx, await mainChange(ctx)).innerText();
      ctx.assert(
        !/outstanding|awaiting|waiting|pending/i.test(text),
        `Outstanding approval shown: ${text}`,
      );
    },
  },
  {
    patterns: ['A Supervising Principal approves the change on the client page'],
    run: async (ctx) => {
      await gotoClient(ctx, mainClient(ctx), 'Supervising Principal');
      await ctx.page.getByRole('button', { name: /approve address change/i }).click();
      await ctx.page.locator('.notice, [role="status"], [role="alert"]').first().waitFor();
    },
  },
  {
    patterns: ['The page communicates that Tax Operations approval is still required'],
    run: async (ctx) => {
      const text = await ctx.page.locator('main').innerText();
      ctx.assert(/Tax Operations/i.test(text), 'Page does not mention Tax Operations');
      ctx.assert(/approv/i.test(text), 'Page does not mention approval');
    },
  },
  {
    patterns: ["The page communicates that the client's current address remains effective"],
    run: async (ctx) => {
      const text = await ctx.page.locator('main').innerText();
      ctx.assert(
        /current address[^.]*(effective|in effect)|stays in effect|remains (in effect|effective)/i.test(
          text,
        ),
        'Page does not say the current address stays effective',
      );
    },
  },
  {
    patterns: ['The Advisor cannot propose another address change on the page'],
    run: async (ctx) => {
      const n = await ctx.page.getByRole('button', { name: /submit address change/i }).count();
      ctx.assert(n === 0, 'Submit address change is offered');
    },
  },
  {
    patterns: ['The Advisor proposes another valid address change through the API'],
    run: async (ctx) => {
      const r = await propose(ctx, mainClient(ctx), 'Advisor', {
        line1: '9 Elm Street',
        city: 'Austin',
        state: 'TX',
        postalCode: '73301',
      });
      st(ctx).responses = [r];
    },
  },
  {
    patterns: ['The list also includes a client with no pending address change'],
    run: async (ctx) => {
      const v = await view(ctx, CLIENT_B);
      ctx.assert(
        !v.addressChanges.some((c) => c.status !== 'EFFECTIVE'),
        'Client B has a pending change',
      );
    },
  },
  {
    patterns: ['A user opens the client list'],
    run: async (ctx) => openList(ctx, 'Advisor'),
  },
  {
    patterns: ['The client waiting for Tax Operations is shown as having a pending address change'],
    run: async (ctx) => {
      const row = ctx.page.locator('tr', { hasText: 'Jordan Lee' });
      const text = await row.innerText();
      ctx.assert(
        !/None open/i.test(text) && /approval|pending|waiting/i.test(text),
        `Row shows no pending change: ${text}`,
      );
    },
  },
  {
    patterns: ['The approval count includes that change'],
    run: async (ctx) => {
      const n = await statNumber(approvalStat(ctx), ctx);
      ctx.assert(n >= 1, `Approval count is ${n}`);
    },
  },
  {
    patterns: ['The no-open-changes count excludes that client'],
    run: async (ctx) => {
      const total = (await (await ctx.page.request.get(`${ctx.baseUrl}/api/clients`)).json())
        .clients.length;
      const n = await statNumber(
        ctx.page.locator('.summary .stat', { hasText: 'No open changes' }),
        ctx,
      );
      ctx.assert(n === total - 1, `No-open-changes is ${n}, expected ${total - 1}`);
    },
  },
  {
    patterns: ['The user applies the approval filter'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: /to approve/i }).click();
    },
  },
  {
    patterns: ['The client waiting for Tax Operations remains in the list'],
    run: async (ctx) => {
      const n = await ctx.page.locator('tbody tr', { hasText: 'Jordan Lee' }).count();
      ctx.assert(n === 1, 'Client waiting for Tax Operations is not listed');
    },
  },
  {
    patterns: ['The client with no pending address change is excluded'],
    run: async (ctx) => {
      const n = await ctx.page.locator('tbody tr', { hasText: 'Daniel Kim' }).count();
      ctx.assert(n === 0, 'Client with no pending change is still listed');
    },
  },
  {
    patterns: ['A caller requests the client list through the API'],
    run: async (ctx) => {
      const r = await ctx.page.request.get(`${ctx.baseUrl}/api/clients`);
      st(ctx).list = await r.json();
    },
  },
  {
    patterns: [
      "The client's list entry indicates a pending address change waiting for Tax Operations approval",
    ],
    run: async (ctx) => {
      const entry = st(ctx).list.clients.find((c) => c.id === mainClient(ctx));
      ctx.assert(
        entry && entry.pendingChangeStatus && isTax(entry.pendingChangeStatus),
        `Entry: ${JSON.stringify(entry)}`,
      );
    },
  },
  {
    patterns: ['No address changes are waiting for Supervising Principal approval'],
    run: async (ctx) => {
      const list = (await (await ctx.page.request.get(`${ctx.baseUrl}/api/clients`)).json())
        .clients;
      ctx.assert(
        !list.some((c) => c.pendingChangeStatus && isPrincipal(c.pendingChangeStatus)),
        'A change is waiting for the principal',
      );
    },
  },
  {
    patterns: ['A Supervising Principal opens the client list'],
    run: async (ctx) => openList(ctx, 'Supervising Principal'),
  },
  {
    patterns: ['A Tax Operations user opens the client list'],
    run: async (ctx) => openList(ctx, 'Tax Operations'),
  },
  {
    patterns: [
      'The summary does not indicate that the change is waiting for the Supervising Principal',
    ],
    run: async (ctx) => {
      const text = await approvalStat(ctx).innerText();
      ctx.assert(
        !/Supervising Principal|waiting for you/i.test(text),
        `Summary indicates principal: ${text}`,
      );
    },
  },
];
