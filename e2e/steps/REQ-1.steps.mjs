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
const STORE = new WeakMap();
function S(ctx) {
  if (!STORE.has(ctx.page)) STORE.set(ctx.page, {});
  return STORE.get(ctx.page);
}
const KEY = 'advisor-workstation.role';
const CLIENT = 'C-1001';

async function post(ctx, path, body) {
  const res = await ctx.page.request.post(ctx.baseUrl + path, { data: body });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status(), body: json };
}
async function getClient(ctx, id = S(ctx).clientId) {
  const res = await ctx.page.request.get(ctx.baseUrl + '/api/clients/' + id);
  return await res.json();
}
async function actAs(ctx, role, path = '/clients') {
  await ctx.page.goto(ctx.baseUrl + path);
  await ctx.page.evaluate(([k, v]) => window.localStorage.setItem(k, v), [KEY, role]);
  await ctx.page.reload();
  await ctx.page.waitForSelector('#acting-as');
}
async function createChange(ctx) {
  S(ctx).clientId = CLIENT;
  const r = await post(ctx, `/api/clients/${CLIENT}/address-changes`, {
    actor: USERS.ADVISOR,
    proposedAddress: { line1: '10 Broadway', city: 'New York', state: 'NY', postalCode: '10004' },
  });
  ctx.assert(r.status === 201, 'could not create address change: ' + JSON.stringify(r.body));
  const view = r.body;
  S(ctx).changeId = view.addressChanges[0].id;
  S(ctx).proposed = view.addressChanges[0].proposedAddress;
}
async function principalApproves(ctx) {
  const r = await post(ctx, `/api/address-changes/${S(ctx).changeId}/approve`, {
    actor: USERS.SUPERVISING_PRINCIPAL,
  });
  ctx.assert(r.status === 200, 'principal approval failed: ' + JSON.stringify(r.body));
}
async function change(ctx) {
  const view = await getClient(ctx);
  if (!view.addressChanges) throw new Error(JSON.stringify(view));
  return view.addressChanges.find((c) => c.id === S(ctx).changeId);
}
async function tryApprove(ctx, actor) {
  S(ctx).snapshot = JSON.stringify(await getClient(ctx));
  S(ctx).response = await post(ctx, `/api/address-changes/${S(ctx).changeId}/approve`, { actor });
}
async function openCard(ctx, role) {
  await actAs(ctx, role, '/clients/' + S(ctx).clientId);
  const card = ctx.page.locator(`article[aria-label="Address change ${S(ctx).changeId}"]`);
  await card.waitFor();
  S(ctx).cardEl = card;
}
async function openList(ctx, role) {
  await actAs(ctx, role, '/clients');
  await ctx.page.getByRole('table').waitFor();
}
async function summaryText(ctx) {
  const stat = ctx.page.locator('.stat').filter({ hasText: 'Address changes to approve' });
  return (await stat.innerText()).replace(/\s+/g, ' ');
}
async function refused(ctx, code, text) {
  const r = S(ctx).response;
  ctx.assert(r && r.status === code, `expected ${code}, got ${r && r.status}`);
  if (text) {
    const msg = JSON.stringify(r.body);
    ctx.assert(msg.includes(text), `error should name ${text}: ${msg}`);
  }
}
async function refusedNothingSaved(ctx) {
  const r = S(ctx).response;
  ctx.assert(r && r.status >= 400 && r.status < 500, 'expected a refusal, got ' + (r && r.status));
  const msg = r.body && r.body.error && r.body.error.message;
  ctx.assert(typeof msg === 'string' && msg.length > 0, 'expected a clear message');
  const now = JSON.stringify(await getClient(ctx));
  ctx.assert(now === S(ctx).snapshot, 'data changed after refused approval');
}

export default [
  {
    patterns: ['The app is open on any page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.waitForSelector('#acting-as');
    },
  },
  {
    patterns: ['A user looks at the top bar'],
    run: async (ctx) => {
      await ctx.page.locator('.topbar').waitFor();
    },
  },
  {
    patterns: [
      'The Acting as picker offers Advisor, Supervising Principal, Operations and Tax Operations',
    ],
    run: async (ctx) => {
      const opts = (await ctx.page.locator('#acting-as option').allInnerTexts()).map((s) =>
        s.trim(),
      );
      for (const l of Object.values(LABELS))
        ctx.assert(opts.includes(l), `picker lacks ${l}: ${opts}`);
    },
  },
  {
    patterns: ['The acting role is Tax Operations'],
    run: async (ctx) => actAs(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['A Tax Operations user views the top bar'],
    run: async (ctx) => {
      await ctx.page.locator('.topbar').waitFor();
    },
  },
  {
    patterns: ['The top bar shows one fixed demo person for Tax Operations by name and initials'],
    run: async (ctx) => {
      const chip = ctx.page.locator('.topbar .user-chip');
      const text = (await chip.innerText()).replace(/\s+/g, ' ');
      ctx.assert(text.includes('Taylor Brooks'), 'name missing: ' + text);
      ctx.assert(/\bTB\b/.test(text), 'initials TB missing: ' + text);
    },
  },
  { patterns: ['A user is acting as Advisor'], run: async (ctx) => actAs(ctx, 'ADVISOR') },
  {
    patterns: ['A user selects Tax Operations in the Acting as picker'],
    run: async (ctx) => {
      await ctx.page.locator('#acting-as').selectOption({ label: 'Tax Operations' });
    },
  },
  {
    patterns: ['Tax Operations is saved as the chosen role in the browser'],
    run: async (ctx) => {
      const v = await ctx.page.evaluate((k) => window.localStorage.getItem(k), KEY);
      ctx.assert(v === 'TAX_OPERATIONS', 'saved role is ' + v);
    },
  },
  {
    patterns: ['The user opens the app again'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.waitForSelector('#acting-as');
    },
  },
  {
    patterns: ['The app starts with Tax Operations selected'],
    run: async (ctx) => {
      const sel = await ctx.page
        .locator('#acting-as')
        .evaluate((e) => e.options[e.selectedIndex].text.trim());
      ctx.assert(sel === 'Tax Operations', 'selected: ' + sel);
    },
  },
  {
    patterns: ['A move to another state is waiting for Tax Operations'],
    run: async (ctx) => {
      await createChange(ctx);
      await principalApproves(ctx);
    },
  },
  {
    patterns: ['A Tax Operations user sends an approval request'],
    run: async (ctx) => tryApprove(ctx, USERS.TAX_OPERATIONS),
  },
  {
    patterns: [
      'The actor with the Tax Operations role is accepted and the approval check runs next',
    ],
    run: async (ctx) => {
      const r = S(ctx).response;
      ctx.assert(r.status !== 400, 'actor rejected as invalid: ' + JSON.stringify(r.body));
      ctx.assert(
        !(r.body && r.body.error && r.body.error.code === 'VALIDATION'),
        'validation error: ' + JSON.stringify(r.body),
      );
      ctx.assert(r.status === 200, 'approval did not go through: ' + JSON.stringify(r.body));
    },
  },
  {
    patterns: ['A write request has a role that is not one of the four roles'],
    run: async (ctx) => {
      S(ctx).clientId = CLIENT;
      S(ctx).snapshot = JSON.stringify(await getClient(ctx));
    },
  },
  {
    patterns: ['The request is sent'],
    run: async (ctx) => {
      S(ctx).response = await post(ctx, `/api/clients/${CLIENT}/address-changes`, {
        actor: { name: 'Pat Doe', role: 'JANITOR' },
        proposedAddress: {
          line1: '10 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10004',
        },
      });
    },
  },
  {
    patterns: ['The request is rejected with 400 VALIDATION and nothing is saved'],
    run: async (ctx) => {
      ctx.assert(S(ctx).response.status === 400, 'status ' + S(ctx).response.status);
      ctx.assert(
        S(ctx).response.body.error.code === 'VALIDATION',
        'code ' + S(ctx).response.body.error.code,
      );
      ctx.assert(JSON.stringify(await getClient(ctx)) === S(ctx).snapshot, 'data changed');
    },
  },
  {
    patterns: [
      'A move to another state is waiting for Supervising Principal approval',
      'A move to another state is waiting for approval',
    ],
    run: async (ctx) => createChange(ctx),
  },
  {
    patterns: ['A Supervising Principal user approves the change'],
    run: async (ctx) => {
      S(ctx).prev = await change(ctx);
      await principalApproves(ctx);
    },
  },
  {
    patterns: ['The new address does not become effective'],
    run: async (ctx) => {
      const view = await getClient(ctx);
      const a = view.client.effectiveAddress;
      ctx.assert(
        a.line1 !== S(ctx).proposed.line1 || a.state !== S(ctx).proposed.state,
        'new address became effective',
      );
      const c = view.addressChanges.find((x) => x.id === S(ctx).changeId);
      ctx.assert(c.status !== 'EFFECTIVE', 'change is effective');
    },
  },
  {
    patterns: ['The change stays waiting for Tax Operations'],
    run: async (ctx) => {
      const c = await change(ctx);
      ctx.assert(c.status === 'PENDING_TAX_APPROVAL', 'status is ' + c.status);
    },
  },
  {
    patterns: ["The client's current address stays the address in effect"],
    run: async (ctx) => {
      const view = await getClient(ctx);
      const c = view.addressChanges.find((x) => x.id === S(ctx).changeId);
      ctx.assert(
        JSON.stringify(view.client.effectiveAddress) === JSON.stringify(c.previousAddress),
        'effective address changed',
      );
    },
  },
  {
    patterns: ["The change history records the approval with the approver's name, role and time"],
    run: async (ctx) => {
      const c = await change(ctx);
      const e = c.history.find((h) => h.action === 'Approved');
      ctx.assert(e, 'no Approved entry');
      ctx.assert(e.actor === 'Priya Shah', 'actor ' + e.actor);
      ctx.assert(e.role === 'SUPERVISING_PRINCIPAL', 'role ' + e.role);
      ctx.assert(e.at && !isNaN(Date.parse(e.at)), 'no time');
      S(ctx).approvalEntry = JSON.stringify(e);
      S(ctx).historyBefore = JSON.stringify(c.history);
    },
  },
  {
    patterns: ['No Address effective entry is added at this stage'],
    run: async (ctx) => {
      const c = await change(ctx);
      ctx.assert(
        !c.history.some((h) => h.action === 'Address effective'),
        'Address effective entry present',
      );
    },
  },
  {
    patterns: ['The change history is viewed again'],
    run: async (ctx) => {
      S(ctx).historyAgain = JSON.stringify((await change(ctx)).history);
    },
  },
  {
    patterns: ['The approval entry is still present unchanged and earlier entries are not changed'],
    run: async (ctx) => {
      const h = JSON.parse(S(ctx).historyAgain);
      ctx.assert(
        h.some((e) => JSON.stringify(e) === S(ctx).approvalEntry),
        'approval entry changed or gone',
      );
      const prior = S(ctx).prev.history;
      ctx.assert(
        JSON.stringify(h.slice(0, prior.length)) === JSON.stringify(prior),
        'earlier entries changed',
      );
    },
  },
  {
    patterns: ['A Tax Operations user tries to approve the change'],
    run: async (ctx) => tryApprove(ctx, USERS.TAX_OPERATIONS),
  },
  {
    patterns: [
      'The approval is refused with a 403 error naming the Supervising Principal as the required role',
    ],
    run: async (ctx) => refused(ctx, 403, 'Supervising Principal'),
  },
  {
    patterns: ['A move to another state is waiting for Tax Operations approval'],
    run: async (ctx) => {
      await createChange(ctx);
      await principalApproves(ctx);
    },
  },
  {
    patterns: ['A Supervising Principal user tries to approve the change'],
    run: async (ctx) => tryApprove(ctx, USERS.SUPERVISING_PRINCIPAL),
  },
  {
    patterns: [
      'The approval is refused with a 403 error naming Tax Operations as the required role',
    ],
    run: async (ctx) => refused(ctx, 403, 'Tax Operations'),
  },
  {
    patterns: ['The Advisor who requested the change tries to approve it'],
    run: async (ctx) => tryApprove(ctx, USERS.ADVISOR),
  },
  {
    patterns: ['The approval is refused with a 403 error naming the required role'],
    run: async (ctx) => {
      await refused(ctx, 403);
      ctx.assert(
        /Supervising Principal|Tax Operations/.test(JSON.stringify(S(ctx).response.body)),
        'role not named',
      );
    },
  },
  {
    patterns: [
      'A move to another state has had the Supervising Principal approval',
      'A move to another state has had only the Supervising Principal approval',
      'A move to another state is waiting for Tax Operations approval after the Supervising Principal has approved',
    ],
    run: async (ctx) => {
      await createChange(ctx);
      await principalApproves(ctx);
    },
  },
  {
    patterns: ['A user views the change card'],
    run: async (ctx) => openCard(ctx, 'ADVISOR'),
  },
  {
    patterns: ['The card shows the Supervising Principal approval as done'],
    run: async (ctx) => {
      const step = S(ctx).cardEl.locator('.step', { hasText: 'Principal approval' });
      const cls = await step.getAttribute('class');
      ctx.assert(/is-done/.test(cls), 'step class: ' + cls);
    },
  },
  {
    patterns: ['The card shows a Tax Operations approval step after it'],
    run: async (ctx) => {
      const steps = await S(ctx).cardEl.locator('.step').allInnerTexts();
      const p = steps.findIndex((s) => /Principal approval/.test(s));
      const t = steps.findIndex((s) => /Tax Operations approval/.test(s));
      ctx.assert(
        p >= 0 && t > p,
        'Tax Operations step not after principal step: ' + steps.join(' | '),
      );
    },
  },
  {
    patterns: [
      'The card states that a second approval is still needed before the address takes effect',
    ],
    run: async (ctx) => {
      const text = (await S(ctx).cardEl.innerText()).replace(/\s+/g, ' ');
      ctx.assert(
        /second approval[^.]*still needed[^.]*before the address takes effect/i.test(text),
        'no second-approval statement',
      );
    },
  },
  {
    patterns: ['A user opens the client list'],
    run: async (ctx) => openList(ctx, 'ADVISOR'),
  },
  {
    patterns: ['The client is still shown with an address change waiting for approval'],
    run: async (ctx) => {
      const row = ctx.page.getByRole('row').filter({ hasText: 'Jordan Lee' });
      const text = await row.innerText();
      ctx.assert(/Awaiting approval/i.test(text), 'row text: ' + text);
    },
  },
  {
    patterns: ['The client is marked as needing a person'],
    run: async (ctx) => {
      const row = ctx.page.getByRole('row').filter({ hasText: 'Jordan Lee' });
      const cls = await row.getAttribute('class');
      ctx.assert(/needs-person/.test(cls), 'row class: ' + cls);
    },
  },
  {
    patterns: ['A Tax Operations user views the client list summary'],
    run: async (ctx) => openList(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['An Advisor user views the client list summary'],
    run: async (ctx) => openList(ctx, 'ADVISOR'),
  },
  {
    patterns: ['The summary reads Waiting for you for the waiting change'],
    run: async (ctx) => {
      const t = await summaryText(ctx);
      ctx.assert(t.includes('Waiting for you'), 'summary: ' + t);
    },
  },
  {
    patterns: ['The summary reads With Tax Operations for the waiting change'],
    run: async (ctx) => {
      const t = await summaryText(ctx);
      ctx.assert(t.includes('With Tax Operations'), 'summary: ' + t);
    },
  },
  {
    patterns: ['The summary reads With the Supervising Principal for the waiting change'],
    run: async (ctx) => {
      const t = await summaryText(ctx);
      ctx.assert(t.includes('With the Supervising Principal'), 'summary: ' + t);
    },
  },
  {
    patterns: ['A Tax Operations user approves the change'],
    run: async (ctx) => {
      S(ctx).prev = await change(ctx);
      S(ctx).response = await post(ctx, `/api/address-changes/${S(ctx).changeId}/approve`, {
        actor: USERS.TAX_OPERATIONS,
      });
      ctx.assert(
        S(ctx).response.status === 200,
        'approval failed: ' + JSON.stringify(S(ctx).response.body),
      );
    },
  },
  {
    patterns: ["The new address becomes the client's address in effect"],
    run: async (ctx) => {
      const view = await getClient(ctx);
      ctx.assert(
        JSON.stringify(view.client.effectiveAddress) === JSON.stringify(S(ctx).proposed),
        'effective address is ' + JSON.stringify(view.client.effectiveAddress),
      );
    },
  },
  {
    patterns: [
      "The change history appends Approved with the approver's name, role and time and Address effective",
    ],
    run: async (ctx) => {
      const h = (await change(ctx)).history;
      const n = S(ctx).prev.history.length;
      const added = h.slice(n);
      const a = added.find((e) => e.action === 'Approved');
      ctx.assert(a, 'no new Approved entry');
      ctx.assert(
        a.actor === 'Taylor Brooks' && a.role === 'TAX_OPERATIONS',
        'approver ' + a.actor + ' ' + a.role,
      );
      ctx.assert(a.at && !isNaN(Date.parse(a.at)), 'no time');
      ctx.assert(
        added.some((e) => e.action === 'Address effective'),
        'no Address effective entry',
      );
    },
  },
  {
    patterns: ['Earlier entries are not changed'],
    run: async (ctx) => {
      const h = (await change(ctx)).history;
      const prior = S(ctx).prev.history;
      ctx.assert(
        JSON.stringify(h.slice(0, prior.length)) === JSON.stringify(prior),
        'earlier entries changed',
      );
    },
  },
  {
    patterns: ['The approval is refused with a clear message and nothing is saved'],
    run: async (ctx) => refusedNothingSaved(ctx),
  },
  {
    patterns: [
      'An address change is effective and is not waiting for Tax Operations approval',
      'An address change is already effective',
    ],
    run: async (ctx) => {
      S(ctx).clientId = 'C-1002';
      S(ctx).changeId = 'AC-1';
    },
  },
  {
    patterns: ['A user whose approval is required tries to approve it again'],
    run: async (ctx) => tryApprove(ctx, USERS.TAX_OPERATIONS),
  },
  {
    patterns: [
      'A Tax Operations user with the same name as the first approver tries to approve the change',
    ],
    run: async (ctx) => tryApprove(ctx, { name: 'Priya Shah', role: 'TAX_OPERATIONS' }),
  },
  {
    patterns: [
      'A Tax Operations user with the same name as the advisor who requested the change tries to approve it',
    ],
    run: async (ctx) => tryApprove(ctx, { name: 'Alex Morgan', role: 'TAX_OPERATIONS' }),
  },
  {
    patterns: ['A Tax Operations user views the change card'],
    run: async (ctx) => openCard(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['An Advisor user views the change card'],
    run: async (ctx) => openCard(ctx, 'ADVISOR'),
  },
  {
    patterns: ['The card asks Approve this change?'],
    run: async (ctx) => {
      const t = await S(ctx).cardEl.innerText();
      ctx.assert(t.includes('Approve this change?'), 'question missing');
    },
  },
  {
    patterns: ['The card says what will happen when they approve'],
    run: async (ctx) => {
      const t = (await S(ctx).cardEl.locator('.approval').innerText()).replace(/\s+/g, ' ');
      ctx.assert(/takes effect|become|effective/i.test(t), 'no outcome text: ' + t);
    },
  },
  {
    patterns: ['The card offers an approve button'],
    run: async (ctx) => {
      const n = await S(ctx)
        .cardEl.getByRole('button', { name: /approve/i })
        .count();
      ctx.assert(n > 0, 'no approve button');
    },
  },
  {
    patterns: ['The step caption reads Needs you'],
    run: async (ctx) => {
      const caps = await S(ctx).cardEl.locator('.step-caption').allInnerTexts();
      ctx.assert(
        caps.some((c) => c.trim() === 'Needs you'),
        'captions: ' + caps.join(' | '),
      );
    },
  },
  {
    patterns: ['The card shows no approve button'],
    run: async (ctx) => {
      const n = await S(ctx)
        .cardEl.getByRole('button', { name: /approve/i })
        .count();
      ctx.assert(n === 0, 'approve button present');
    },
  },
  {
    patterns: ['The card shows a locked note naming Tax Operations as the role that must approve'],
    run: async (ctx) => {
      const t = await S(ctx).cardEl.locator('.locked').innerText();
      ctx.assert(/Tax Operations/.test(t), 'locked note: ' + t);
    },
  },
];
