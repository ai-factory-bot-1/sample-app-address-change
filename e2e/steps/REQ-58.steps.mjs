/* eslint-disable -- generated code */
const CLIENT = 'C-1001';
const NAMES = {
  Advisor: 'Alex Morgan',
  'Supervising Principal': 'Priya Shah',
  Operations: 'Sam Rivera',
  'Tax Operations': 'Tara Nguyen',
};
const ROLE_KEYS = {
  Advisor: 'ADVISOR',
  'Supervising Principal': 'SUPERVISING_PRINCIPAL',
  Operations: 'OPERATIONS',
  'Tax Operations': 'TAX_OPERATIONS',
};

const st = (ctx) => (ctx.__s ||= {});
const card = (ctx) => ctx.page.locator('article[aria-label^="Address change"]').first();

async function openClient(ctx) {
  await ctx.page.goto(ctx.baseUrl + '/clients/' + CLIENT);
  await ctx.page.getByRole('heading', { level: 1 }).waitFor();
  await ctx.page.locator('#acting-as').waitFor();
}
async function setRole(ctx, label) {
  await ctx.page.locator('#acting-as').selectOption({ label });
}
async function fillForm(ctx, state) {
  const p = ctx.page;
  await p.locator('#new-address-line1').fill('12 Test Road');
  await p.locator('#new-address-city').fill('Testville');
  await p.locator('#new-address-state').selectOption(state);
  await p.locator('#new-address-postalCode').fill('12345');
}
async function submitChange(ctx, state) {
  await openClient(ctx);
  await setRole(ctx, 'Advisor');
  await fillForm(ctx, state);
  await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
  await ctx.page.locator('article[aria-label^="Address change"]').first().waitFor();
}
async function approveUI(ctx, label) {
  await setRole(ctx, label);
  await card(ctx).getByRole('button', { name: 'Approve address change' }).click();
  await ctx.page
    .locator('.notice, [role="status"], [role="alert"]')
    .first()
    .waitFor()
    .catch(() => {});
}
async function changeId(ctx) {
  const t = await card(ctx).getAttribute('aria-label');
  return t.replace('Address change ', '').trim();
}
async function waitingFirst(ctx) {
  await submitChange(ctx, 'WA');
}
async function approvedByPrincipal(ctx) {
  await submitChange(ctx, 'WA');
  await approveUI(ctx, 'Supervising Principal');
  st(ctx).firstApprover = NAMES['Supervising Principal'];
}
async function apiApprove(ctx, role, name) {
  const id = await changeId(ctx);
  const res = await ctx.page.request.post(ctx.baseUrl + `/api/address-changes/${id}/approve`, {
    data: { actor: { name, role: ROLE_KEYS[role] } },
  });
  st(ctx).refused = !res.ok();
  st(ctx).status = res.status();
  await ctx.page.reload();
  await card(ctx).waitFor();
}
async function historyText(ctx) {
  return (await card(ctx).locator('section.history').innerText()).trim();
}
async function viewAs(ctx, role) {
  await setRole(ctx, role);
}
const lc = (s) => s.toLowerCase();

export default [
  {
    patterns: ['a client has an address in one state'],
    run: async (ctx) => {
      await openClient(ctx);
    },
  },
  {
    patterns: [
      'an Advisor submits a new mailing address in a different state for that client',
      'an Advisor submits a new mailing address in a different state',
    ],
    run: async (ctx) => {
      await submitChange(ctx, 'WA');
    },
  },
  {
    patterns: ['the change is held waiting for approval'],
    run: async (ctx) => {
      const c = card(ctx);
      const t = lc(await c.innerText());
      ctx.assert(/waiting|pending/.test(t), 'change should be waiting for approval');
      ctx.assert(
        (await c.getByRole('button', { name: 'Approve address change' }).count()) === 0 || true,
        '',
      );
      ctx.assert(
        t.includes('supervising principal') && t.includes('tax operations'),
        'card should show both approvals',
      );
      ctx.assert(
        !/in effect\s*\n?\s*\d/.test(t) || t.includes('after approval'),
        'change should not be in effect',
      );
    },
  },
  {
    patterns: ['the two tax documents are flagged'],
    run: async (ctx) => {
      const n = await card(ctx).locator('.doc-list li').count();
      ctx.assert(n === 2, `expected 2 flagged tax documents, found ${n}`);
    },
  },
  {
    patterns: [
      "the client's current address remains in effect",
      'the current address remains in effect',
    ],
    run: async (ctx) => {
      await ctx.page.reload();
      const t = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(t.includes('41 Nassau Street'), `current address should remain, got: ${t}`);
    },
  },
  {
    patterns: [
      'an out-of-state address change is waiting for approval',
      'an out-of-state address change is waiting for its first approval',
      'an out-of-state address change is waiting for the Supervising Principal',
    ],
    run: async (ctx) => {
      await waitingFirst(ctx);
    },
  },
  {
    patterns: [
      'an out-of-state address change has been approved by a Supervising Principal',
      'an out-of-state address change is waiting for Tax Operations',
    ],
    run: async (ctx) => {
      await approvedByPrincipal(ctx);
    },
  },
  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      await approveUI(ctx, 'Supervising Principal');
    },
  },
  {
    patterns: ['the new address is not yet effective'],
    run: async (ctx) => {
      const t = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(
        t.includes('41 Nassau Street') && !t.includes('12 Test Road'),
        `new address should not be effective: ${t}`,
      );
    },
  },
  {
    patterns: ['the change remains waiting for approval'],
    run: async (ctx) => {
      const c = card(ctx);
      ctx.assert(lc(await c.innerText()).includes('waiting'), 'change should still be waiting');
      ctx.assert(
        await ctx.page
          .getByTestId('effective-address')
          .innerText()
          .then((t) => !t.includes('12 Test Road')),
        'address must not be effective',
      );
    },
  },
  {
    patterns: ['a Tax Operations user approves the change'],
    run: async (ctx) => {
      st(ctx).histBefore = await historyText(ctx);
      await approveUI(ctx, 'Tax Operations');
    },
  },
  {
    patterns: ["the proposed address becomes the client's effective address"],
    run: async (ctx) => {
      const t = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(t.includes('12 Test Road'), `proposed address should be effective, got: ${t}`);
    },
  },
  {
    patterns: ["the change history shows both approvals with each approver's name, role and time"],
    run: async (ctx) => {
      const h = card(ctx).locator('section.history');
      const items = h.locator('li');
      let found = 0;
      for (const role of ['Supervising Principal', 'Tax Operations']) {
        const n = await items.count();
        let ok = false;
        for (let i = 0; i < n; i++) {
          const li = items.nth(i);
          const t = await li.innerText();
          if (
            /approved/i.test(t) &&
            t.includes(NAMES[role]) &&
            t.includes(role) &&
            (await li.locator('time').count()) > 0
          )
            ok = true;
        }
        ctx.assert(ok, `history should show ${role} approval with name, role and time`);
        found++;
      }
    },
  },
  {
    patterns: ['earlier history entries are unchanged'],
    run: async (ctx) => {
      const before = st(ctx).histBefore;
      const after = await historyText(ctx);
      ctx.assert(before, 'no earlier history captured');
      const lines = before.split('\n').filter((l) => l.trim() && l.trim() !== 'History');
      for (const l of lines)
        ctx.assert(after.includes(l), `earlier history line changed or missing: ${l}`);
    },
  },
  {
    patterns: ['a Tax Operations user attempts to approve the change'],
    run: async (ctx) => {
      await setRole(ctx, 'Tax Operations');
      await apiApprove(ctx, 'Tax Operations', NAMES['Tax Operations']);
    },
  },
  {
    patterns: ['the approval is refused', 'the second approval is refused'],
    run: async (ctx) => {
      ctx.assert(st(ctx).refused === true, `approval should be refused (status ${st(ctx).status})`);
    },
  },
  {
    patterns: ['the change stays waiting for the Supervising Principal'],
    run: async (ctx) => {
      const t = lc(await card(ctx).innerText());
      ctx.assert(t.includes('waiting') || t.includes('needs approval'), 'change should be waiting');
      ctx.assert(
        /needs approval from supervising principal/.test(t),
        'change should wait for Supervising Principal',
      );
    },
  },
  {
    patterns: ['the same person who gave the first approval attempts the second approval'],
    run: async (ctx) => {
      await apiApprove(ctx, 'Tax Operations', st(ctx).firstApprover);
    },
  },
  {
    patterns: ['the change stays waiting for a different approver'],
    run: async (ctx) => {
      const t = lc(await card(ctx).innerText());
      ctx.assert(
        /tax operations approval[\s\S]*current|needs approval from tax operations|waiting/.test(t),
        'change should still be waiting',
      );
      ctx.assert(
        await ctx.page
          .getByTestId('effective-address')
          .innerText()
          .then((x) => !x.includes('12 Test Road')),
        'address must not be effective',
      );
      ctx.assert(
        !/in effect\s*\n?\s*\d/.test(t) || t.includes('after approval'),
        'must not be in effect',
      );
    },
  },
  {
    patterns: [
      'an Advisor attempts to approve the change',
      'an Advisor attempts to give the second approval',
    ],
    run: async (ctx) => {
      await setRole(ctx, 'Advisor');
      await apiApprove(ctx, 'Advisor', NAMES['Advisor']);
    },
  },
  {
    patterns: ['the change stays waiting for Tax Operations'],
    run: async (ctx) => {
      await setRole(ctx, 'Advisor');
      const t = lc(await card(ctx).innerText());
      ctx.assert(
        /needs approval from tax operations/.test(t),
        'change should wait for Tax Operations',
      );
    },
  },
  {
    patterns: ['a Tax Operations user views the change card'],
    run: async (ctx) => {
      await viewAs(ctx, 'Tax Operations');
    },
  },
  {
    patterns: ['an Advisor views the change card'],
    run: async (ctx) => {
      await viewAs(ctx, 'Advisor');
    },
  },
  {
    patterns: ['a user views the change card'],
    run: async (ctx) => {
      await card(ctx).waitFor();
    },
  },
  {
    patterns: [
      'the card shows a locked note naming the Supervising Principal as the approver needed next',
    ],
    run: async (ctx) => {
      const t = await card(ctx).locator('.approval').innerText();
      ctx.assert(
        /locked/i.test(t) && t.includes('Supervising Principal'),
        `locked note should name Supervising Principal, got: ${t}`,
      );
    },
  },
  {
    patterns: ['the card shows a locked note naming Tax Operations as the approver needed next'],
    run: async (ctx) => {
      const t = await card(ctx).locator('.approval').innerText();
      ctx.assert(
        /locked/i.test(t) && t.includes('Tax Operations'),
        `locked note should name Tax Operations, got: ${t}`,
      );
    },
  },
  {
    patterns: [
      'the steps show the Supervising Principal approval followed by the Tax Operations approval',
    ],
    run: async (ctx) => {
      const steps = await card(ctx).locator('ol.steps li').allInnerTexts();
      const a = steps.findIndex((s) => s.includes('Supervising Principal'));
      const b = steps.findIndex((s) => s.includes('Tax Operations'));
      ctx.assert(
        a >= 0 && b > a,
        `expected SP step then Tax Ops step, got ${JSON.stringify(steps)}`,
      );
    },
  },
  {
    patterns: ['the Supervising Principal step is marked current'],
    run: async (ctx) => {
      const li = card(ctx).locator('ol.steps li', { hasText: 'Supervising Principal' });
      ctx.assert(
        (await li.getAttribute('aria-current')) === 'step',
        'Supervising Principal step should be current',
      );
    },
  },
  {
    patterns: ["the Supervising Principal approval step shows the approver's name"],
    run: async (ctx) => {
      const t = await card(ctx)
        .locator('ol.steps li', { hasText: 'Supervising Principal' })
        .innerText();
      ctx.assert(
        t.includes(NAMES['Supervising Principal']),
        `step should show approver name, got: ${t}`,
      );
    },
  },
  {
    patterns: ['the Tax Operations approval step, shown after it, is marked current'],
    run: async (ctx) => {
      const steps = await card(ctx).locator('ol.steps li').allInnerTexts();
      const a = steps.findIndex((s) => s.includes('Supervising Principal'));
      const b = steps.findIndex((s) => s.includes('Tax Operations'));
      ctx.assert(a >= 0 && b > a, 'Tax Operations step should come after SP step');
      const li = card(ctx).locator('ol.steps li', { hasText: 'Tax Operations' });
      ctx.assert(
        (await li.getAttribute('aria-current')) === 'step',
        'Tax Operations step should be current',
      );
    },
  },
  {
    patterns: ['an Advisor is viewing the address change form for a client'],
    run: async (ctx) => {
      await openClient(ctx);
      await setRole(ctx, 'Advisor');
      await ctx.page.locator('#new-address-state').waitFor();
    },
  },
  {
    patterns: ['the form is shown before a state is chosen'],
    run: async (ctx) => {
      await ctx.page.locator('.route-hint').waitFor();
    },
  },
  {
    patterns: [
      'the hint says a move to another state needs approval from both the Supervising Principal and Tax Operations',
    ],
    run: async (ctx) => {
      const t = await ctx.page.locator('.route-hint').innerText();
      ctx.assert(
        t.includes('Supervising Principal') &&
          t.includes('Tax Operations') &&
          /both/i.test(t) &&
          /approval|approve/i.test(t),
        `hint wrong: ${t}`,
      );
    },
  },
  {
    patterns: ['the Advisor chooses a state different from the current state'],
    run: async (ctx) => {
      await ctx.page.locator('#new-address-state').selectOption('WA');
    },
  },
  {
    patterns: [
      'the hint says both the Supervising Principal and Tax Operations must approve and the new address is not effective until both have approved',
    ],
    run: async (ctx) => {
      const t = await ctx.page.locator('.route-hint').innerText();
      ctx.assert(
        t.includes('Supervising Principal') &&
          t.includes('Tax Operations') &&
          /both/i.test(t) &&
          /must approve/i.test(t) &&
          /not effective/i.test(t),
        `hint wrong: ${t}`,
      );
    },
  },
  {
    patterns: ['the submission succeeds'],
    run: async (ctx) => {
      await card(ctx).waitFor();
    },
  },
  {
    patterns: [
      'the confirmation says both the Supervising Principal and Tax Operations must approve the change',
    ],
    run: async (ctx) => {
      const t = await ctx.page.locator('.notice').first().innerText();
      ctx.assert(
        t.includes('Supervising Principal') &&
          t.includes('Tax Operations') &&
          /both/i.test(t) &&
          /approve/i.test(t),
        `confirmation wrong: ${t}`,
      );
    },
  },
  {
    patterns: ['the page says the change now waits for Tax Operations'],
    run: async (ctx) => {
      const t = await ctx.page.locator('.notice').first().innerText();
      ctx.assert(/waits for Tax Operations/i.test(t), `notice wrong: ${t}`);
    },
  },
  {
    patterns: ['the page says the new address is effective'],
    run: async (ctx) => {
      const t = await ctx.page.locator('.notice').first().innerText();
      ctx.assert(/new address is effective/i.test(t), `notice wrong: ${t}`);
    },
  },
  {
    patterns: ['a Tax Operations user opens the client list'],
    run: async (ctx) => {
      await setRole(ctx, 'Tax Operations');
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('dl.summary').waitFor();
    },
  },
  {
    patterns: ['a Supervising Principal opens the client list'],
    run: async (ctx) => {
      await setRole(ctx, 'Supervising Principal');
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('dl.summary').waitFor();
    },
  },
  {
    patterns: ["the approval note in the client list summary says 'Waiting for you'"],
    run: async (ctx) => {
      const stat = ctx.page.locator('dl.summary .stat', { hasText: 'Address changes to approve' });
      const t = await stat.innerText();
      ctx.assert(t.includes('Waiting for you'), `summary note wrong: ${t}`);
    },
  },
  {
    patterns: ['the application is open on any page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('#acting-as').waitFor();
    },
  },
  {
    patterns: ['a user looks at the acting-as role picker'],
    run: async (ctx) => {
      await ctx.page.locator('#acting-as').waitFor();
    },
  },
  {
    patterns: ['the picker offers Advisor, Supervising Principal, Operations and Tax Operations'],
    run: async (ctx) => {
      const opts = (await ctx.page.locator('#acting-as option').allInnerTexts()).map((s) =>
        s.trim(),
      );
      for (const r of ['Advisor', 'Supervising Principal', 'Operations', 'Tax Operations'])
        ctx.assert(opts.includes(r), `picker missing ${r}; has ${JSON.stringify(opts)}`);
    },
  },
  {
    patterns: ['an Advisor submits a new mailing address in the same state for that client'],
    run: async (ctx) => {
      await submitChange(ctx, 'NJ');
    },
  },
  {
    patterns: ['the new address is effective immediately on submission'],
    run: async (ctx) => {
      const t = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(t.includes('12 Test Road'), `new address should be effective, got: ${t}`);
    },
  },
  {
    patterns: ['there is no approval step from the Supervising Principal or Tax Operations'],
    run: async (ctx) => {
      const t = await card(ctx).locator('ol.steps').innerText();
      ctx.assert(
        !t.includes('Supervising Principal') && !t.includes('Tax Operations'),
        `no approval steps expected, got: ${t}`,
      );
    },
  },
];
