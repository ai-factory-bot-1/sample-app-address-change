/* eslint-disable -- generated code */
const CLIENT = 'C-1001';
const ACTORS = {
  advisor: { name: 'Alex Morgan', role: 'ADVISOR' },
  principal: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  tax: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const ROLE_LABEL = {
  advisor: 'Advisor',
  principal: 'Supervising Principal',
  tax: 'Tax Operations',
};
const states = new WeakMap();
const st = (ctx) => {
  if (!states.has(ctx.page)) states.set(ctx.page, {});
  return states.get(ctx.page);
};

async function api(ctx, method, path, data) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + path, { method, data });
  let body = null;
  try {
    body = await res.json();
  } catch {}
  return { status: res.status(), body };
}
async function propose(ctx) {
  const r = await api(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
    actor: ACTORS.advisor,
    proposedAddress: { line1: '1 Broadway', city: 'New York', state: 'NY', postalCode: '10004' },
  });
  ctx.assert(r.status === 201, 'Could not create address change: ' + JSON.stringify(r.body));
  st(ctx).changeId = r.body.addressChanges[0].id;
}
async function approve(ctx, actor) {
  return api(ctx, 'POST', `/api/address-changes/${st(ctx).changeId}/approve`, { actor });
}
async function view(ctx) {
  const r = await api(ctx, 'GET', `/api/clients/${CLIENT}`);
  return r.body;
}
async function openClientAs(ctx, who) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate(
    (role) => window.localStorage.setItem('advisor-workstation.role', role),
    ACTORS[who].role,
  );
  await ctx.page.goto(ctx.baseUrl + '/clients/' + CLIENT);
  await ctx.page.getByRole('heading', { name: 'Jordan Lee' }).waitFor();
}
const card = (ctx) => ctx.page.getByRole('article').first();

export default [
  {
    patterns: ['A user has the application open'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
    },
  },
  {
    patterns: ['The user opens the acting-role picker'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').focus();
    },
  },
  {
    patterns: ['Tax Operations is available as a role'],
    run: async (ctx) => {
      const n = await ctx.page
        .getByLabel('Acting as')
        .locator('option', { hasText: 'Tax Operations' })
        .count();
      ctx.assert(n > 0, 'Tax Operations is not an option in the acting-role picker');
    },
  },
  {
    patterns: [
      'A client has an out-of-state address change awaiting Supervising Principal approval',
    ],
    run: async (ctx) => {
      await propose(ctx);
    },
  },
  {
    patterns: ['A client has an out-of-state address change awaiting Tax Operations approval'],
    run: async (ctx) => {
      await propose(ctx);
      const r = await approve(ctx, ACTORS.principal);
      ctx.assert(r.status === 200, 'Principal approval failed: ' + JSON.stringify(r.body));
    },
  },
  {
    patterns: [
      'An out-of-state address change has been approved by a Supervising Principal and a different Tax Operations person',
    ],
    run: async (ctx) => {
      await propose(ctx);
      const a = await approve(ctx, ACTORS.principal);
      ctx.assert(a.status === 200, 'Principal approval failed');
      const b = await approve(ctx, ACTORS.tax);
      ctx.assert(b.status === 200, 'Tax Operations approval failed: ' + JSON.stringify(b.body));
    },
  },
  {
    patterns: ['A Supervising Principal approves the change'],
    run: async (ctx) => {
      st(ctx).last = await approve(ctx, ACTORS.principal);
    },
  },
  {
    patterns: [
      'The Tax Operations approver is a different person from the Supervising Principal approver',
    ],
    run: async (ctx) => {
      ctx.assert(ACTORS.tax.name !== ACTORS.principal.name, 'Same person');
    },
  },
  {
    patterns: [
      'The Tax Operations approver approves the change through the API',
      'A Tax Operations user attempts to approve the change through the API',
    ],
    run: async (ctx) => {
      st(ctx).last = await approve(ctx, ACTORS.tax);
    },
  },
  {
    patterns: ['A Supervising Principal attempts to approve the change through the API'],
    run: async (ctx) => {
      st(ctx).last = await approve(ctx, ACTORS.principal);
    },
  },
  {
    patterns: [
      'The person who gave the Supervising Principal approval attempts to approve it as Tax Operations through the API',
    ],
    run: async (ctx) => {
      st(ctx).last = await approve(ctx, { name: ACTORS.principal.name, role: 'TAX_OPERATIONS' });
    },
  },
  {
    patterns: [
      'An Advisor attempts to request another address change for the client through the API',
    ],
    run: async (ctx) => {
      st(ctx).last = await api(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
        actor: ACTORS.advisor,
        proposedAddress: {
          line1: '9 Elm Street',
          city: 'Austin',
          state: 'TX',
          postalCode: '73301',
        },
      });
    },
  },
  {
    patterns: ['The approval is accepted'],
    run: async (ctx) => {
      const r = st(ctx).last;
      ctx.assert(
        r && r.status >= 200 && r.status < 300,
        'Approval was not accepted, status ' + r?.status,
      );
    },
  },
  {
    patterns: ['The approval is rejected', 'The request is rejected'],
    run: async (ctx) => {
      const r = st(ctx).last;
      ctx.assert(
        r && r.status >= 400 && r.status < 500,
        'Expected a rejection, got status ' + r?.status,
      );
    },
  },
  {
    patterns: [
      'The change awaits Tax Operations approval',
      'The change still awaits Tax Operations approval',
      'The existing change still awaits Tax Operations approval',
    ],
    run: async (ctx) => {
      const v = await view(ctx);
      const c = v.addressChanges.find((x) => x.id === st(ctx).changeId);
      ctx.assert(
        c && c.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        'Change status is ' + c?.status,
      );
    },
  },
  {
    patterns: ['The change still awaits Supervising Principal approval'],
    run: async (ctx) => {
      const v = await view(ctx);
      const c = v.addressChanges.find((x) => x.id === st(ctx).changeId);
      ctx.assert(c && c.status === 'PENDING_PRINCIPAL_APPROVAL', 'Change status is ' + c?.status);
    },
  },
  {
    patterns: ["The client's current address remains effective"],
    run: async (ctx) => {
      const v = await view(ctx);
      const a = v.client.effectiveAddress;
      ctx.assert(
        a.state === 'NJ' && a.line1 === '41 Nassau Street',
        'Effective address changed: ' + JSON.stringify(a),
      );
    },
  },
  {
    patterns: ["The proposed address becomes the client's effective address"],
    run: async (ctx) => {
      const v = await view(ctx);
      const a = v.client.effectiveAddress;
      ctx.assert(
        a.state === 'NY' && a.line1 === '1 Broadway',
        'Effective address is ' + JSON.stringify(a),
      );
    },
  },
  {
    patterns: ['A user opens the client page'],
    run: async (ctx) => {
      await openClientAs(ctx, 'advisor');
    },
  },
  {
    patterns: ['An Advisor opens the client page'],
    run: async (ctx) => {
      await openClientAs(ctx, 'advisor');
    },
  },
  {
    patterns: ['A Supervising Principal opens the client page'],
    run: async (ctx) => {
      await openClientAs(ctx, 'principal');
    },
  },
  {
    patterns: ['A Tax Operations user opens the client page'],
    run: async (ctx) => {
      await openClientAs(ctx, 'tax');
    },
  },
  {
    patterns: ['A user opens the client list'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByRole('table').waitFor();
    },
  },
  {
    patterns: [
      "The change history shows the Supervising Principal approval with the approver's name, role and time",
    ],
    run: async (ctx) => {
      const item = card(ctx)
        .locator('.history li')
        .filter({ hasText: 'Approved' })
        .filter({ hasText: 'Supervising Principal' });
      ctx.assert((await item.count()) > 0, 'No Supervising Principal approval in history');
      const t = item.first();
      ctx.assert((await t.innerText()).includes(ACTORS.principal.name), 'Approver name missing');
      ctx.assert(
        (await t.locator('time').count()) > 0 &&
          (await t.locator('time').first().innerText()).trim() !== '',
        'Approval time missing',
      );
    },
  },
  {
    patterns: [
      "The change history shows the Tax Operations approval with the approver's name, role and time",
    ],
    run: async (ctx) => {
      const item = card(ctx)
        .locator('.history li')
        .filter({ hasText: 'Approved' })
        .filter({ hasText: ACTORS.tax.name })
        .filter({ hasText: 'Tax Operations' });
      ctx.assert(
        (await item.count()) > 0,
        'No Tax Operations approval with name and role in history',
      );
      const t = item.first();
      ctx.assert(
        (await t.locator('time').count()) > 0 &&
          (await t.locator('time').first().innerText()).trim() !== '',
        'Approval time missing',
      );
    },
  },
  {
    patterns: ['The client is shown as having a pending address change'],
    run: async (ctx) => {
      const row = ctx.page.getByRole('row').filter({ hasText: 'Jordan Lee' });
      const text = await row.innerText();
      ctx.assert(
        /await|pending|waiting/i.test(text) && !/None open/i.test(text),
        'Client row shows no pending change: ' + text,
      );
    },
  },
  {
    patterns: ['The Advisor cannot request another address change'],
    run: async (ctx) => {
      const submit = await ctx.page.getByRole('button', { name: /submit address change/i }).count();
      ctx.assert(submit === 0, 'Submit address change button is available');
      const form = await ctx.page.getByLabel('Street address').count();
      ctx.assert(form === 0, 'Address change form is available');
    },
  },
  {
    patterns: ['The change shows both Supervising Principal and Tax Operations approval stages'],
    run: async (ctx) => {
      const steps = card(ctx).getByRole('list', { name: 'Progress' });
      const t = await steps.innerText();
      ctx.assert(
        /Supervising Principal approval/i.test(t) && /Tax Operations approval/i.test(t),
        'Stages missing: ' + t,
      );
    },
  },
  {
    patterns: ['Supervising Principal approval is the current stage'],
    run: async (ctx) => {
      const cur = card(ctx)
        .getByRole('list', { name: 'Progress' })
        .locator('[aria-current="step"]');
      ctx.assert(
        (await cur.count()) === 1 && /Supervising Principal/i.test(await cur.innerText()),
        'Current stage is not Supervising Principal approval',
      );
    },
  },
  {
    patterns: ['Tax Operations approval is the current stage'],
    run: async (ctx) => {
      const cur = card(ctx)
        .getByRole('list', { name: 'Progress' })
        .locator('[aria-current="step"]');
      ctx.assert(
        (await cur.count()) === 1 && /Tax Operations/i.test(await cur.innerText()),
        'Current stage is not Tax Operations approval',
      );
    },
  },
  {
    patterns: ['Supervising Principal approval is complete'],
    run: async (ctx) => {
      const item = card(ctx)
        .getByRole('list', { name: 'Progress' })
        .locator('li')
        .filter({ hasText: 'Supervising Principal' });
      ctx.assert((await item.count()) > 0, 'Stage missing');
      ctx.assert(
        /is-done/.test((await item.first().getAttribute('class')) || ''),
        'Supervising Principal stage is not complete',
      );
    },
  },
  {
    patterns: ['The Supervising Principal can approve the change'],
    run: async (ctx) => {
      const b = card(ctx).getByRole('button', { name: /approve/i });
      ctx.assert(
        (await b.count()) > 0 && (await b.first().isEnabled()),
        'No enabled approve button',
      );
    },
  },
  {
    patterns: ['An Advisor is preparing an address change for a client'],
    run: async (ctx) => {
      await openClientAs(ctx, 'advisor');
    },
  },
  {
    patterns: ["The Advisor chooses a state different from the client's current state"],
    run: async (ctx) => {
      await ctx.page.getByLabel('State').selectOption('NY');
    },
  },
  {
    patterns: [
      'The Advisor is told that Supervising Principal approval is required followed by Tax Operations approval',
    ],
    run: async (ctx) => {
      const t = await ctx.page.locator('.route-hint').innerText();
      const a = t.indexOf('Supervising Principal');
      const b = t.indexOf('Tax Operations');
      ctx.assert(
        a >= 0 && b > a,
        'Hint does not describe Supervising Principal then Tax Operations: ' + t,
      );
    },
  },
  {
    patterns: ['A Supervising Principal approves the change on the client page'],
    run: async (ctx) => {
      await openClientAs(ctx, 'principal');
      await card(ctx)
        .getByRole('button', { name: /approve/i })
        .click();
      await ctx.page
        .locator('.notice, [role="status"], [role="alert"]')
        .first()
        .waitFor()
        .catch(() => {});
    },
  },
  {
    patterns: ['The Supervising Principal sees confirmation of the approval'],
    run: async (ctx) => {
      const n = ctx.page.getByText(/approved/i).filter({ hasNotText: /^$/ });
      ctx.assert((await n.count()) > 0, 'No approval confirmation shown');
      st(ctx).conf = await ctx.page
        .locator('main')
        .getByText(/^Approved\./)
        .allInnerTexts();
      ctx.assert(st(ctx).conf.length > 0, 'No confirmation message starting with "Approved"');
    },
  },
  {
    patterns: ['The confirmation indicates that Tax Operations approval is next'],
    run: async (ctx) => {
      const t = (st(ctx).conf || []).join(' ');
      ctx.assert(/Tax Operations/i.test(t), 'Confirmation does not mention Tax Operations: ' + t);
    },
  },
  {
    patterns: ['The confirmation does not state that the new address is effective'],
    run: async (ctx) => {
      const t = (st(ctx).conf || []).join(' ');
      ctx.assert(
        t && !/new address is effective|address is now effective|is now in effect/i.test(t),
        'Confirmation claims address is effective: ' + t,
      );
    },
  },
];
