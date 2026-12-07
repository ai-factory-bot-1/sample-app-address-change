/* eslint-disable -- generated code */
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Tara Nguyen', role: 'TAX_OPERATIONS' },
};
const LABELS = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  OPERATIONS: 'Operations',
  TAX_OPERATIONS: 'Tax Operations',
};
const CLIENT = 'C-1001';
const OUT = { line1: '10 Broadway', city: 'New York', state: 'NY', postalCode: '10004' };
const SAME = {
  line1: '99 Witherspoon Street',
  city: 'Princeton',
  state: 'NJ',
  postalCode: '08542',
};

// ctx may be fresh for every step, so scenario state lives at module level.
const S = {};
const st = () => S;

async function call(ctx, method, path, body) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + path, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { data: body }),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status(), body: json };
}

async function getView(ctx) {
  return (await call(ctx, 'GET', `/api/clients/${CLIENT}`)).body;
}

async function propose(ctx, address, actor = USERS.ADVISOR) {
  const r = await call(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
    actor,
    proposedAddress: address,
  });
  ctx.assert(r.status === 201, `Could not propose the address change (${r.status})`);
  for (const k of Object.keys(S)) delete S[k];
  const s = st(ctx);
  s.changeId = r.body.addressChanges[0].id;
  s.original = r.body.client.effectiveAddress;
  return r.body;
}

async function approve(ctx, actor) {
  const r = await call(ctx, 'POST', `/api/address-changes/${st(ctx).changeId}/approve`, { actor });
  st(ctx).last = r;
  return r;
}

async function setup(ctx, stage) {
  await propose(ctx, OUT);
  if (stage >= 1) {
    const r = await approve(ctx, USERS.SUPERVISING_PRINCIPAL);
    ctx.assert(r.status === 200, `Setup: principal approval failed (${r.status})`);
  }
  if (stage >= 2) {
    const r = await approve(ctx, USERS.TAX_OPERATIONS);
    ctx.assert(r.status === 200, `Setup: tax approval failed (${r.status})`);
  }
  await snapshot(ctx);
}

async function snapshot(ctx) {
  st(ctx).before = JSON.stringify(await getView(ctx));
}

async function change(ctx) {
  const v = await getView(ctx);
  const c = v.addressChanges.find((x) => x.id === st(ctx).changeId);
  return { view: v, change: c };
}

async function openAs(ctx, role, path) {
  const page = ctx.page;
  await page.goto(ctx.baseUrl + '/clients');
  await page.getByLabel('Acting as').selectOption({ label: LABELS[role] });
  if (path) {
    await page.goto(ctx.baseUrl + path);
  }
}

async function openCard(ctx, role) {
  await openAs(ctx, role, `/clients/${CLIENT}`);
  const card = ctx.page.locator(`article[aria-label="Address change ${st(ctx).changeId}"]`);
  await card.waitFor({ timeout: 4000 }).catch(async () => {
    throw new Error(
      `id=${st(ctx).changeId} url=${ctx.page.url()} body=${(await ctx.page.locator('body').innerText()).slice(0, 300)}`,
    );
  });
  return card;
}

function card(ctx) {
  return ctx.page.locator(`article[aria-label="Address change ${st(ctx).changeId}"]`);
}

function step(ctx, label) {
  return card(ctx)
    .getByRole('list', { name: 'Progress' })
    .getByRole('listitem')
    .filter({ hasText: label });
}

async function approveViaUi(ctx, role) {
  const c = await openCard(ctx, role);
  await c.getByRole('button', { name: 'Approve address change' }).click();
  await ctx.page.getByText(/^Approved\./).waitFor();
}

async function expectNotChanged(ctx) {
  const now = JSON.stringify(await getView(ctx));
  ctx.assert(now === st(ctx).before, 'Expected nothing to be saved, but the data changed');
}

async function historyText(ctx) {
  return await card(ctx).getByLabel('History').innerText();
}

const given = (ctx, stage) => setup(ctx, stage);

export default [
  {
    patterns: ['a client with an address in one state'],
    run: async (ctx) => {
      const v = await getView(ctx);
      st(ctx).original = v.client.effectiveAddress;
    },
  },
  {
    patterns: ['an Advisor submits a valid address in another state for that client'],
    run: async (ctx) => {
      await openAs(ctx, 'ADVISOR', `/clients/${CLIENT}`);
      const p = ctx.page;
      await p.getByLabel('Street address').fill(OUT.line1);
      await p.getByLabel('City').fill(OUT.city);
      const state = p.getByLabel('State', { exact: true });
      if ((await state.evaluate((e) => e.tagName)) === 'SELECT')
        await state.selectOption(OUT.state);
      else await state.fill(OUT.state);
      await p.getByLabel('ZIP code').fill(OUT.postalCode);
      await p.getByRole('button', { name: 'Submit address change' }).click();
      await p
        .getByRole('article', { name: /Address change AC-/ })
        .first()
        .waitFor();
      const v = await getView(ctx);
      st(ctx).changeId = v.addressChanges[0].id;
    },
  },
  {
    patterns: ['the change is waiting for approval'],
    run: async (ctx) => {
      const { change: c } = await change(ctx);
      ctx.assert(c && c.status !== 'EFFECTIVE', 'Expected the change to be waiting for approval');
      await ctx.page
        .getByText(/waiting for approval/i)
        .first()
        .waitFor();
    },
  },
  {
    patterns: ['two tax documents are flagged'],
    run: async (ctx) => {
      const items = card(ctx).locator('.doc-list li');
      ctx.assert(
        (await items.count()) === 2,
        'Expected two flagged tax documents on the change card',
      );
    },
  },
  {
    patterns: ["the client's current address stays in effect until both approvals have been given"],
    run: async (ctx) => {
      const { view } = await change(ctx);
      const s = st(ctx);
      ctx.assert(
        view.client.effectiveAddress.state === s.original.state &&
          view.client.effectiveAddress.line1 === s.original.line1,
        'The client address changed before approvals',
      );
      const shown = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(shown.includes(s.original.line1), 'Displayed address is not the original one');
    },
  },

  {
    patterns: ['an out-of-state change waiting for its first approval'],
    run: (ctx) => given(ctx, 0),
  },
  {
    patterns: ['a Supervising Principal user approves the change'],
    run: (ctx) => approveViaUi(ctx, 'SUPERVISING_PRINCIPAL'),
  },
  {
    patterns: ['the proposed address is not yet in effect'],
    run: async (ctx) => {
      const { view, change: c } = await change(ctx);
      ctx.assert(
        view.client.effectiveAddress.line1 !== c.proposedAddress.line1,
        'The proposed address is already in effect',
      );
      const shown = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(
        !shown.includes(c.proposedAddress.line1),
        'Page shows the proposed address as in effect',
      );
    },
  },
  {
    patterns: ['the page shows a notice that the change still waits for Tax Operations approval'],
    run: async (ctx) => {
      const n = ctx.page.locator('main').getByText(/Tax Operations/);
      const texts = await n.allInnerTexts();
      ctx.assert(
        texts.some((t) => /wait/i.test(t) && /Tax Operations/.test(t)),
        'No notice saying the change waits for Tax Operations approval',
      );
    },
  },
  {
    patterns: ["the change history contains the approval with the approver's name, role and time"],
    run: async (ctx) => {
      const h = card(ctx).getByLabel('History');
      const item = h.getByRole('listitem').filter({ hasText: 'Approved' }).first();
      const t = await item.innerText();
      ctx.assert(t.includes('Priya Shah'), 'Approval does not show approver name');
      ctx.assert(t.includes('Supervising Principal'), 'Approval does not show approver role');
      ctx.assert(
        (await item.locator('time').count()) > 0 &&
          (await item.locator('time').first().innerText()).trim() !== '',
        'Approval shows no time',
      );
    },
  },

  {
    patterns: [
      'an out-of-state change with a Supervising Principal approval already given and waiting for Tax Operations approval',
    ],
    run: (ctx) => given(ctx, 1),
  },
  {
    patterns: ['a Tax Operations user approves the change'],
    run: (ctx) => approveViaUi(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ["the client's address in effect is the proposed address"],
    run: async (ctx) => {
      const { view, change: c } = await change(ctx);
      ctx.assert(
        view.client.effectiveAddress.line1 === c.proposedAddress.line1,
        'Stored address is not the proposed one',
      );
      const shown = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(
        shown.includes(c.proposedAddress.line1),
        'Page does not show the proposed address as in effect',
      );
    },
  },
  {
    patterns: [
      "the change history contains both approvals, each with the approver's name, role and time",
    ],
    run: async (ctx) => {
      const items = card(ctx)
        .getByLabel('History')
        .getByRole('listitem')
        .filter({ hasText: 'Approved' });
      ctx.assert((await items.count()) === 2, 'Expected two approvals in the history');
      const texts = await items.allInnerTexts();
      const all = texts.join('\n');
      for (const w of ['Priya Shah', 'Supervising Principal', 'Tara Nguyen', 'Tax Operations'])
        ctx.assert(all.includes(w), `History is missing ${w}`);
      for (let i = 0; i < 2; i++)
        ctx.assert((await items.nth(i).locator('time').count()) > 0, 'An approval shows no time');
    },
  },

  {
    patterns: ['an out-of-state change that the Supervising Principal has not yet approved'],
    run: (ctx) => given(ctx, 0),
  },
  {
    patterns: ['a Tax Operations user tries to approve the change'],
    run: (ctx) => approve(ctx, USERS.TAX_OPERATIONS),
  },
  {
    patterns: [
      'the approval is refused with a forbidden error naming the Supervising Principal as the required role',
    ],
    run: async (ctx) => {
      const r = st(ctx).last;
      ctx.assert(r.status === 403, `Expected 403, got ${r.status}`);
      ctx.assert(r.body?.error?.code === 'FORBIDDEN', 'Expected a FORBIDDEN error');
      ctx.assert(
        /Supervising Principal/.test(r.body.error.message),
        'Error does not name Supervising Principal',
      );
    },
  },
  {
    patterns: ['nothing is saved and the change is still waiting for its first approval'],
    run: async (ctx) => {
      await expectNotChanged(ctx);
      const { change: c } = await change(ctx);
      ctx.assert(c.status === 'PENDING_PRINCIPAL_APPROVAL', `Status is ${c.status}`);
    },
  },

  {
    patterns: ['an out-of-state change with an approval already given by a person'],
    run: async (ctx) => {
      await propose(ctx, OUT);
      st(ctx).person = 'Pat Doe';
      const r = await approve(ctx, { name: 'Pat Doe', role: 'SUPERVISING_PRINCIPAL' });
      ctx.assert(r.status === 200, `Setup approval failed (${r.status})`);
      await snapshot(ctx);
    },
  },
  {
    patterns: ['the same person tries to give the next approval of that change'],
    run: (ctx) => approve(ctx, { name: st(ctx).person, role: 'TAX_OPERATIONS' }),
  },
  {
    patterns: ['the second approval is refused'],
    run: async (ctx) => {
      const r = st(ctx).last;
      ctx.assert(r.status >= 400 && r.status < 500, `Expected a refusal, got ${r.status}`);
    },
  },
  {
    patterns: ['nothing is saved and the proposed address is not in effect'],
    run: async (ctx) => {
      await expectNotChanged(ctx);
      const { view, change: c } = await change(ctx);
      ctx.assert(
        view.client.effectiveAddress.line1 !== c.proposedAddress.line1,
        'Proposed address is in effect',
      );
    },
  },

  {
    patterns: ['an Advisor user tries to approve the change'],
    run: (ctx) => approve(ctx, USERS.ADVISOR),
  },
  { patterns: ['nothing is saved'], run: (ctx) => expectNotChanged(ctx) },
  {
    patterns: ['a Supervising Principal user tries to approve the change again'],
    run: (ctx) => approve(ctx, USERS.SUPERVISING_PRINCIPAL),
  },
  {
    patterns: [
      'the approval is refused with a forbidden error naming Tax Operations as the required role',
    ],
    run: async (ctx) => {
      const r = st(ctx).last;
      ctx.assert(r.status === 403, `Expected 403, got ${r.status}`);
      ctx.assert(r.body?.error?.code === 'FORBIDDEN', 'Expected a FORBIDDEN error');
      ctx.assert(/Tax Operations/.test(r.body.error.message), 'Error does not name Tax Operations');
    },
  },

  {
    patterns: ['a user who is not a Supervising Principal views the change card'],
    run: (ctx) => openCard(ctx, 'ADVISOR'),
  },
  {
    patterns: [
      'the card shows a locked note naming the Supervising Principal as the role whose approval is needed next',
    ],
    run: async (ctx) => {
      const t = await card(ctx).locator('.approval').innerText();
      ctx.assert(
        /Supervising Principal/.test(t),
        'Locked note does not name Supervising Principal',
      );
      ctx.assert(
        (await card(ctx).getByRole('button', { name: 'Approve address change' }).count()) === 0,
        'Approve button is shown',
      );
    },
  },
  {
    patterns: ['a user who is not a Tax Operations user views the change card'],
    run: (ctx) => openCard(ctx, 'ADVISOR'),
  },
  {
    patterns: [
      'the card shows a locked note naming Tax Operations as the role whose approval is needed next',
    ],
    run: async (ctx) => {
      const t = await card(ctx).locator('.approval').innerText();
      ctx.assert(/Tax Operations/.test(t), 'Locked note does not name Tax Operations');
      ctx.assert(
        (await card(ctx).getByRole('button', { name: 'Approve address change' }).count()) === 0,
        'Approve button is shown',
      );
    },
  },

  { patterns: ['the change card is shown'], run: (ctx) => openCard(ctx, 'ADVISOR') },
  {
    patterns: [
      'the card shows a Supervising Principal approval step followed by a Tax Operations approval step',
    ],
    run: async (ctx) => {
      const t = await card(ctx)
        .getByRole('list', { name: 'Progress' })
        .getByRole('listitem')
        .allInnerTexts();
      const a = t.findIndex((x) => x.includes('Supervising Principal'));
      const b = t.findIndex((x) => x.includes('Tax Operations'));
      ctx.assert(
        a >= 0 && b > a,
        'Expected Supervising Principal step followed by Tax Operations step',
      );
    },
  },
  {
    patterns: ['the Supervising Principal step is current and the Tax Operations step is upcoming'],
    run: async (ctx) => {
      await ctx.assert(
        (await step(ctx, 'Supervising Principal').getAttribute('class')).includes('is-current'),
        'Supervising Principal step is not current',
      );
      await ctx.assert(
        (await step(ctx, 'Tax Operations').getAttribute('class')).includes('is-upcoming'),
        'Tax Operations step is not upcoming',
      );
    },
  },
  {
    patterns: ["the Supervising Principal approval step is done and shows the approver's name"],
    run: async (ctx) => {
      const s = step(ctx, 'Supervising Principal');
      ctx.assert(
        (await s.getAttribute('class')).includes('is-done'),
        'Supervising Principal step is not done',
      );
      ctx.assert((await s.innerText()).includes('Priya Shah'), 'Step does not show approver name');
    },
  },
  {
    patterns: ['the Tax Operations approval step is current'],
    run: async (ctx) => {
      ctx.assert(
        (await step(ctx, 'Tax Operations').getAttribute('class')).includes('is-current'),
        'Tax Operations step is not current',
      );
    },
  },
  {
    patterns: [
      'an out-of-state change approved by both a Supervising Principal and Tax Operations',
    ],
    run: (ctx) => given(ctx, 2),
  },
  {
    patterns: ['both approval steps are done'],
    run: async (ctx) => {
      for (const l of ['Supervising Principal', 'Tax Operations'])
        ctx.assert(
          (await step(ctx, l).getAttribute('class')).includes('is-done'),
          `${l} step is not done`,
        );
    },
  },
  {
    patterns: ["each approval step shows its approver's name"],
    run: async (ctx) => {
      ctx.assert(
        (await step(ctx, 'Supervising Principal').innerText()).includes('Priya Shah'),
        'No Supervising Principal approver name',
      );
      ctx.assert(
        (await step(ctx, 'Tax Operations').innerText()).includes('Tara Nguyen'),
        'No Tax Operations approver name',
      );
    },
  },
  {
    patterns: ['a same-state change that is in effect'],
    run: async (ctx) => {
      await propose(ctx, SAME);
    },
  },
  {
    patterns: ['the card shows no approval step'],
    run: async (ctx) => {
      const t = await card(ctx).getByRole('list', { name: 'Progress' }).innerText();
      ctx.assert(!/Supervising Principal|Tax Operations/.test(t), 'Card shows an approval step');
    },
  },

  {
    patterns: ['the app is open on any page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
    },
  },
  {
    patterns: ['a user looks at the top bar'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: [
      'the acting-as picker offers Advisor, Supervising Principal, Operations and Tax Operations',
    ],
    run: async (ctx) => {
      const opts = (await ctx.page.getByLabel('Acting as').locator('option').allInnerTexts()).map(
        (x) => x.trim(),
      );
      for (const l of Object.values(LABELS)) ctx.assert(opts.includes(l), `Picker lacks ${l}`);
    },
  },
  {
    patterns: ['the acting role is Tax Operations'],
    run: async (ctx) => {
      await openAs(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the top bar is shown'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: [
      'the top bar shows the fixed demo user for Tax Operations, in the same way as for the other roles',
    ],
    run: async (ctx) => {
      const bar = ctx.page.locator('header.topbar');
      ctx.assert(
        (await ctx.page.getByLabel('Acting as').inputValue()) === 'TAX_OPERATIONS',
        'Picker is not on Tax Operations',
      );
      const chip = await bar.locator('.user-chip').innerText();
      ctx.assert(
        chip.includes('Tara Nguyen'),
        'Top bar does not show the Tax Operations demo user',
      );
      // same presentation as another role
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Supervising Principal' });
      ctx.assert(
        (await bar.locator('.user-chip').count()) === 1 &&
          (await bar.locator('.user-chip').innerText()).includes('Priya Shah'),
        'Other role not shown the same way',
      );
    },
  },
  {
    patterns: ['a Tax Operations user sends the approval request'],
    run: (ctx) => approve(ctx, USERS.TAX_OPERATIONS),
  },
  {
    patterns: ['the actor role is accepted and the approval is given'],
    run: async (ctx) => {
      const r = st(ctx).last;
      ctx.assert(r.status === 200, `Expected 200, got ${r.status}`);
      const { change: c } = await change(ctx);
      ctx.assert(c.status === 'EFFECTIVE', `Status is ${c.status}`);
    },
  },
  {
    patterns: ['a write request with an actor role that is not one of the four roles'],
    run: async (ctx) => {
      await snapshot(ctx);
    },
  },
  {
    patterns: ['the request is sent'],
    run: async (ctx) => {
      st(ctx).last = await call(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
        actor: { name: 'Alex Morgan', role: 'AUDITOR' },
        proposedAddress: OUT,
      });
    },
  },
  {
    patterns: ['the request is rejected as invalid'],
    run: async (ctx) => {
      const r = st(ctx).last;
      ctx.assert(r.status === 400, `Expected 400, got ${r.status}`);
    },
  },

  {
    patterns: ['a Supervising Principal user opens the client list'],
    run: (ctx) => openAs(ctx, 'SUPERVISING_PRINCIPAL', '/clients'),
  },
  {
    patterns: ['a Tax Operations user opens the client list'],
    run: (ctx) => openAs(ctx, 'TAX_OPERATIONS', '/clients'),
  },
  {
    patterns: ['an Advisor user opens the client list'],
    run: (ctx) => openAs(ctx, 'ADVISOR', '/clients'),
  },
  {
    patterns: ["the summary strip shows the 'Waiting for you' note to that user"],
    run: async (ctx) => {
      await ctx.page
        .locator('dl.summary')
        .getByText('Waiting for you')
        .waitFor({ timeout: 5000 })
        .catch(() => {});
      ctx.assert(
        (await ctx.page.locator('dl.summary').getByText('Waiting for you').count()) > 0,
        "Summary strip lacks the 'Waiting for you' note",
      );
    },
  },
  {
    patterns: ["the summary strip shows the note for other roles, not the 'Waiting for you' note"],
    run: async (ctx) => {
      const s = ctx.page.locator('dl.summary');
      await s
        .getByText('With the approvers')
        .waitFor({ timeout: 5000 })
        .catch(() => {});
      ctx.assert(
        (await s.getByText('Waiting for you').count()) === 0,
        "Summary shows 'Waiting for you'",
      );
      ctx.assert(
        (await s.getByText('With the approvers').count()) > 0,
        'Summary lacks the note for other roles',
      );
    },
  },
];
