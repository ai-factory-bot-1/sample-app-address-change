/* eslint-disable -- generated code */
const CLIENT = 'C-1001';
const NAMES = {
  ADVISOR: 'Alex Morgan',
  SUPERVISING_PRINCIPAL: 'Priya Shah',
  TAX_OPERATIONS: 'Jordan Blake',
  OPERATIONS: 'Sam Rivera',
};
const LABELS = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  TAX_OPERATIONS: 'Tax Operations',
  OPERATIONS: 'Operations',
};
const actor = (role) => ({ name: NAMES[role] ?? 'Someone', role });
const NEW_ADDRESS = { line1: '10 Broadway', city: 'New York', state: 'NY', postalCode: '10004' };

async function call(ctx, method, path, body) {
  const url = ctx.baseUrl + path;
  const res =
    method === 'GET'
      ? await ctx.page.request.get(url)
      : await ctx.page.request.post(url, { data: body });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status(), body: json };
}
const getView = async (ctx) => (await call(ctx, 'GET', `/api/clients/${CLIENT}`)).body;
const latest = (view) => view.addressChanges[0];

async function propose(ctx) {
  const r = await call(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
    actor: actor('ADVISOR'),
    proposedAddress: NEW_ADDRESS,
  });
  ctx.assert(r.status === 201, 'could not propose the change: ' + JSON.stringify(r.body));
  ctx.clientId = CLIENT;
  ctx.changeId = latest(r.body).id;
  ctx.originalAddress = r.body.client.effectiveAddress;
  return r;
}
const approve = (ctx, role) =>
  call(ctx, 'POST', `/api/address-changes/${ctx.changeId}/approve`, { actor: actor(role) });
const refuse = (ctx, role, reason) =>
  call(ctx, 'POST', `/api/address-changes/${ctx.changeId}/refuse`, {
    actor: actor(role),
    ...(reason === undefined ? {} : { reason }),
  });

async function principalStage(ctx) {
  await propose(ctx);
}
async function taxStage(ctx) {
  await propose(ctx);
  const r = await approve(ctx, 'SUPERVISING_PRINCIPAL');
  ctx.assert(r.status === 200, 'principal approval failed: ' + JSON.stringify(r.body));
}
async function refused(ctx, reason = 'Documents are incomplete') {
  await taxStage(ctx);
  ctx.reason = reason;
  const r = await refuse(ctx, 'TAX_OPERATIONS', reason);
  ctx.assert(r.status === 200, 'refusal failed: ' + JSON.stringify(r.body));
}

async function setRole(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
}
async function openAs(ctx, role, path) {
  await setRole(ctx, role);
  await ctx.page.goto(ctx.baseUrl + path);
  await ctx.page.getByRole('heading', { level: 1 }).first().waitFor();
}
async function openCard(ctx, role) {
  await openAs(ctx, role, `/clients/${CLIENT}`);
  await card(ctx).waitFor();
}
const card = (ctx) => ctx.page.getByRole('article', { name: `Address change ${ctx.changeId}` });
const approveBtn = (ctx) => card(ctx).getByRole('button', { name: 'Approve address change' });
const locked = (ctx) => card(ctx).locator('.locked');

async function text(loc) {
  return (await loc.innerText()).replace(/\s+/g, ' ');
}
function statNote(ctx) {
  return ctx.page
    .locator('.stat')
    .filter({ hasText: 'Address changes to approve' })
    .locator('.stat-note');
}
function row(ctx) {
  return ctx.page.locator('tbody tr').filter({ hasText: 'Jordan Lee' });
}

export default [
  // T01
  {
    patterns: ['the app is open on any page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('#acting-as').waitFor();
    },
  },
  {
    patterns: ['a user looks at the Acting as picker in the top bar'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['Tax Operations is offered next to Advisor, Supervising Principal and Operations'],
    run: async (ctx) => {
      const opts = (await ctx.page.locator('#acting-as option').allInnerTexts()).map((s) =>
        s.trim(),
      );
      for (const l of Object.values(LABELS)) {
        ctx.assert(opts.includes(l), `picker lacks "${l}"; has ${opts.join(', ')}`);
      }
    },
  },
  // T02
  {
    patterns: ['Tax Operations is the acting role'],
    run: async (ctx) => {
      await setRole(ctx, 'TAX_OPERATIONS');
      await ctx.page.goto(ctx.baseUrl + '/clients');
    },
  },
  {
    patterns: ['the top bar is shown'],
    run: async (ctx) => {
      await ctx.page.locator('.topbar').waitFor();
    },
  },
  {
    patterns: ['the acting user is shown as Jordan Blake with the initials JB'],
    run: async (ctx) => {
      const chip = ctx.page.locator('.topbar .user-chip');
      const t = await text(chip);
      ctx.assert(t.includes('Jordan Blake'), 'top bar user is: ' + t);
      ctx.assert(/\bJB\b/.test(t), 'initials JB not shown: ' + t);
    },
  },
  // T03 / T04 / T06 shared "request is handled"
  {
    patterns: ['a write request has an actor with the Tax Operations role'],
    run: async (ctx) => {
      ctx.act = () =>
        call(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
          actor: actor('TAX_OPERATIONS'),
          proposedAddress: NEW_ADDRESS,
        });
    },
  },
  {
    patterns: ['the request is handled', 'the server handles the request'],
    run: async (ctx) => {
      ctx.result = await ctx.act();
    },
  },
  {
    patterns: ['the actor role is accepted and the request is not rejected as an invalid role'],
    run: async (ctx) => {
      const { status, body } = ctx.result;
      const fields = JSON.stringify(body?.error?.fields ?? {});
      ctx.assert(
        !(status === 400 && /role/i.test(fields + (body?.error?.message ?? ''))),
        'role rejected as invalid: ' + JSON.stringify(body),
      );
      ctx.assert(status !== 400 && status < 500, 'unexpected status ' + status);
    },
  },
  {
    patterns: ['a write request has an actor whose role is not one of the four roles'],
    run: async (ctx) => {
      ctx.before = await getView(ctx);
      ctx.act = () =>
        call(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
          actor: { name: 'Eve Auditor', role: 'AUDITOR' },
          proposedAddress: NEW_ADDRESS,
        });
    },
  },
  {
    patterns: ['the request is rejected with a validation error and nothing is saved'],
    run: async (ctx) => {
      ctx.assert(ctx.result.status === 400, 'status was ' + ctx.result.status);
      ctx.assert(ctx.result.body?.error?.code === 'VALIDATION', 'not a validation error');
      const after = await getView(ctx);
      ctx.assert(
        JSON.stringify(after) === JSON.stringify(ctx.before),
        'data changed after rejected request',
      );
    },
  },
  // T05
  {
    patterns: ['a user acting as Tax Operations tries an action that role may not take'],
    run: async (ctx) => {
      ctx.act = () =>
        call(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
          actor: actor('TAX_OPERATIONS'),
          proposedAddress: NEW_ADDRESS,
        });
    },
  },
  {
    patterns: ['the request is refused with a forbidden error naming the role the action needs'],
    run: async (ctx) => {
      ctx.assert(ctx.result.status === 403, 'status was ' + ctx.result.status);
      ctx.assert(ctx.result.body?.error?.code === 'FORBIDDEN', 'not FORBIDDEN');
      ctx.assert(
        /Advisor/.test(ctx.result.body.error.message),
        'message does not name Advisor: ' + ctx.result.body.error.message,
      );
    },
  },
  // T06
  {
    patterns: ['an Advisor proposes an address change'],
    run: async (ctx) => {
      ctx.act = () =>
        call(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
          actor: actor('ADVISOR'),
          proposedAddress: NEW_ADDRESS,
        });
    },
  },
  {
    patterns: ['the Advisor can still take that action'],
    run: async (ctx) => {
      ctx.assert(ctx.result.status === 201, 'status was ' + ctx.result.status);
    },
  },
  {
    patterns: ['an Operations user approves a submitted application'],
    run: async (ctx) => {
      ctx.act = () =>
        call(ctx, 'POST', '/api/applications/APP-1/approve', { actor: actor('OPERATIONS') });
    },
  },
  {
    patterns: ['the Operations user can still take that action'],
    run: async (ctx) => {
      ctx.assert(ctx.result.status === 200, 'status was ' + ctx.result.status);
    },
  },
  // Stage setups
  {
    patterns: [
      'a move to another state is waiting for Supervising Principal approval',
      "a client's move to another state is waiting for Supervising Principal approval",
      'a move to another state is waiting for approval at a stage',
    ],
    run: async (ctx) => {
      await principalStage(ctx);
      ctx.before = await getView(ctx);
    },
  },
  {
    patterns: [
      'a move to another state has been approved by the Supervising Principal and is waiting for Tax Operations',
      'a move to another state is waiting for Tax Operations approval',
      "a client's move to another state is waiting for Tax Operations",
      'a move to another state has been approved by the Supervising Principal',
      'a Supervising Principal has approved a move to another state',
    ],
    run: async (ctx) => {
      await taxStage(ctx);
      ctx.before = await getView(ctx);
    },
  },
  // T07
  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      ctx.result = await approve(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['the API returns 200 with the change still waiting'],
    run: async (ctx) => {
      ctx.assert(ctx.result.status === 200, 'status was ' + ctx.result.status);
      const c = latest(ctx.result.body);
      ctx.assert(/^PENDING/.test(c.status), 'change is no longer waiting: ' + c.status);
    },
  },
  {
    patterns: ["the change does not take effect and the client's mailing address stays as it was"],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(latest(v).status !== 'EFFECTIVE', 'change took effect');
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(ctx.originalAddress),
        'mailing address changed',
      );
    },
  },
  // T08 / T09
  {
    patterns: ['a Supervising Principal views the change card'],
    run: async (ctx) => {
      await openCard(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['a Tax Operations user views the change card'],
    run: async (ctx) => {
      await openCard(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: [
      'only the Supervising Principal sees the approve prompt and button',
      'only the Tax Operations user sees the approve prompt and button',
    ],
    run: async (ctx) => {
      ctx.assert(await approveBtn(ctx).isVisible(), 'approve button not shown to the approver');
      const t = await text(card(ctx));
      ctx.assert(/Approve this change\?/i.test(t), 'approve prompt not shown');
      ctx.assert((await locked(ctx).count()) === 0, 'approver sees a locked note');
      // Other roles must not see it
      for (const role of ['ADVISOR', 'OPERATIONS']) {
        await openCard(ctx, role);
        ctx.assert((await approveBtn(ctx).count()) === 0, `${role} sees the approve button`);
        ctx.assert(
          !/Approve this change\?/i.test(await text(card(ctx))),
          `${role} sees the approve prompt`,
        );
      }
    },
  },
  {
    patterns: ['a user in another role views the same change card'],
    run: async (ctx) => {
      await openCard(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ['the card is shown'],
    run: async (ctx) => {
      await card(ctx).waitFor();
    },
  },
  {
    patterns: [
      'that user sees a locked note naming the Supervising Principal as the role whose approval is needed',
    ],
    run: async (ctx) => {
      const t = await text(locked(ctx));
      ctx.assert(/Supervising Principal/.test(t), 'locked note is: ' + t);
    },
  },
  {
    patterns: [
      'that user sees a locked note naming Tax Operations as the role whose approval is needed',
    ],
    run: async (ctx) => {
      const t = await text(locked(ctx));
      ctx.assert(/Tax Operations/.test(t), 'locked note is: ' + t);
    },
  },
  // T10
  {
    patterns: ['a user in a different role posts an approval of the change'],
    run: async (ctx) => {
      ctx.result = await approve(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ['the post is refused with a forbidden error naming the role needed for that stage'],
    run: async (ctx) => {
      ctx.assert(ctx.result.status === 403, 'status was ' + ctx.result.status);
      ctx.assert(
        /Supervising Principal/.test(ctx.result.body?.error?.message ?? ''),
        'message: ' + ctx.result.body?.error?.message,
      );
    },
  },
  // T11
  {
    patterns: ['a Tax Operations user approves the change'],
    run: async (ctx) => {
      await openCard(ctx, 'TAX_OPERATIONS');
      const [resp] = await Promise.all([
        ctx.page.waitForResponse(
          (r) => /\/approve$/.test(r.url()) && r.request().method() === 'POST',
        ),
        approveBtn(ctx).click(),
      ]);
      ctx.result = { status: resp.status(), body: await resp.json().catch(() => null) };
    },
  },
  {
    patterns: ['the API returns 200 and the change shows as effective'],
    run: async (ctx) => {
      ctx.assert(ctx.result.status === 200, 'status was ' + ctx.result.status);
      ctx.assert(latest(ctx.result.body).status === 'EFFECTIVE', 'change is not effective');
    },
  },
  {
    patterns: ["the client's mailing address becomes the proposed address"],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(NEW_ADDRESS),
        'address is ' + JSON.stringify(v.client.effectiveAddress),
      );
    },
  },
  {
    patterns: ['the user sees a toast and a notice saying the new address is effective'],
    run: async (ctx) => {
      const toast = ctx.page.locator('.toasts .toast');
      await toast.first().waitFor({ timeout: 3000 });
      ctx.assert((await toast.count()) > 0, 'no toast');
      const body = await text(ctx.page.locator('main'));
      ctx.assert(/effective/i.test(body), 'no notice about the address being effective');
    },
  },
  // T12
  {
    patterns: ['a Tax Operations user approves the change and its history is read'],
    run: async (ctx) => {
      ctx.result = await approve(ctx, 'TAX_OPERATIONS');
      ctx.assert(ctx.result.status === 200, 'approval failed: ' + JSON.stringify(ctx.result.body));
      ctx.history = latest(await getView(ctx)).history;
      ctx.beforeHistory = latest(ctx.before).history;
    },
  },
  {
    patterns: [
      "an entry with the approver's name, role and time appears after the Supervising Principal's entry",
    ],
    run: async (ctx) => {
      const h = ctx.history;
      const p = h.findIndex((e) => e.role === 'SUPERVISING_PRINCIPAL' && e.action === 'Approved');
      const t = h.findIndex((e) => e.role === 'TAX_OPERATIONS');
      ctx.assert(p >= 0, 'no principal entry');
      ctx.assert(t > p, 'no Tax Operations entry after the principal entry');
      ctx.assert(h[t].actor === 'Jordan Blake' && h[t].at, 'entry lacks name or time');
    },
  },
  {
    patterns: ['earlier history entries are never altered'],
    run: async (ctx) => {
      const prefix = ctx.history.slice(0, ctx.beforeHistory.length);
      ctx.assert(
        JSON.stringify(prefix) === JSON.stringify(ctx.beforeHistory),
        'earlier history entries changed',
      );
    },
  },
  // T13 / T14
  {
    patterns: ['a Tax Operations user tries to approve the change'],
    run: async (ctx) => {
      ctx.result = await approve(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['an address change is already effective or refused'],
    run: async (ctx) => {
      await taxStage(ctx);
      const r = await approve(ctx, 'TAX_OPERATIONS');
      ctx.assert(r.status === 200, 'could not make the change effective');
      ctx.before = await getView(ctx);
    },
  },
  {
    patterns: ['a user tries to approve the change'],
    run: async (ctx) => {
      ctx.result = await approve(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the approval is refused with a conflict error and nothing changes'],
    run: async (ctx) => {
      ctx.assert(ctx.result.status === 409, 'status was ' + ctx.result.status);
      ctx.assert(ctx.result.body?.error?.code === 'CONFLICT', 'not CONFLICT');
      ctx.assert(JSON.stringify(await getView(ctx)) === JSON.stringify(ctx.before), 'data changed');
    },
  },
  // T15
  {
    patterns: ['a Tax Operations user tries to refuse the change without a reason'],
    run: async (ctx) => {
      ctx.result = await refuse(ctx, 'TAX_OPERATIONS', '');
    },
  },
  {
    patterns: ['the system returns a validation error on the reason field and nothing changes'],
    run: async (ctx) => {
      ctx.assert(ctx.result.status === 400, 'status was ' + ctx.result.status);
      ctx.assert(ctx.result.body?.error?.fields?.reason, 'no error on the reason field');
      ctx.assert(JSON.stringify(await getView(ctx)) === JSON.stringify(ctx.before), 'data changed');
    },
  },
  // T16 / T17
  {
    patterns: ['a Tax Operations user refuses the change with a reason'],
    run: async (ctx) => {
      ctx.reason = 'Tax documents are missing';
      ctx.result = await refuse(ctx, 'TAX_OPERATIONS', ctx.reason);
      ctx.assert(ctx.result.status === 200, 'refusal failed: ' + JSON.stringify(ctx.result.body));
    },
  },
  {
    patterns: [
      'the change ends without the address changing and the client keeps the current mailing address',
    ],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(latest(v).status === 'REFUSED', 'status is ' + latest(v).status);
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(ctx.originalAddress),
        'mailing address changed',
      );
    },
  },
  {
    patterns: ['a Tax Operations user refuses the change with a reason and its history is read'],
    run: async (ctx) => {
      ctx.reason = 'Tax documents are missing';
      ctx.result = await refuse(ctx, 'TAX_OPERATIONS', ctx.reason);
      ctx.assert(ctx.result.status === 200, 'refusal failed: ' + JSON.stringify(ctx.result.body));
      ctx.history = latest(await getView(ctx)).history;
      ctx.beforeHistory = latest(ctx.before).history;
    },
  },
  {
    patterns: ["an entry with the reason and the refuser's name, role and time is added"],
    run: async (ctx) => {
      const e = ctx.history.at(-1);
      ctx.assert(e.role === 'TAX_OPERATIONS' && e.actor === 'Jordan Blake', 'wrong refuser entry');
      ctx.assert(JSON.stringify(e).includes(ctx.reason), 'reason not in entry');
      ctx.assert(e.at, 'no time');
    },
  },
  {
    patterns: ["the history keeps the request and the Supervising Principal's approval unchanged"],
    run: async (ctx) => {
      const prefix = ctx.history.slice(0, ctx.beforeHistory.length);
      ctx.assert(
        JSON.stringify(prefix) === JSON.stringify(ctx.beforeHistory),
        'earlier entries changed',
      );
      ctx.assert(
        prefix.some((e) => e.role === 'SUPERVISING_PRINCIPAL' && e.action === 'Approved'),
        'principal approval missing',
      );
    },
  },
  // T18
  {
    patterns: ['a user acting as Advisor or Supervising Principal tries to refuse the change'],
    run: async (ctx) => {
      ctx.results = [
        await refuse(ctx, 'ADVISOR', 'Not allowed'),
        await refuse(ctx, 'SUPERVISING_PRINCIPAL', 'Not allowed'),
      ];
    },
  },
  {
    patterns: [
      'the refusal is refused with a forbidden error naming the Tax Operations role and nothing changes',
    ],
    run: async (ctx) => {
      for (const r of ctx.results) {
        ctx.assert(r.status === 403, 'status was ' + r.status);
        ctx.assert(/Tax Operations/.test(r.body?.error?.message ?? ''), 'role not named');
      }
      ctx.assert(JSON.stringify(await getView(ctx)) === JSON.stringify(ctx.before), 'data changed');
    },
  },
  // T19 / T20
  {
    patterns: ['the change card is shown'],
    run: async (ctx) => {
      await openCard(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ["the Supervising Principal's approval is shown as done"],
    run: async (ctx) => {
      const step = card(ctx).locator('.step').filter({ hasText: 'Principal approval' });
      ctx.assert((await step.getAttribute('class')).includes('is-done'), 'principal step not done');
    },
  },
  {
    patterns: [
      'Tax Operations is named as the next approver with a note that the change waits for them',
    ],
    run: async (ctx) => {
      const step = card(ctx).locator('.step').filter({ hasText: 'Tax Operations' });
      const t = await text(step);
      ctx.assert(/Tax Operations/.test(t) && /wait/i.test(t), 'step text: ' + t);
    },
  },
  {
    patterns: ['the Tax Operations approval step is marked as the one waiting for a person'],
    run: async (ctx) => {
      const step = card(ctx).locator('.step').filter({ hasText: 'Tax Operations approval' });
      ctx.assert((await step.getAttribute('aria-current')) === 'step', 'step not marked current');
      ctx.assert((await step.getAttribute('class')).includes('is-current'), 'step not current');
    },
  },
  {
    patterns: [
      'a move to another state has been approved by the Supervising Principal and by Tax Operations',
    ],
    run: async (ctx) => {
      await taxStage(ctx);
      const r = await approve(ctx, 'TAX_OPERATIONS');
      ctx.assert(r.status === 200, 'tax approval failed');
    },
  },
  {
    patterns: ['each approval appears on the card'],
    run: async (ctx) => {
      const t = await text(card(ctx));
      ctx.assert(t.includes('Priya Shah'), 'principal approval not on card');
      ctx.assert(t.includes('Jordan Blake'), 'Tax Operations approval not on card');
      const approved = await card(ctx)
        .getByText(/approved/i)
        .count();
      ctx.assert(approved >= 2, 'fewer than two approvals shown');
    },
  },
  // T21
  {
    patterns: ['a Tax Operations user has refused a move to another state with a reason'],
    run: async (ctx) => {
      await refused(ctx);
    },
  },
  {
    patterns: ['an Advisor reads the change on the client page'],
    run: async (ctx) => {
      await openCard(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ['the card shows that the change was refused'],
    run: async (ctx) => {
      ctx.assert(/Refused/.test(await text(card(ctx))), 'card does not say refused');
    },
  },
  {
    patterns: ["the card shows the reason, the refuser's name, role and time, and its history"],
    run: async (ctx) => {
      const t = await text(card(ctx));
      ctx.assert(t.includes(ctx.reason), 'reason missing');
      ctx.assert(t.includes('Jordan Blake'), 'refuser name missing');
      ctx.assert(t.includes('Tax Operations'), 'refuser role missing');
      ctx.assert(card(ctx).locator('time, .history, ol, ul').count(), 'no history');
      ctx.assert(/Address change requested/i.test(t), 'history missing the request');
    },
  },
  // T22
  {
    patterns: ["a client's address change has been refused"],
    run: async (ctx) => {
      await refused(ctx);
      ctx.before = await getView(ctx);
    },
  },
  {
    patterns: ['an Advisor opens the client page'],
    run: async (ctx) => {
      await openCard(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ['the form is not locked by the refused change'],
    run: async (ctx) => {
      const form = ctx.page.getByRole('region', { name: 'Change mailing address' });
      ctx.assert((await form.locator('.locked').count()) === 0, 'form shows a locked note');
    },
  },
  {
    patterns: ['the Advisor can propose a new address change for that client straight away'],
    run: async (ctx) => {
      const form = ctx.page.getByRole('region', { name: 'Change mailing address' });
      ctx.assert(await form.getByLabel('Street address').isEnabled(), 'street not usable');
      ctx.assert(
        await form.getByRole('button', { name: 'Submit address change' }).isEnabled(),
        'submit not enabled',
      );
    },
  },
  // T23
  {
    patterns: ['an Advisor is proposing a move to another state'],
    run: async (ctx) => {
      await openAs(ctx, 'ADVISOR', `/clients/${CLIENT}`);
      const form = ctx.page.getByRole('region', { name: 'Change mailing address' });
      await form.getByLabel('State').selectOption('NY');
    },
  },
  {
    patterns: ['the form hint is shown'],
    run: async (ctx) => {
      await ctx.page.locator('.route-hint').waitFor();
    },
  },
  {
    patterns: ['the hint says Tax Operations must approve after the Supervising Principal'],
    run: async (ctx) => {
      const t = await text(ctx.page.locator('.route-hint'));
      const p = t.indexOf('Supervising Principal');
      const o = t.indexOf('Tax Operations');
      ctx.assert(p >= 0 && o > p, 'hint is: ' + t);
    },
  },
  // T24 / T25
  {
    patterns: ['a Tax Operations user opens the client list'],
    run: async (ctx) => {
      await openAs(ctx, 'TAX_OPERATIONS', '/clients');
      await statNote(ctx).waitFor();
    },
  },
  {
    patterns: ['a user in another role opens the client list'],
    run: async (ctx) => {
      await openAs(ctx, 'ADVISOR', '/clients');
      await statNote(ctx).waitFor();
    },
  },
  {
    patterns: ["the approval figure's note says Waiting for you"],
    run: async (ctx) => {
      const t = await text(statNote(ctx));
      ctx.assert(/Waiting for you/i.test(t), 'note is: ' + t);
    },
  },
  {
    patterns: ['the approval figure is shown'],
    run: async (ctx) => {
      await statNote(ctx).waitFor();
    },
  },
  {
    patterns: ['the note names Tax Operations as the role that holds it'],
    run: async (ctx) => {
      const t = await text(statNote(ctx));
      ctx.assert(/Tax Operations/.test(t), 'note is: ' + t);
    },
  },
  {
    patterns: [
      "the approval figure's note names the Supervising Principal as the role that holds it",
    ],
    run: async (ctx) => {
      const t = await text(statNote(ctx));
      ctx.assert(/Supervising Principal/.test(t), 'note is: ' + t);
    },
  },
  // T26
  {
    patterns: ['the client list is loaded'],
    run: async (ctx) => {
      await openAs(ctx, 'ADVISOR', '/clients');
      await row(ctx).waitFor();
    },
  },
  {
    patterns: ['the client carries no pending status'],
    run: async (ctx) => {
      const r = await call(ctx, 'GET', '/api/clients');
      const c = r.body.clients.find((x) => x.id === CLIENT);
      ctx.assert(!c.pendingChangeStatus, 'pendingChangeStatus is ' + c.pendingChangeStatus);
    },
  },
  {
    patterns: ['its row shows no waiting mark and no Awaiting approval badge'],
    run: async (ctx) => {
      const r = row(ctx);
      ctx.assert(!(await r.getAttribute('class')).includes('needs-person'), 'row has waiting mark');
      ctx.assert(!/Awaiting approval/.test(await text(r)), 'row has Awaiting approval badge');
      ctx.assert((await r.locator('.dot').count()) === 0, 'row has a waiting dot');
    },
  },
  {
    patterns: ['the To approve filter is turned on'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: /^To approve/ }).click();
    },
  },
  {
    patterns: ['the refused client is left out of the filtered list'],
    run: async (ctx) => {
      ctx.assert((await row(ctx).filter({ visible: true }).count()) === 0, 'client still listed');
    },
  },
  // T27
  {
    patterns: ['a user opens the search palette and the client result is shown'],
    run: async (ctx) => {
      await openAs(ctx, 'ADVISOR', '/clients');
      await ctx.page
        .getByRole('button', { name: /Search/ })
        .first()
        .click();
      await ctx.page.getByRole('dialog').getByRole('combobox').fill('Jordan Lee');
      await ctx.page.getByRole('option').filter({ hasText: 'Jordan Lee' }).waitFor();
    },
  },
  {
    patterns: ['the palette does not flag the client as waiting for someone'],
    run: async (ctx) => {
      const o = ctx.page.getByRole('option').filter({ hasText: 'Jordan Lee' });
      ctx.assert((await o.locator('.dot').count()) === 0, 'client flagged as waiting');
    },
  },
];
