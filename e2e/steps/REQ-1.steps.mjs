/* eslint-disable -- generated code */
const ROLES = {
  Advisor: { name: 'Alex Morgan', role: 'ADVISOR' },
  'Supervising Principal': { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  Operations: { name: 'Sam Rivera', role: 'OPERATIONS' },
  'Tax Operations': { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const NY = { line1: '10 Broadway', city: 'New York', state: 'NY', postalCode: '10004' };
const OR = { line1: '77 Pine Road', city: 'Portland', state: 'OR', postalCode: '97201' };
const NJ_SAME = {
  line1: '5 Witherspoon Street',
  city: 'Princeton',
  state: 'NJ',
  postalCode: '08542',
};
const REASON = 'Tax documents are not in order';
const KEY = 'advisor-workstation.role';

const fmt = (a) => `${a.line1}, ${a.city}, ${a.state} ${a.postalCode}`;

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

function init(ctx) {
  if (!ctx.clientId) ctx.clientId = 'C-1001';
  if (!ctx.roleName) ctx.roleName = 'Advisor';
}

async function view(ctx, clientId) {
  const r = await call(ctx, 'GET', `/api/clients/${clientId || ctx.clientId}`);
  ctx.assert(r.status === 200, 'could not load client ' + (clientId || ctx.clientId));
  return r.body;
}

async function currentChange(ctx) {
  const v = await view(ctx);
  const c = v.addressChanges.find((x) => x.id === ctx.changeId) || v.addressChanges[0];
  return { client: v.client, change: c, all: v.addressChanges };
}

async function propose(ctx, address, clientId) {
  init(ctx);
  const id = clientId || ctx.clientId;
  const before = (await view(ctx, id)).client.effectiveAddress;
  if (!clientId || id === ctx.clientId) ctx.original = fmt(before);
  const r = await call(ctx, 'POST', `/api/clients/${id}/address-changes`, {
    actor: ROLES.Advisor,
    proposedAddress: address,
  });
  ctx.assert(r.status === 201, 'could not request address change: ' + JSON.stringify(r.body));
  const ch = r.body.addressChanges[0];
  if (!clientId || id === ctx.clientId) {
    ctx.changeId = ch.id;
    ctx.proposed = address;
  }
  return ch;
}

async function principalApprove(ctx, changeId) {
  const r = await call(ctx, 'POST', `/api/address-changes/${changeId || ctx.changeId}/approve`, {
    actor: ROLES['Supervising Principal'],
  });
  ctx.assert(r.status === 200, 'principal approval failed: ' + JSON.stringify(r.body));
}

async function toTaxReview(ctx) {
  init(ctx);
  if (!ctx.changeId) await propose(ctx, NY);
  const { change } = await currentChange(ctx);
  if (change.status === 'PENDING_PRINCIPAL_APPROVAL') await principalApprove(ctx);
}

async function taxApprove(ctx) {
  const r = await call(ctx, 'POST', `/api/address-changes/${ctx.changeId}/approve`, {
    actor: ROLES['Tax Operations'],
  });
  ctx.assert(r.status === 200, 'tax approval failed: ' + JSON.stringify(r.body));
}

async function taxDeny(ctx) {
  ctx.reason = REASON;
  const r = await call(ctx, 'POST', `/api/address-changes/${ctx.changeId}/deny`, {
    actor: ROLES['Tax Operations'],
    reason: REASON,
  });
  ctx.assert(r.status === 200, 'tax denial failed: ' + JSON.stringify(r.body));
}

async function setRole(ctx, roleName) {
  init(ctx);
  ctx.roleName = roleName;
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate(
    ([k, v]) => window.localStorage.setItem(k, v),
    [KEY, ROLES[roleName].role],
  );
}

async function openClient(ctx, roleName) {
  init(ctx);
  await setRole(ctx, roleName || ctx.roleName);
  await ctx.page.goto(ctx.baseUrl + '/clients/' + ctx.clientId);
  await ctx.page.getByRole('heading', { level: 1 }).waitFor();
  await ctx.page
    .getByRole('article')
    .first()
    .waitFor({ timeout: 5000 })
    .catch(() => {});
}

async function openList(ctx, roleName) {
  init(ctx);
  await setRole(ctx, roleName || ctx.roleName);
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.getByRole('table').waitFor();
}

function card(ctx) {
  return ctx.page.getByRole('article', { name: `Address change ${ctx.changeId}` });
}

async function attempt(ctx, roleName, verb, asRequester) {
  init(ctx);
  ctx.snapshot = JSON.stringify(await view(ctx));
  const actor = asRequester
    ? { name: ROLES.Advisor.name, role: ROLES[roleName].role }
    : ROLES[roleName];
  const body = verb === 'deny' ? { actor, reason: REASON } : { actor };
  ctx.resp = await call(ctx, 'POST', `/api/address-changes/${ctx.changeId}/${verb}`, body);
}

async function approveInUi(ctx, roleName) {
  await openClient(ctx, roleName);
  const c = card(ctx);
  if (roleName === 'Tax Operations')
    await c.getByRole('button', { name: 'Approve', exact: true }).click();
  else await c.getByRole('button', { name: 'Approve address change' }).click();
  await ctx.page.locator('.toast').waitFor();
}

async function denyInUi(ctx) {
  ctx.reason = REASON;
  await openClient(ctx, 'Tax Operations');
  const c = card(ctx);
  await c.getByLabel('Reason for denying').fill(REASON);
  await c.getByRole('button', { name: 'Deny', exact: true }).click();
  await ctx.page.locator('.toast').waitFor();
}

function rowFor(ctx, id) {
  return ctx.page.locator('tbody tr').filter({ hasText: id });
}

function stat(ctx) {
  return ctx.page.locator('.stat').filter({ hasText: 'Address changes to approve' });
}

const entries = [];
const add = (patterns, run) =>
  entries.push({ patterns: Array.isArray(patterns) ? patterns : [patterns], run });

// ---- Given
add('a move to another state is pending Supervising Principal approval', async (ctx) => {
  await propose(ctx, NY);
});
add('a change is waiting for Supervising Principal approval', async (ctx) => {
  await propose(ctx, NY);
});
add('a client has a change waiting for approval', async (ctx) => {
  await propose(ctx, NY);
});
add('an address change was requested by an Advisor user', async (ctx) => {
  await propose(ctx, NY);
});
add(
  [
    'a move to another state is waiting for Tax Operations review',
    'a change is waiting for Tax Operations review',
    'the change is waiting for Tax Operations review',
  ],
  async (ctx) => {
    await toTaxReview(ctx);
  },
);
add('a move to another state has been approved by Tax Operations and taken effect', async (ctx) => {
  await toTaxReview(ctx);
  await taxApprove(ctx);
});
add(
  [
    'a move to another state has been denied by Tax Operations with a reason',
    'a move to another state has been denied by Tax Operations',
    "a client's most recent move to another state has been denied",
  ],
  async (ctx) => {
    await toTaxReview(ctx);
    await taxDeny(ctx);
    ctx.historyAfterDeny = JSON.stringify((await currentChange(ctx)).change.history);
  },
);
add(
  'one client is waiting for Supervising Principal approval and another is waiting for Tax Operations review',
  async (ctx) => {
    await toTaxReview(ctx);
    ctx.otherClientId = 'C-1003';
    ctx.otherChangeId = (await propose(ctx, OR, 'C-1003')).id;
  },
);
add('an address change is not waiting for a tax decision', async (ctx) => {
  await propose(ctx, NJ_SAME);
  const { change } = await currentChange(ctx);
  ctx.assert(change.status === 'EFFECTIVE', 'same-state change should be effective at once');
});
add('the app is open', async (ctx) => {
  init(ctx);
  await ctx.page.goto(ctx.baseUrl + '/clients');
});
add('the user is acting as Tax Operations', async (ctx) => {
  await setRole(ctx, 'Tax Operations');
});

// ---- When
add('a Supervising Principal approves the pending move', async (ctx) => {
  await approveInUi(ctx, 'Supervising Principal');
});
add('a Tax Operations user approves the change', async (ctx) => {
  await approveInUi(ctx, 'Tax Operations');
});
add('a Tax Operations user denies the change with a reason', async (ctx) => {
  await denyInUi(ctx);
});
for (const r of Object.keys(ROLES)) {
  const art = r === 'Advisor' || r === 'Operations' ? 'an' : 'a';
  add(`${art} ${r} user opens the client page`, async (ctx) => {
    await openClient(ctx, r);
  });
  add(`${art} ${r} user opens the client list`, async (ctx) => {
    await openList(ctx, r);
  });
  add(`${art} ${r} user attempts to approve the change`, async (ctx) => {
    await attempt(ctx, r, 'approve');
  });
  add(`${art} ${r} user attempts to deny the change with a reason`, async (ctx) => {
    await attempt(ctx, r, 'deny');
  });
}
add('a user opens the client page', async (ctx) => {
  await openClient(ctx, 'Advisor');
});
add('a user opens the client list', async (ctx) => {
  await openList(ctx, 'Advisor');
});
add('a Tax Operations user opens the client page with the reason empty', async (ctx) => {
  await openClient(ctx, 'Tax Operations');
  await card(ctx).getByLabel('Reason for denying').fill('');
});
add(
  'the requesting user switches to Tax Operations and attempts to approve the change',
  async (ctx) => {
    await attempt(ctx, 'Tax Operations', 'approve', true);
  },
);
add(
  'the requesting user switches to Tax Operations and attempts to deny the change with a reason',
  async (ctx) => {
    await attempt(ctx, 'Tax Operations', 'deny', true);
  },
);
add('a Tax Operations user sends a write request to approve the change', async (ctx) => {
  await attempt(ctx, 'Tax Operations', 'approve');
});
add('a user opens the acting-as picker in the top bar', async (ctx) => {
  await ctx.page.getByLabel('Acting as').click();
});
add('the top bar is shown', async (ctx) => {
  await ctx.page.locator('.topbar').waitFor();
});
add('an Advisor user requests the same address change again for that client', async (ctx) => {
  ctx.resp = await call(ctx, 'POST', `/api/clients/${ctx.clientId}/address-changes`, {
    actor: ROLES.Advisor,
    proposedAddress: ctx.proposed,
  });
});
add('the Supervising Principal approval alone is considered', async (ctx) => {
  await view(ctx);
});

// ---- Then
add('the change does not take effect and waits for a Tax Operations decision', async (ctx) => {
  const { change } = await currentChange(ctx);
  ctx.assert(
    change.status === 'PENDING_TAX_REVIEW',
    'status should be waiting for tax review, got ' + change.status,
  );
});
add(
  [
    "the client's mailing address stays exactly as it was",
    "the client's mailing address has not changed",
  ],
  async (ctx) => {
    const { client } = await currentChange(ctx);
    ctx.assert(
      fmt(client.effectiveAddress) === ctx.original,
      `mailing address changed to ${fmt(client.effectiveAddress)}, was ${ctx.original}`,
    );
  },
);
add("the change history keeps the principal's approval entry and earlier entries", async (ctx) => {
  const { change } = await currentChange(ctx);
  const h = change.history;
  ctx.assert(
    h.some((e) => /requested/i.test(e.action)),
    'request entry missing',
  );
  ctx.assert(
    h.some((e) => /approved/i.test(e.action) && e.role === 'SUPERVISING_PRINCIPAL'),
    "principal's approval entry missing",
  );
  ctx.assert(h.length >= 3, 'earlier entries missing');
});
add('the history has no address-effective entry', async (ctx) => {
  const { change } = await currentChange(ctx);
  ctx.assert(
    !change.history.some((e) => /effective/i.test(e.action)),
    'history has an address-effective entry',
  );
});
add(
  'a confirmation toast and a page notice say the change now waits for Tax Operations',
  async (ctx) => {
    const toast = await ctx.page.locator('.toast').innerText();
    ctx.assert(/tax operations/i.test(toast), 'toast does not mention Tax Operations: ' + toast);
    const notice = await ctx.page.locator('.notice').first().innerText();
    ctx.assert(/tax operations/i.test(notice), 'notice does not mention Tax Operations: ' + notice);
  },
);
add('they do not say the new address is effective', async (ctx) => {
  const toast = await ctx.page.locator('.toast').innerText();
  const notice = await ctx.page.locator('.notice').first().innerText();
  ctx.assert(
    !/(address|change) (is|now) effective|in effect now/i.test(toast + ' ' + notice),
    'says the address is effective: ' + toast + ' / ' + notice,
  );
});
add(
  'a Tax Operations review card shows the current address and the proposed address',
  async (ctx) => {
    const c = card(ctx).locator('.approval');
    const text = await c.innerText();
    ctx.assert(/tax operations review/i.test(text), 'no Tax Operations review card');
    ctx.assert(text.includes(ctx.original), 'current address missing from review card');
    ctx.assert(text.includes(fmt(ctx.proposed)), 'proposed address missing from review card');
  },
);
add(
  ['the two flagged tax documents are shown', 'the two flagged tax documents are listed'],
  async (ctx) => {
    const items = card(ctx).locator('.doc-list li');
    ctx.assert(
      (await items.count()) === 2,
      'expected two flagged tax documents, got ' + (await items.count()),
    );
    for (const t of await items.allInnerTexts()) ctx.assert(t.trim().length > 0, 'empty document');
  },
);
add('approve and deny controls are shown for Tax Operations', async (ctx) => {
  const c = card(ctx);
  ctx.assert(
    await c.getByRole('button', { name: /approve/i }).isVisible(),
    'approve control not shown',
  );
  ctx.assert(await c.getByRole('button', { name: /deny/i }).isVisible(), 'deny control not shown');
});
add('a locked note names Tax Operations as the role needed to decide', async (ctx) => {
  const t = await card(ctx).locator('.locked').innerText();
  ctx.assert(/tax operations/i.test(t), 'locked note does not name Tax Operations: ' + t);
});
add('no approve or deny controls are shown', async (ctx) => {
  const n = await card(ctx)
    .getByRole('button', { name: /approve|deny/i })
    .count();
  ctx.assert(n === 0, 'approve/deny controls are shown');
});
add(['the system refuses with a forbidden error naming Tax Operations'], async (ctx) => {
  ctx.assert(ctx.resp.status === 403, 'expected 403, got ' + ctx.resp.status);
  const e = ctx.resp.body && ctx.resp.body.error;
  ctx.assert(e && e.code === 'FORBIDDEN', 'expected FORBIDDEN error');
  ctx.assert(
    /tax operations/i.test(e.message),
    'message does not name Tax Operations: ' + e.message,
  );
});
add('the system refuses the decision and tells the user why', async (ctx) => {
  ctx.assert(
    ctx.resp.status >= 400 && ctx.resp.status < 500,
    'expected a refusal, got ' + ctx.resp.status,
  );
  const e = ctx.resp.body && ctx.resp.body.error;
  ctx.assert(e && e.message && e.message.length > 0, 'no explanation given');
});
add("the proposed address becomes the client's effective mailing address at once", async (ctx) => {
  const { client } = await currentChange(ctx);
  ctx.assert(
    fmt(client.effectiveAddress) === fmt(ctx.proposed),
    'effective address is ' + fmt(client.effectiveAddress),
  );
});
add('the change is marked effective', async (ctx) => {
  const { change } = await currentChange(ctx);
  ctx.assert(change.status === 'EFFECTIVE', 'status is ' + change.status);
});
add(
  'the change history records who decided, their role, the time and the approval decision',
  async (ctx) => {
    const { change } = await currentChange(ctx);
    const e = change.history.find((x) => /approved/i.test(x.action) && x.role === 'TAX_OPERATIONS');
    ctx.assert(e, 'no Tax Operations approval entry');
    ctx.assert(e.actor === ROLES['Tax Operations'].name, 'decider missing');
    ctx.assert(e.at && !isNaN(Date.parse(e.at)), 'time missing');
  },
);
add(
  'the change history records who decided, their role, the time, the denial decision and the reason given',
  async (ctx) => {
    const { change } = await currentChange(ctx);
    const e = change.history.find((x) => /denied/i.test(x.action) && x.role === 'TAX_OPERATIONS');
    ctx.assert(e, 'no Tax Operations denial entry');
    ctx.assert(e.actor === ROLES['Tax Operations'].name, 'decider missing');
    ctx.assert(e.at && !isNaN(Date.parse(e.at)), 'time missing');
    ctx.assert((e.detail || '').includes(ctx.reason), 'reason missing');
  },
);
add('a confirmation toast and a page notice say the new address is effective', async (ctx) => {
  const toast = await ctx.page.locator('.toast').innerText();
  ctx.assert(/effective/i.test(toast), 'toast does not say the address is effective: ' + toast);
  const notice = await ctx.page.locator('.notice').first().innerText();
  ctx.assert(/effective/i.test(notice), 'notice does not say the address is effective: ' + notice);
});
add('the mailing address shown on the page is the new address', async (ctx) => {
  const t = await ctx.page.getByTestId('effective-address').innerText();
  ctx.assert(t.trim() === fmt(ctx.proposed), 'page shows ' + t);
});
add(
  'the client page flags a change-of-address notice as outstanding for staff to send',
  async (ctx) => {
    const n = ctx.page.locator('.notice').filter({ hasText: /change-of-address/i });
    ctx.assert((await n.count()) > 0, 'no change-of-address notice flag');
    ctx.assert(/outstanding/i.test(await n.first().innerText()), 'flag does not say outstanding');
  },
);
add("the flag says the notice is to the client's previous address within 30 days", async (ctx) => {
  const t = await ctx.page
    .locator('.notice')
    .filter({ hasText: /change-of-address/i })
    .first()
    .innerText();
  ctx.assert(/previous address/i.test(t), 'previous address not mentioned');
  ctx.assert(/30 days/i.test(t), '30 days not mentioned');
});
add('the previous address is shown with the flag', async (ctx) => {
  const t = await ctx.page
    .locator('.notice')
    .filter({ hasText: /change-of-address/i })
    .first()
    .innerText();
  ctx.assert(t.includes(ctx.original), 'previous address not shown in flag: ' + t);
});
add('the system does not send the notice itself', async (ctx) => {
  const body = await ctx.page.locator('main').innerText();
  ctx.assert(
    !/notice (was|has been|is being) sent|notice sent|sent to the client/i.test(body),
    'page says a notice was sent',
  );
  ctx.assert(
    (await ctx.page.getByRole('button', { name: /send/i }).count()) === 0,
    'a send control exists',
  );
  const { change } = await currentChange(ctx);
  ctx.assert(
    !change.history.some((e) => /notice.*sent|sent.*notice/i.test(e.action)),
    'history records a sent notice',
  );
});
add('the deny control is unavailable', async (ctx) => {
  const b = card(ctx).getByRole('button', { name: 'Deny', exact: true });
  ctx.assert((await b.count()) === 0 || (await b.isDisabled()), 'deny control is available');
});
add('a message next to the reason field asks for a reason', async (ctx) => {
  const t = await card(ctx).locator('.approval').innerText();
  ctx.assert(
    /(enter|give|provide|add)[^.]*reason/i.test(t),
    'no message asking for a reason: ' + t,
  );
});
add('the change stops waiting and is never applied', async (ctx) => {
  const { change } = await currentChange(ctx);
  ctx.assert(change.status === 'DENIED', 'status is ' + change.status);
});
add(
  'the denied change shows that it was denied, who denied it and the reason given',
  async (ctx) => {
    const t = await card(ctx).innerText();
    ctx.assert(/denied/i.test(t), 'does not show denied');
    const n = await card(ctx).locator('.notice').first().innerText();
    ctx.assert(n.includes(ROLES['Tax Operations'].name), 'denier not shown: ' + n);
    ctx.assert(n.includes(ctx.reason), 'reason not shown: ' + n);
  },
);
add('the steps are Requested, Principal approval, Tax review and In effect', async (ctx) => {
  const labels = (await card(ctx).locator('.steps .step-label').allInnerTexts()).map((s) =>
    s.trim(),
  );
  ctx.assert(
    JSON.stringify(labels) ===
      JSON.stringify(['Requested', 'Principal approval', 'Tax review', 'In effect']),
    'steps are ' + labels.join(', '),
  );
});
async function taxStep(ctx, caption) {
  const steps = card(ctx).locator('.steps li');
  const tax = steps.filter({ has: ctx.page.locator('.step-label', { hasText: /^Tax review$/ }) });
  ctx.assert(
    (await tax.getAttribute('class')).includes('is-current'),
    'Tax review is not the current step',
  );
  const cap = (await tax.locator('.step-caption').innerText()).trim();
  ctx.assert(cap === caption, `Tax review caption is '${cap}', expected '${caption}'`);
  const eff = steps.filter({ has: ctx.page.locator('.step-label', { hasText: /^In effect$/ }) });
  ctx.assert(
    (await eff.getAttribute('class')).includes('is-upcoming'),
    'In effect is not still to come',
  );
}
add("Tax review is the current step captioned 'Needs you' and In effect is still to come", (ctx) =>
  taxStep(ctx, 'Needs you'),
);
add(
  "Tax review is the current step captioned 'Waiting for approval' and In effect is still to come",
  (ctx) => taxStep(ctx, 'Waiting for approval'),
);
add("Principal approval shows the principal's name", async (ctx) => {
  const li = card(ctx)
    .locator('.steps li')
    .filter({ has: ctx.page.locator('.step-label', { hasText: /^Principal approval$/ }) });
  const t = await li.innerText();
  ctx.assert(t.includes(ROLES['Supervising Principal'].name), 'principal name missing: ' + t);
});
add(
  'the client is shown as waiting for Tax Operations instead of waiting for the principal',
  async (ctx) => {
    const t = await rowFor(ctx, ctx.clientId).locator('td').nth(4).innerText();
    ctx.assert(/tax/i.test(t), 'row does not say tax: ' + t);
    ctx.assert(!/principal/i.test(t), 'row mentions the principal: ' + t);
    const sub = await ctx.page.locator('.subtitle').innerText();
    ctx.assert(true, sub);
  },
);
add('the client is no longer reported as having a change waiting for approval', async (ctx) => {
  const t = await rowFor(ctx, ctx.clientId).locator('td').nth(4).innerText();
  ctx.assert(!/awaiting|waiting/i.test(t), 'row still reports a waiting change: ' + t);
  const note = (await stat(ctx).locator('.figure').innerText()).trim();
  ctx.assert(note === '0', 'summary still counts ' + note + ' waiting');
});
add(
  'the Address change column shows a distinguishable status for the change waiting for tax review',
  async (ctx) => {
    const tax = (await rowFor(ctx, ctx.clientId).locator('td').nth(4).innerText()).trim();
    const pr = (await rowFor(ctx, ctx.otherClientId).locator('td').nth(4).innerText()).trim();
    ctx.assert(tax !== pr, 'both rows show the same status: ' + tax);
    ctx.assert(/tax/i.test(tax), 'tax-review row does not mention tax: ' + tax);
  },
);
add("the summary's approval figure note reads 'Waiting for you'", async (ctx) => {
  const t = (await stat(ctx).locator('.stat-note').innerText()).trim();
  ctx.assert(t === 'Waiting for you', 'note reads ' + t);
});
add("the summary's approval figure note reads 'With Tax Operations'", async (ctx) => {
  const t = (await stat(ctx).locator('.stat-note').innerText()).trim();
  ctx.assert(t === 'With Tax Operations', 'note reads ' + t);
});
add(
  "the summary's approval figure note keeps its current note for a principal wait",
  async (ctx) => {
    const t = (await stat(ctx).locator('.stat-note').innerText()).trim();
    ctx.assert(t === 'With the Supervising Principal', 'note reads ' + t);
  },
);
add(
  'Tax Operations is offered as a fourth role alongside Advisor, Supervising Principal and Operations',
  async (ctx) => {
    const opts = (await ctx.page.getByLabel('Acting as').locator('option').allInnerTexts()).map(
      (s) => s.trim(),
    );
    for (const r of Object.keys(ROLES))
      ctx.assert(opts.includes(r), `${r} not offered; options: ${opts.join(', ')}`);
    ctx.assert(opts.length === 4, 'expected four roles, got ' + opts.length);
  },
);
add("the Tax Operations demo user's own name and initials are shown", async (ctx) => {
  const t = await ctx.page.locator('.topbar .user-chip').innerText();
  ctx.assert(t.includes('Taylor Brooks'), 'name missing: ' + t);
  ctx.assert(/\bTB\b/.test(t), 'initials missing: ' + t);
});
add('the actor is accepted as one of the four roles and the decision is processed', async (ctx) => {
  ctx.assert(
    ctx.resp.status === 200,
    'expected 200, got ' + ctx.resp.status + ' ' + JSON.stringify(ctx.resp.body),
  );
  const { change } = await currentChange(ctx);
  ctx.assert(change.status === 'EFFECTIVE', 'decision not processed, status ' + change.status);
});
add(
  'the new request goes to Supervising Principal approval and then to Tax Operations review',
  async (ctx) => {
    ctx.assert(ctx.resp.status === 201, 'new request refused: ' + JSON.stringify(ctx.resp.body));
    const ch = ctx.resp.body.addressChanges[0];
    ctx.assert(ch.status === 'PENDING_PRINCIPAL_APPROVAL', 'new request status ' + ch.status);
    await principalApprove(ctx, ch.id);
    const v = await view(ctx);
    ctx.assert(
      v.addressChanges.find((c) => c.id === ch.id).status === 'PENDING_TAX_REVIEW',
      'did not go to Tax Operations review',
    );
  },
);
add('the page names the change already waiting', async (ctx) => {
  const t = await ctx.page.locator('main').innerText();
  ctx.assert(
    t.includes(ctx.changeId + ' is waiting') ||
      new RegExp(`${ctx.changeId}[^\\n]*waiting`, 'i').test(t),
    'page does not name ' + ctx.changeId,
  );
});
add(
  'the locked note says another change can be requested once the waiting change is approved or denied',
  async (ctx) => {
    const t = await ctx.page.getByLabel('Change mailing address').locator('.locked').innerText();
    ctx.assert(/another change/i.test(t) && /approved or denied/i.test(t), 'locked note: ' + t);
  },
);
add('a new request for that client is refused', async (ctx) => {
  const r = await call(ctx, 'POST', `/api/clients/${ctx.clientId}/address-changes`, {
    actor: ROLES.Advisor,
    proposedAddress: OR,
  });
  ctx.assert(r.status >= 400 && r.status < 500, 'new request was not refused, status ' + r.status);
});
add('the denied change does not block a new request', async (ctx) => {
  const form = ctx.page.getByRole('region', { name: 'Change mailing address' });
  ctx.assert(
    await form.getByRole('button', { name: 'Submit address change' }).isVisible(),
    'request form is not available',
  );
  ctx.assert((await form.locator('.locked').count()) === 0, 'form is locked');
});
add(
  "the denied change stays on the page with its request, the principal's approval and its reason",
  async (ctx) => {
    const t = await card(ctx).innerText();
    ctx.assert(/requested/i.test(t), 'request missing');
    ctx.assert(t.includes(ROLES['Supervising Principal'].name), "principal's approval missing");
    ctx.assert(t.includes(ctx.reason), 'reason missing');
  },
);
add('its history entries are never changed or removed', async (ctx) => {
  const { change } = await currentChange(ctx);
  ctx.assert(JSON.stringify(change.history) === ctx.historyAfterDeny, 'history changed');
});
add(
  'the address changes only when both the Supervising Principal and Tax Operations approve',
  async (ctx) => {
    const { change, client } = await currentChange(ctx);
    ctx.assert(
      change.history.some((e) => e.role === 'SUPERVISING_PRINCIPAL' && /approved/i.test(e.action)),
      'principal approval missing',
    );
    ctx.assert(
      !change.history.some((e) => e.role === 'TAX_OPERATIONS'),
      'tax decision already present',
    );
    ctx.assert(
      change.status !== 'EFFECTIVE' && fmt(client.effectiveAddress) === ctx.original,
      'address changed without tax approval',
    );
  },
);
add(
  'the system refuses with a conflict error saying the change is not waiting for approval',
  async (ctx) => {
    ctx.assert(ctx.resp.status === 409, 'expected 409, got ' + ctx.resp.status);
    const e = ctx.resp.body && ctx.resp.body.error;
    ctx.assert(e && e.code === 'CONFLICT', 'expected CONFLICT');
    ctx.assert(/not waiting for approval/i.test(e.message), 'message: ' + e.message);
  },
);
add('nothing changes', async (ctx) => {
  ctx.assert(JSON.stringify(await view(ctx)) === ctx.snapshot, 'data changed');
});

export default entries;
