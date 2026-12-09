/* eslint-disable -- generated code */
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const LABELS = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  OPERATIONS: 'Operations',
  TAX_OPERATIONS: 'Tax Operations',
};
const CLIENT = 'C-1001';
const NEW_ADDRESS = { line1: '10 Broadway', city: 'New York', state: 'NY', postalCode: '10004' };
const NEW_ADDRESS_TEXT = '10 Broadway, New York, NY 10004';

async function call(ctx, method, path, actorRole, body) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + path, {
    method,
    headers: { 'content-type': 'application/json' },
    data: JSON.stringify({ actor: USERS[actorRole], ...(body || {}) }),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status(), body: json };
}
async function getView(ctx) {
  const res = await ctx.page.request.get(ctx.baseUrl + '/api/clients/' + ctx.clientId);
  return await res.json();
}
async function getChange(ctx) {
  const view = await getView(ctx);
  return view.addressChanges.find((c) => c.id === ctx.changeId);
}
// stage: 'principal' | 'taxops' | 'cancelled'
async function setup(ctx, stage) {
  ctx.clientId = CLIENT;
  const r = await call(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, 'ADVISOR', {
    proposedAddress: NEW_ADDRESS,
  });
  ctx.assert(r.status === 201, 'could not create the address change: ' + JSON.stringify(r.body));
  ctx.changeId = r.body.addressChanges[0].id;
  if (stage !== 'principal') {
    const a = await call(
      ctx,
      'POST',
      `/api/address-changes/${ctx.changeId}/approve`,
      'SUPERVISING_PRINCIPAL',
    );
    ctx.assert(a.status === 200, 'principal approval failed: ' + JSON.stringify(a.body));
  }
  if (stage === 'cancelled') {
    const f = await call(
      ctx,
      'POST',
      `/api/address-changes/${ctx.changeId}/refuse`,
      'TAX_OPERATIONS',
    );
    ctx.assert(f.status === 200, 'refusal failed: ' + JSON.stringify(f.body));
  }
  ctx.before = await getView(ctx);
}
async function openClient(ctx, role) {
  const page = ctx.page;
  await page.goto(ctx.baseUrl + '/clients/' + ctx.clientId);
  await page.getByLabel('Acting as').selectOption(role);
  ctx.role = role;
  await page.getByRole('heading', { level: 1 }).waitFor();
}
async function ensureOpen(ctx) {
  if (!ctx.role) await openClient(ctx, 'ADVISOR');
}
function card(ctx) {
  return ctx.page.getByRole('article', { name: `Address change ${ctx.changeId}` });
}
async function tryApi(ctx, kind, role) {
  ctx.resp = await call(ctx, 'POST', `/api/address-changes/${ctx.changeId}/${kind}`, role);
}
async function given(ctx, stage, role) {
  await setup(ctx, stage);
  if (role) await openClient(ctx, role);
}
async function assertUnchanged(ctx) {
  const now = await getView(ctx);
  ctx.assert(
    JSON.stringify(now) === JSON.stringify(ctx.before),
    'the client or change data was modified',
  );
}
async function assertRefused(ctx, re, what) {
  ctx.assert(
    ctx.resp && ctx.resp.status >= 400 && ctx.resp.status < 500,
    `${what} was not refused (status ${ctx.resp && ctx.resp.status})`,
  );
  const msg = ctx.resp.body && ctx.resp.body.error && ctx.resp.body.error.message;
  ctx.assert(msg && re.test(msg), `refusal message should match ${re}, got: ${msg}`);
}
async function assertHistoryAppended(ctx, actions) {
  const change = await getChange(ctx);
  const old = ctx.before.addressChanges.find((c) => c.id === ctx.changeId).history;
  ctx.assert(change.history.length >= old.length + actions.length, 'history did not grow');
  const added = change.history.slice(old.length);
  for (const a of actions) {
    const e = added.find((h) => h.action === a);
    ctx.assert(e, `history lacks a "${a}" entry`);
    ctx.assert(e.actor && e.at && !Number.isNaN(Date.parse(e.at)), `"${a}" entry lacks who/when`);
  }
  ctx.assert(
    JSON.stringify(change.history.slice(0, old.length)) === JSON.stringify(old),
    'earlier history entries changed',
  );
  return added;
}
async function confirmDialog(ctx, name) {
  const dlg = ctx.page.getByRole('alertdialog', { name });
  await dlg.waitFor();
  return dlg;
}

export default [
  // ---- Givens
  {
    patterns: ['a client has a move to another state waiting for principal approval'],
    run: async (ctx) => {
      await given(ctx, 'principal');
    },
  },
  {
    patterns: ['a move to another state is waiting for Tax Operations approval'],
    run: async (ctx) => {
      await given(ctx, 'taxops');
    },
  },
  {
    patterns: ["a client's move to another state is waiting for Tax Operations approval"],
    run: async (ctx) => {
      await given(ctx, 'taxops');
    },
  },
  {
    patterns: [
      'a move to another state is waiting for principal approval and the user is acting as an Advisor',
    ],
    run: async (ctx) => {
      await given(ctx, 'principal', 'ADVISOR');
    },
  },
  {
    patterns: [
      'a move to another state is waiting for principal approval and the user is acting as Operations',
    ],
    run: async (ctx) => {
      await given(ctx, 'principal', 'OPERATIONS');
    },
  },
  {
    patterns: [
      'a move to another state is waiting for Tax Operations approval and the user is acting as Tax Operations',
    ],
    run: async (ctx) => {
      await given(ctx, 'taxops', 'TAX_OPERATIONS');
    },
  },
  {
    patterns: [
      'a move to another state is waiting for Tax Operations approval and the user is acting as an Advisor',
    ],
    run: async (ctx) => {
      await given(ctx, 'taxops', 'ADVISOR');
    },
  },
  {
    patterns: [
      'a move to another state is waiting for Tax Operations approval and the user is acting as a Supervising Principal',
    ],
    run: async (ctx) => {
      await given(ctx, 'taxops', 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: [
      'a change is not waiting for Tax Operations approval and the user is acting as Tax Operations',
    ],
    run: async (ctx) => {
      await given(ctx, 'principal', 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ["a client's waiting change has been cancelled and the user is acting as an Advisor"],
    run: async (ctx) => {
      await given(ctx, 'cancelled', 'ADVISOR');
    },
  },
  {
    patterns: ['a client has a change waiting for approval and the user is acting as an Advisor'],
    run: async (ctx) => {
      await given(ctx, 'principal', 'ADVISOR');
    },
  },
  {
    patterns: ['the app is open on any page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
    },
  },

  // ---- Whens
  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      await openClient(ctx, 'SUPERVISING_PRINCIPAL');
      await card(ctx).getByRole('button', { name: 'Approve address change' }).click();
      await ctx.page
        .getByRole('status')
        .filter({ hasText: /approved/i })
        .first()
        .waitFor();
    },
  },
  {
    patterns: ['the change card is shown'],
    run: async (ctx) => {
      await ensureOpen(ctx);
      await card(ctx).waitFor();
    },
  },
  {
    patterns: ['the Advisor tries to approve the change'],
    run: async (ctx) => {
      await tryApi(ctx, 'approve', 'ADVISOR');
    },
  },
  {
    patterns: ['the Supervising Principal tries to approve the change'],
    run: async (ctx) => {
      await tryApi(ctx, 'approve', 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['the Tax Operations user tries to approve the change'],
    run: async (ctx) => {
      await tryApi(ctx, 'approve', 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the Tax Operations user tries to refuse the change'],
    run: async (ctx) => {
      await tryApi(ctx, 'refuse', 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the Acting as picker in the top bar is shown'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['Tax Operations is chosen'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Tax Operations' });
    },
  },
  {
    patterns: ['the Tax Operations user chooses to approve the change'],
    run: async (ctx) => {
      await card(ctx).getByRole('button', { name: 'Approve address change' }).click();
    },
  },
  {
    patterns: ['the Tax Operations user confirms the approval'],
    run: async (ctx) => {
      await card(ctx).getByRole('button', { name: 'Approve address change' }).click();
      const dlg = await confirmDialog(ctx, /confirm approval/i);
      await dlg.getByRole('button', { name: 'Confirm approval' }).click();
      await ctx.page.locator('.notice-success, .notice-info').first().waitFor();
    },
  },
  {
    patterns: ['a Tax Operations user approves the change'],
    run: async (ctx) => {
      await openClient(ctx, 'TAX_OPERATIONS');
      await card(ctx).getByRole('button', { name: 'Approve address change' }).click();
      const dlg = await confirmDialog(ctx, /confirm approval/i);
      await dlg.getByRole('button', { name: 'Confirm approval' }).click();
      await ctx.page.locator('.notice-success').first().waitFor();
    },
  },
  {
    patterns: ['the Tax Operations user chooses to refuse the change'],
    run: async (ctx) => {
      await card(ctx).getByRole('button', { name: 'Refuse address change' }).click();
    },
  },
  {
    patterns: ['the Tax Operations user confirms the refusal'],
    run: async (ctx) => {
      await card(ctx).getByRole('button', { name: 'Refuse address change' }).click();
      const dlg = await confirmDialog(ctx, /confirm refusal/i);
      await dlg.getByRole('button', { name: 'Confirm refusal' }).click();
      await ctx.page.locator('.notice-success, .notice-info').first().waitFor();
    },
  },
  {
    patterns: ['a Tax Operations user refuses the change'],
    run: async (ctx) => {
      await openClient(ctx, 'TAX_OPERATIONS');
      await card(ctx).getByRole('button', { name: 'Refuse address change' }).click();
      const dlg = await confirmDialog(ctx, /confirm refusal/i);
      await dlg.getByRole('button', { name: 'Confirm refusal' }).click();
      await ctx.page.locator('.notice-success, .notice-info').first().waitFor();
    },
  },
  {
    patterns: ['the client list is shown'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByRole('heading', { name: 'Clients', level: 1 }).waitFor();
      await ctx.page.getByRole('table').waitFor();
    },
  },
  {
    patterns: ['the Advisor submits a new address change for that client'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients/' + ctx.clientId);
      await ctx.page.getByLabel('Street address').fill('77 Elm Street');
      await ctx.page.getByLabel('City').fill('Trenton');
      await ctx.page.getByLabel('State').selectOption('NJ');
      await ctx.page.getByLabel('ZIP code').fill('08608');
      const before = (await getView(ctx)).addressChanges.length;
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
      await ctx.page.waitForFunction(() => true);
      ctx.submitBefore = before;
    },
  },
  {
    patterns: ['the Advisor submits another address change for that client'],
    run: async (ctx) => {
      ctx.resp = await call(
        ctx,
        'POST',
        `/api/clients/${ctx.clientId}/address-changes`,
        'ADVISOR',
        {
          proposedAddress: {
            line1: '5 Oak Lane',
            city: 'Austin',
            state: 'TX',
            postalCode: '73301',
          },
        },
      );
    },
  },

  // ---- Thens
  {
    patterns: ["the client's current address stays in effect"],
    run: async (ctx) => {
      const view = await getView(ctx);
      ctx.assert(
        view.client.effectiveAddress.state === 'NJ',
        'effective address changed: ' + JSON.stringify(view.client.effectiveAddress),
      );
      await ensureOpen(ctx);
      await ctx.page.reload();
      const text = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(
        !text.includes(NEW_ADDRESS_TEXT),
        'the new address is shown as effective: ' + text,
      );
    },
  },
  {
    patterns: ['the change waits for Tax Operations approval'],
    run: async (ctx) => {
      const c = await getChange(ctx);
      ctx.assert(c.status === 'PENDING_TAX_OPS_APPROVAL', 'status is ' + c.status);
      await ctx.page.reload();
      await card(ctx)
        .getByText(/Tax Operations/)
        .first()
        .waitFor();
    },
  },
  {
    patterns: ['the approval is added to the change history with who approved and when'],
    run: async (ctx) => {
      const added = await assertHistoryAppended(ctx, ['Approved']);
      ctx.assert(
        added.some((h) => h.action === 'Approved' && h.role === 'SUPERVISING_PRINCIPAL'),
        'no approval by the Supervising Principal',
      );
      await ctx.page.reload();
      const hist = card(ctx).getByRole('region', { name: /history/i });
      const txt = await hist.innerText();
      ctx.assert(/Priya Shah/.test(txt), 'history on the card lacks the approver: ' + txt);
    },
  },
  {
    patterns: [
      'the progress reads Requested, Principal approval, Tax Operations approval and In effect',
    ],
    run: async (ctx) => {
      const labels = await card(ctx).locator('.step-label').allInnerTexts();
      ctx.assert(
        JSON.stringify(labels.map((s) => s.trim())) ===
          JSON.stringify([
            'Requested',
            'Principal approval',
            'Tax Operations approval',
            'In effect',
          ]),
        'steps are: ' + labels.join(', '),
      );
    },
  },
  {
    patterns: ['the Tax Operations approval step is the current step'],
    run: async (ctx) => {
      const cur = card(ctx).locator('li[aria-current="step"]');
      ctx.assert((await cur.count()) === 1, 'expected exactly one current step');
      ctx.assert(
        /Tax Operations approval/.test(await cur.innerText()),
        'current step is: ' + (await cur.innerText()),
      );
    },
  },
  {
    patterns: ["the Principal approval step shows the principal's name and time"],
    run: async (ctx) => {
      const step = card(ctx).locator('li.step').filter({ hasText: 'Principal approval' });
      const txt = await step.innerText();
      ctx.assert(txt.includes('Priya Shah'), 'principal name missing: ' + txt);
      ctx.assert(
        /\d{1,2}:\d{2}|\d{4}/.test(txt.replace('Principal approval', '')),
        'time missing: ' + txt,
      );
    },
  },
  {
    patterns: ['a note says the current address stays in effect until Tax Operations approves'],
    run: async (ctx) => {
      const txt = await card(ctx).innerText();
      ctx.assert(
        /current address stays in effect until Tax Operations approves/i.test(txt),
        'note missing',
      );
    },
  },
  {
    patterns: ['the approval is refused with a message naming the Supervising Principal role'],
    run: async (ctx) => {
      await assertRefused(ctx, /Supervising Principal/, 'approval');
    },
  },
  {
    patterns: ['the approval is refused with a message naming the Tax Operations role'],
    run: async (ctx) => {
      await assertRefused(ctx, /Tax Operations/, 'approval');
    },
  },
  {
    patterns: ['the approval is refused with a clear message'],
    run: async (ctx) => {
      await assertRefused(ctx, /\S{3,}/, 'approval');
    },
  },
  {
    patterns: ['the refusal is refused with a clear message'],
    run: async (ctx) => {
      await assertRefused(ctx, /\S{3,}/, 'refusal');
    },
  },
  {
    patterns: ['nothing is changed'],
    run: async (ctx) => {
      await assertUnchanged(ctx);
    },
  },
  {
    patterns: ['no approve button is shown'],
    run: async (ctx) => {
      ctx.assert(
        (await card(ctx)
          .getByRole('button', { name: /approve/i })
          .count()) === 0,
        'an approve button is shown',
      );
    },
  },
  {
    patterns: ['a locked note for principal approval is shown'],
    run: async (ctx) => {
      const note = card(ctx).locator('.locked');
      ctx.assert((await note.count()) > 0, 'no locked note');
      ctx.assert(
        /Supervising Principal/.test(await note.first().innerText()),
        'locked note does not mention the principal: ' + (await note.first().innerText()),
      );
    },
  },
  {
    patterns: ['Tax Operations is shown as a fourth role'],
    run: async (ctx) => {
      const opts = await ctx.page.getByLabel('Acting as').locator('option').allInnerTexts();
      ctx.assert(
        opts.length === 4 && opts[3].trim() === 'Tax Operations',
        'options: ' + opts.join(', '),
      );
    },
  },
  {
    patterns: [
      'the top bar shows the fixed demo user for Tax Operations with their name and initials',
    ],
    run: async (ctx) => {
      const chip = ctx.page.locator('.topbar .user-chip');
      await chip.getByText('Taylor Brooks').waitFor();
      const txt = await chip.textContent();
      ctx.assert(/\bTB\b|TB/.test(txt), 'initials TB missing: ' + txt);
    },
  },
  {
    patterns: ['an approve action is offered'],
    run: async (ctx) => {
      await card(ctx)
        .getByRole('button', { name: 'Approve address change' })
        .waitFor({ timeout: 3000 });
    },
  },
  {
    patterns: ['a note says the change waits for Tax Operations and to switch role in the top bar'],
    run: async (ctx) => {
      const txt = await card(ctx).locator('.locked').first().innerText();
      ctx.assert(
        /Tax Operations/.test(txt) && /switch role in the top bar/i.test(txt),
        'note: ' + txt,
      );
    },
  },
  {
    patterns: ['a confirmation is asked first'],
    run: async (ctx) => {
      const dlg = ctx.page.getByRole('alertdialog');
      await dlg.waitFor({ timeout: 3000 });
      const c = await getChange(ctx);
      ctx.assert(
        c.status === 'PENDING_TAX_OPS_APPROVAL',
        'the change was already decided: ' + c.status,
      );
    },
  },
  {
    patterns: [
      'the confirmation states that the approval cannot be undone and what will happen once it is approved',
    ],
    run: async (ctx) => {
      const txt = await ctx.page.getByRole('alertdialog').innerText();
      ctx.assert(/cannot be undone/i.test(txt), 'no "cannot be undone": ' + txt);
      ctx.assert(/effective/i.test(txt) && /address/i.test(txt), 'no consequence stated: ' + txt);
    },
  },
  {
    patterns: ['the confirmation states that the refusal cannot be undone and what will happen'],
    run: async (ctx) => {
      const txt = await ctx.page.getByRole('alertdialog').innerText();
      ctx.assert(
        /refusal/i.test(txt) && /cannot be undone/i.test(txt),
        'no "refusal cannot be undone": ' + txt,
      );
      ctx.assert(
        /cancel/i.test(txt) && /stays in effect/i.test(txt),
        'no consequence stated: ' + txt,
      );
    },
  },
  {
    patterns: ["the new address becomes the client's effective mailing address"],
    run: async (ctx) => {
      const text = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(text.includes(NEW_ADDRESS_TEXT), 'effective address shows: ' + text);
      const view = await getView(ctx);
      ctx.assert(view.client.effectiveAddress.state === 'NY', 'stored address not updated');
    },
  },
  {
    patterns: ['the change is effective'],
    run: async (ctx) => {
      const c = await getChange(ctx);
      ctx.assert(c.status === 'EFFECTIVE', 'status is ' + c.status);
      await card(ctx).getByText('Effective', { exact: true }).waitFor();
    },
  },
  {
    patterns: ['a confirming toast and notice are shown'],
    run: async (ctx) => {
      await ctx.page.locator('.toast').first().waitFor({ timeout: 3000 });
      await ctx.page.locator('.notice').first().waitFor({ timeout: 3000 });
    },
  },
  {
    patterns: [
      'every step on the change card is shown as done with the Supervising Principal and the Tax Operations approver both named',
    ],
    run: async (ctx) => {
      const steps = card(ctx).locator('li.step');
      const n = await steps.count();
      ctx.assert(n === 4, 'expected 4 steps, got ' + n);
      for (let i = 0; i < n; i++) {
        const cls = await steps.nth(i).getAttribute('class');
        ctx.assert(/is-done/.test(cls), `step ${i + 1} is not done (${cls})`);
      }
      const txt = await card(ctx).locator('ol.steps').innerText();
      ctx.assert(txt.includes('Priya Shah'), 'principal not named: ' + txt);
      ctx.assert(txt.includes('Taylor Brooks'), 'Tax Operations approver not named: ' + txt);
    },
  },
  {
    patterns: [
      'the approval and the effective step are added to the change history with who acted and when',
    ],
    run: async (ctx) => {
      await assertHistoryAppended(ctx, ['Approved', 'Address effective']);
    },
  },
  {
    patterns: ['earlier history entries are unchanged'],
    run: async (ctx) => {
      await assertHistoryAppended(ctx, []);
    },
  },
  {
    patterns: ['the change is cancelled'],
    run: async (ctx) => {
      const c = await getChange(ctx);
      ctx.assert(c.status === 'CANCELLED', 'status is ' + c.status);
      await card(ctx).getByText('Cancelled').first().waitFor();
    },
  },
  {
    patterns: ["the client's current address stays in effect and is not replaced"],
    run: async (ctx) => {
      const text = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(!text.includes(NEW_ADDRESS_TEXT) && /NJ/.test(text), 'effective address: ' + text);
      const view = await getView(ctx);
      ctx.assert(view.client.effectiveAddress.state === 'NJ', 'stored address was replaced');
    },
  },
  {
    patterns: ['the card shows the change as cancelled with who refused it and when'],
    run: async (ctx) => {
      const txt = await card(ctx).innerText();
      ctx.assert(/cancelled/i.test(txt), 'card does not say cancelled');
      ctx.assert(txt.includes('Taylor Brooks'), 'refuser not named');
      const step = await card(ctx)
        .locator('li.step')
        .filter({ hasText: 'Tax Operations approval' })
        .innerText();
      ctx.assert(
        /refused/i.test(step) &&
          /\d{1,2}:\d{2}|\d{4}/.test(step.replace('Tax Operations approval', '')),
        'refusal who/when missing from steps: ' + step,
      );
    },
  },
  {
    patterns: ['the change can no longer be approved or refused'],
    run: async (ctx) => {
      ctx.assert(
        (await card(ctx)
          .getByRole('button', { name: /approve|refuse/i })
          .count()) === 0,
        'approve/refuse buttons still shown',
      );
      for (const kind of ['approve', 'refuse']) {
        const r = await call(
          ctx,
          'POST',
          `/api/address-changes/${ctx.changeId}/${kind}`,
          'TAX_OPERATIONS',
        );
        ctx.assert(r.status >= 400, `${kind} still accepted`);
      }
    },
  },
  {
    patterns: ['no refusal action is shown'],
    run: async (ctx) => {
      ctx.assert(
        (await card(ctx)
          .getByRole('button', { name: /refuse/i })
          .count()) === 0,
        'a refuse button is shown',
      );
    },
  },
  {
    patterns: [
      'the refusal and the cancellation are added to the change history with who acted and when',
    ],
    run: async (ctx) => {
      await assertHistoryAppended(ctx, ['Refused', 'Change cancelled']);
    },
  },
  {
    patterns: ['the client is not marked as having a change waiting for approval'],
    run: async (ctx) => {
      const row = ctx.page.getByRole('row').filter({ hasText: ctx.clientId });
      const txt = await row.innerText();
      ctx.assert(
        !/awaiting|approval needed|waiting/i.test(txt),
        'row is marked as waiting: ' + txt,
      );
      ctx.assert(/None open/i.test(txt), 'row does not show no open change: ' + txt);
    },
  },
  {
    patterns: ['the new address change is accepted'],
    run: async (ctx) => {
      await ctx.page.locator('.notice-success, .notice-info').first().waitFor({ timeout: 5000 });
      const view = await getView(ctx);
      ctx.assert(
        view.addressChanges.length === ctx.submitBefore + 1,
        'no new address change was recorded',
      );
    },
  },
  {
    patterns: ['the submission is refused'],
    run: async (ctx) => {
      ctx.assert(
        ctx.resp.status >= 400 && ctx.resp.status < 500,
        'submission status ' + ctx.resp.status,
      );
    },
  },
  {
    patterns: [
      'the client is marked as having a change waiting for approval worded so that a Tax Operations approval is still needed',
    ],
    run: async (ctx) => {
      const row = ctx.page.getByRole('row').filter({ hasText: ctx.clientId });
      const txt = await row.innerText();
      ctx.assert(/Tax Operations/.test(txt), 'row not marked for Tax Operations: ' + txt);
      ctx.assert(
        /needs?|approval/i.test(await ctx.page.locator('.page-hd').innerText()) &&
          /Tax Operations|approval/.test(await ctx.page.locator('.page-hd').innerText()),
        'subtitle does not show a change waiting',
      );
    },
  },
  {
    patterns: ["the approval figure's note says a Tax Operations approval is still needed"],
    run: async (ctx) => {
      const stat = ctx.page
        .locator('.summary .stat')
        .filter({ hasText: 'Address changes to approve' });
      const txt = await stat.locator('.stat-note').innerText();
      ctx.assert(/Tax Operations/.test(txt) && /still needed/i.test(txt), 'note: ' + txt);
    },
  },
  {
    patterns: ["the row's address change status says a Tax Operations approval is still needed"],
    run: async (ctx) => {
      const badge = await ctx.page
        .getByRole('row')
        .filter({ hasText: ctx.clientId })
        .locator('.badge')
        .innerText();
      ctx.assert(
        /Tax Operations/.test(badge) && /needed|still|approval/i.test(badge),
        'status: ' + badge,
      );
    },
  },
];
