/* eslint-disable -- generated code */
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const CID = 'C-1001';
const ADDR = {
  NJ: { line1: '12 Palmer Square', city: 'Princeton', state: 'NJ', postalCode: '08542' },
  NY: { line1: '350 Fifth Avenue', city: 'New York', state: 'NY', postalCode: '10118' },
  TX: { line1: '10 Main Street', city: 'Austin', state: 'TX', postalCode: '73301' },
};
let st = {};

async function api(ctx, method, path, body) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + path, {
    method,
    ...(body ? { data: body, headers: { 'content-type': 'application/json' } } : {}),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status(), ok: res.ok(), json };
}

async function view(ctx, id = CID) {
  const r = await api(ctx, 'GET', `/api/clients/${id}`);
  ctx.assert(r.ok, 'Could not load the client through the API');
  return r.json;
}

async function openAs(ctx, role, path) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
  await ctx.page.goto(ctx.baseUrl + path);
  await ctx.page.getByLabel('Acting as').waitFor();
}

async function submitAddress(ctx, a) {
  await openAs(ctx, 'ADVISOR', `/clients/${CID}`);
  await ctx.page.getByRole('region', { name: 'Change mailing address' }).waitFor();
  await ctx.page.getByLabel('Street address').fill(a.line1);
  await ctx.page.getByLabel('City').fill(a.city);
  await ctx.page.getByLabel('State').selectOption(a.state);
  await ctx.page.getByLabel('ZIP code').fill(a.postalCode);
  await ctx.page.getByRole('button', { name: /submit address change/i }).click();
  await ctx.page.locator('.notice').first().waitFor();
}

async function pend(ctx, id, address, stage) {
  const r = await api(ctx, 'POST', `/api/clients/${id}/address-changes`, {
    actor: USERS.ADVISOR,
    proposedAddress: address,
  });
  ctx.assert(r.ok, `Could not propose a change for ${id}: ${r.status}`);
  const cid = r.json.addressChanges[0].id;
  if (stage >= 1) {
    const a = await api(ctx, 'POST', `/api/address-changes/${cid}/approve`, {
      actor: USERS.SUPERVISING_PRINCIPAL,
    });
    ctx.assert(a.ok, `Setup approval failed: ${a.status}`);
  }
}

async function latest(ctx) {
  const v = await view(ctx);
  ctx.assert(v.addressChanges.length > 0, 'No address change found');
  return v.addressChanges[0];
}

const card = (ctx) => ctx.page.getByRole('article').first();
const stageLi = (ctx, re) =>
  card(ctx).getByRole('list', { name: 'Progress' }).locator('li').filter({ hasText: re }).first();

async function rowFor(ctx) {
  const row = ctx.page.locator('tbody tr').filter({ hasText: CID });
  await row.first().waitFor();
  return row.first();
}

async function openList(ctx, role = 'ADVISOR') {
  await openAs(ctx, role, '/clients');
  await ctx.page.locator('.summary').waitFor();
}

async function summaryItem(ctx) {
  const item = ctx.page
    .locator('.summary .stat')
    .filter({ hasText: /address changes? to approve/i })
    .first();
  await item.waitFor();
  return item;
}

export default [
  {
    patterns: ["a client's mailing address is in New Jersey and the acting role is Advisor"],
    run: async (ctx) => {
      st = {};
      await openAs(ctx, 'ADVISOR', `/clients/${CID}`);
      const text = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(/NJ|New Jersey/.test(text), `Address is not in New Jersey: ${text}`);
    },
  },
  {
    patterns: ['the Advisor submits a new mailing address in New Jersey'],
    run: async (ctx) => submitAddress(ctx, ADDR.NJ),
  },
  {
    patterns: ['the Advisor submits a new mailing address in New York'],
    run: async (ctx) => submitAddress(ctx, ADDR.NY),
  },
  {
    patterns: ["the new address becomes the client's effective address"],
    run: async (ctx) => {
      const v = await view(ctx);
      ctx.assert(
        v.client.effectiveAddress.line1 === ADDR.NJ.line1,
        'Effective address was not updated',
      );
      const shown = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(shown.includes(ADDR.NJ.line1), `Page shows ${shown}`);
    },
  },
  {
    patterns: ['the change has no approval step and no flagged documents'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(c.flaggedDocuments.length === 0, 'Documents are flagged');
      ctx.assert(c.changesState === false, 'Change is marked as a state change');
      ctx.assert(
        (await card(ctx)
          .getByRole('list', { name: 'Progress' })
          .locator('li')
          .filter({ hasText: /approval/i })
          .count()) === 0 ||
          !/Principal/i.test(await card(ctx).getByRole('list', { name: 'Progress' }).innerText()),
        'An approval step is shown',
      );
      ctx.assert(
        (await card(ctx).locator('.doc-list li').count()) === 0,
        'Flagged documents shown',
      );
    },
  },
  {
    patterns: ["the client's entry shows no change awaiting approval"],
    run: async (ctx) => {
      const r = await api(ctx, 'GET', '/api/clients');
      const e = r.json.clients.find((c) => c.id === CID);
      ctx.assert(e, 'Client missing from list');
      ctx.assert(!e.pendingChangeStatus, `Entry shows ${e.pendingChangeStatus}`);
    },
  },
  {
    patterns: ['the change is awaiting Supervising Principal approval'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(c.status === 'PENDING_PRINCIPAL_APPROVAL', `Status is ${c.status}`);
    },
  },
  {
    patterns: ['the change flags the two affected state tax documents'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(c.flaggedDocuments.length === 2, `Flagged ${c.flaggedDocuments.length} documents`);
      const n = await card(ctx).locator('.doc-list li').count();
      ctx.assert(n === 2, `Page shows ${n} flagged documents`);
    },
  },
  {
    patterns: [
      'the history lists the request, the Supervising Principal approval, the Tax Operations approval and the effective step in that order',
    ],
    run: async (ctx) => {
      const items = await card(ctx)
        .getByRole('region', { name: 'History' })
        .locator('li')
        .allInnerTexts();
      const find = (re, from = 0) => items.findIndex((t, i) => i >= from && re.test(t));
      const a = find(/requested/i);
      const b = find(/Approved[\s\S]*Supervising Principal/i, a + 1);
      const c = find(/Approved[\s\S]*Tax Operations/i, b + 1);
      const d = find(/effective/i, c + 1);
      ctx.assert(a >= 0 && b > a && c > b && d > c, `History order wrong: ${items.join(' | ')}`);
    },
  },
  {
    patterns: ['the earlier entries are unchanged'],
    run: async (ctx) => {
      const c = await latest(ctx);
      const h = c.history;
      ctx.assert(h.length >= 4, 'History is too short');
      for (let i = 1; i < h.length; i++) {
        ctx.assert(Date.parse(h[i].at) >= Date.parse(h[i - 1].at), 'History is out of order');
      }
      ctx.assert(/requested/i.test(h[0].action), `First entry is ${h[0].action}`);
      const ap = h.filter((e) => e.action === 'Approved');
      ctx.assert(
        ap.length === 2 &&
          ap[0].role === 'SUPERVISING_PRINCIPAL' &&
          ap[1].role === 'TAX_OPERATIONS',
        'Approval entries were altered',
      );
    },
  },
  {
    patterns: [
      'the card states that Tax Operations must also approve before the new address takes effect',
    ],
    run: async (ctx) => {
      const t = await card(ctx).locator('.approval').innerText();
      ctx.assert(
        /Tax Operations/i.test(t) && /also/i.test(t) && /approve/i.test(t),
        `Card says: ${t}`,
      );
    },
  },
  {
    patterns: ['a locked note identifies the Supervising Principal as the role awaited'],
    run: async (ctx) => {
      const t = await card(ctx).locator('.approval').innerText();
      ctx.assert(/Supervising Principal/i.test(t), `Note says: ${t}`);
    },
  },
  {
    patterns: ['a locked note identifies Tax Operations as the role awaited'],
    run: async (ctx) => {
      const t = await card(ctx).locator('.approval').innerText();
      ctx.assert(/Tax Operations/i.test(t), `Note says: ${t}`);
    },
  },
  {
    patterns: ['the change is shown as awaiting Tax Operations'],
    run: async (ctx) => {
      const t = await card(ctx).locator('header').first().innerText();
      ctx.assert(/Tax Operations/i.test(t), `Change header says: ${t}`);
    },
  },
  {
    patterns: ["the Supervising Principal stage is shown as done with the approver's name"],
    run: async (ctx) => {
      const li = stageLi(ctx, /Principal/);
      const cls = (await li.getAttribute('class')) ?? '';
      ctx.assert(cls.includes('is-done'), 'Supervising Principal stage is not done');
      const t = await li.innerText();
      ctx.assert(t.includes(USERS.SUPERVISING_PRINCIPAL.name), `Stage lacks approver name: ${t}`);
    },
  },
  {
    patterns: ["the change's audit history appears alongside"],
    run: async (ctx) => {
      const h = card(ctx).getByRole('region', { name: 'History' });
      ctx.assert((await h.count()) > 0, 'No history on the card');
      ctx.assert((await h.locator('li').count()) > 0, 'History is empty');
    },
  },
  {
    patterns: ['the confirmation says the new address is effective'],
    run: async (ctx) => {
      const t = await ctx.page.locator('.notice').first().innerText();
      ctx.assert(/effective/i.test(t), `Confirmation says: ${t}`);
    },
  },
  {
    patterns: ["one client's address change is awaiting Supervising Principal approval"],
    run: async (ctx) => {
      st = {};
      await pend(ctx, 'C-1001', ADDR.TX, 0);
    },
  },
  {
    patterns: [
      "another client's address change is awaiting Tax Operations approval after Supervising Principal approval",
    ],
    run: async (ctx) => pend(ctx, 'C-1002', ADDR.NJ, 1),
  },
  {
    patterns: [
      "a client's address change is awaiting Tax Operations approval after Supervising Principal approval",
      'only address changes awaiting Tax Operations approval after Supervising Principal approval are outstanding',
    ],
    run: async (ctx) => {
      st = {};
      await pend(ctx, CID, ADDR.TX, 1);
    },
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => openList(ctx, 'ADVISOR'),
  },
  {
    patterns: ['an Advisor opens the client list'],
    run: async (ctx) => openList(ctx, 'ADVISOR'),
  },
  {
    patterns: ['the summary counts both changes as awaiting approval'],
    run: async (ctx) => {
      const t = await (await summaryItem(ctx)).locator('.figure').innerText();
      ctx.assert(t.trim() === '2', `Summary counts ${t}`);
    },
  },
  {
    patterns: ['the summary names the Supervising Principal as the party still to act'],
    run: async (ctx) => {
      const t = await (await summaryItem(ctx)).innerText();
      ctx.assert(/Supervising Principal/i.test(t), `Summary says: ${t}`);
    },
  },
  {
    patterns: ['the summary names Tax Operations as the party still to act'],
    run: async (ctx) => {
      const t = await (await summaryItem(ctx)).innerText();
      ctx.assert(/Tax Operations/i.test(t), `Summary says: ${t}`);
    },
  },
  {
    patterns: ["that client's row shows awaiting Tax Operations"],
    run: async (ctx) => {
      const t = await (await rowFor(ctx)).innerText();
      ctx.assert(/awaiting Tax Operations/i.test(t), `Row says: ${t}`);
    },
  },
  {
    patterns: ['the row is marked as needing a person'],
    run: async (ctx) => {
      const cls = (await (await rowFor(ctx)).getAttribute('class')) ?? '';
      ctx.assert(cls.includes('needs-person'), `Row class: ${cls}`);
    },
  },
  {
    patterns: ["that client's row shows no change awaiting approval"],
    run: async (ctx) => {
      const t = await (await rowFor(ctx)).innerText();
      ctx.assert(!/awaiting/i.test(t), `Row says: ${t}`);
      ctx.assert(/none open|no change/i.test(t), `Row does not say nothing is open: ${t}`);
    },
  },
  {
    patterns: ['the row is not marked as needing a person'],
    run: async (ctx) => {
      const cls = (await (await rowFor(ctx)).getAttribute('class')) ?? '';
      ctx.assert(!cls.includes('needs-person'), `Row class: ${cls}`);
    },
  },
];
