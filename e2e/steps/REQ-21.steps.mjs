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
const CLIENT_ID = 'C-1001';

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

async function getView(ctx) {
  const r = await api(ctx, 'GET', `/api/clients/${CLIENT_ID}`);
  ctx.assert(r.ok, `Could not load the client through the API: ${r.status}`);
  return r.json;
}

async function latestChange(ctx) {
  const view = await getView(ctx);
  const change = view.addressChanges[0];
  ctx.assert(change, 'The client has no address change');
  return change;
}

async function changeArticle(ctx) {
  const change = await latestChange(ctx);
  const article = ctx.page.getByRole('article', { name: `Address change ${change.id}` });
  await article.waitFor();
  return { change, article };
}

function stepItem(article, label) {
  return article
    .getByRole('list', { name: 'Progress' })
    .locator('li')
    .filter({ hasText: label })
    .first();
}

async function assertStepState(ctx, article, label, state) {
  const item = stepItem(article, label);
  await item.waitFor();
  const cls = (await item.getAttribute('class')) ?? '';
  const current = await item.getAttribute('aria-current');
  ctx.assert(
    cls.includes(`is-${state}`),
    `${label} step should be ${state}, got class "${cls}" and text "${await item.innerText()}"`,
  );
  if (state === 'current') {
    ctx.assert(current === 'step', `${label} step should be marked as the current step`);
  } else {
    ctx.assert(current === null, `${label} step should not be marked as current`);
  }
}

async function openClientListAs(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.getByRole('heading', { level: 1, name: 'Clients' }).waitFor();
  await ctx.page.locator('.summary').waitFor();
}

async function approvalSummary(ctx) {
  const summary = ctx.page.locator('.summary').first();
  await summary.waitFor();
  const item = summary
    .locator('.stat')
    .filter({ hasText: /Address changes? to approve/i })
    .first();
  await item.waitFor();
  return item;
}

async function clientRow(ctx) {
  const table = ctx.page.getByRole('table').first();
  await table.waitFor();
  const headers = await table.getByRole('columnheader').allTextContents();
  const index = headers.findIndex((h) => /^Address change$/i.test(h.trim()));
  ctx.assert(index >= 0, `Address change column not found in: ${headers.join(', ')}`);
  const row = table
    .locator('tbody tr')
    .filter({ hasText: new RegExp(CLIENT_ID.replace('-', '\\-')) })
    .first();
  await row.waitFor();
  return { table, row, index };
}

export default [
  {
    patterns: [
      'a client has an out-of-state address change awaiting Tax Operations approval after Supervising Principal approval',
    ],
    aliasOf:
      'an out-of-state address change is awaiting Tax Operations approval after Supervising Principal approval',
  },

  // ---- History -----------------------------------------------------------
  {
    patterns: ['earlier history entries remain unchanged'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      const [requested, sent] = change.history;
      ctx.assert(
        requested?.action === 'Address change requested',
        `First history entry should still be the request, got "${requested?.action}"`,
      );
      ctx.assert(
        requested.actor === change.requestedBy && requested.at === change.requestedAt,
        'The request history entry no longer matches who requested the change and when',
      );
      ctx.assert(
        requested.detail.includes(change.previousAddress.line1) &&
          requested.detail.includes(change.proposedAddress.line1),
        `The request history detail changed: ${requested.detail}`,
      );
      ctx.assert(
        sent?.action === 'Sent for approval',
        `Second history entry should still be the approval request, got "${sent?.action}"`,
      );
      ctx.assert(
        sent.role === 'SYSTEM' &&
          sent.detail.includes(change.previousAddress.state) &&
          sent.detail.includes(change.proposedAddress.state),
        `The approval-request history entry changed: ${sent?.detail}`,
      );

      const approvals = change.history
        .map((event, index) => ({ event, index }))
        .filter(({ event }) => event.action === 'Approved');
      ctx.assert(approvals.length > 0, 'No approval entries in the history');
      for (const { index } of approvals) {
        ctx.assert(index > 1, 'An approval replaced an earlier history entry');
      }
      ctx.assert(
        change.history[0] === requested && change.history[1] === sent,
        'Earlier history entries are no longer at the start of the history',
      );
    },
  },
  {
    patterns: ['the approvals appear in the order they were given'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const history = article.getByRole('region', { name: 'History' }).first();
      await history.waitFor();
      const approvals = history.locator('li').filter({ hasText: /Approved/ });
      ctx.assert(
        (await approvals.count()) === 2,
        `Expected two approvals in the history, found ${await approvals.count()}`,
      );
      const first = await approvals.nth(0).innerText();
      const second = await approvals.nth(1).innerText();
      ctx.assert(
        first.includes(USERS.SUPERVISING_PRINCIPAL.name) && /Supervising Principal/i.test(first),
        `First approval is not the Supervising Principal's: ${first}`,
      );
      ctx.assert(
        second.includes(USERS.TAX_OPERATIONS.name) && /Tax Operations/i.test(second),
        `Second approval is not the Tax Operations': ${second}`,
      );
      const firstTime = await approvals.nth(0).locator('time').getAttribute('datetime');
      const secondTime = await approvals.nth(1).locator('time').getAttribute('datetime');
      ctx.assert(
        Date.parse(firstTime) <= Date.parse(secondTime),
        `Approvals are out of time order: ${firstTime} then ${secondTime}`,
      );
    },
  },

  // ---- Client page: roles and notes -------------------------------------
  {
    patterns: [
      'the page says that Tax Operations must also approve before the new address takes effect',
    ],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const approval = article.locator('.approval').first();
      await approval.waitFor();
      const text = await approval.innerText();
      ctx.assert(
        /Tax Operations/i.test(text),
        `The page does not mention Tax Operations in the approval area: ${text}`,
      );
      ctx.assert(
        /(must|needs? to|also)[^.]*approve/i.test(text),
        `The page does not say Tax Operations must also approve: ${text}`,
      );
      ctx.assert(
        /before[^.]*(takes effect|effective)/i.test(text),
        `The page does not say the approval is needed before the address takes effect: ${text}`,
      );
    },
  },
  {
    patterns: ['the page identifies the Supervising Principal as the role awaited'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const approval = article.locator('.approval').first();
      await approval.waitFor();
      const text = await approval.innerText();
      const steps = await article.getByRole('list', { name: 'Progress' }).innerText();
      const both = `${text}\n${steps}`;
      ctx.assert(
        /waiting for (a |the )?Supervising Principal/i.test(both),
        `The page does not identify the Supervising Principal as awaited: ${both}`,
      );
    },
  },
  {
    patterns: ['the page identifies Tax Operations as the role awaited'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const approval = article.locator('.approval').first();
      await approval.waitFor();
      const text = await approval.innerText();
      const steps = await article.getByRole('list', { name: 'Progress' }).innerText();
      const both = `${text}\n${steps}`;
      ctx.assert(
        /waiting for (a |the )?Tax Operations/i.test(both),
        `The page does not identify Tax Operations as awaited: ${both}`,
      );
    },
  },

  // ---- API errors --------------------------------------------------------
  {
    patterns: ['the error names the Supervising Principal role as the role required'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      const attempt = await api(ctx, 'POST', `/api/address-changes/${change.id}/approve`, {
        actor: USERS.TAX_OPERATIONS,
      });
      ctx.assert(!attempt.ok, 'The API accepted an approval that should have been rejected');
      const message = attempt.json?.error?.message ?? '';
      ctx.assert(
        /Supervising Principal/i.test(message) && /role/i.test(message),
        `The error does not name the Supervising Principal role: ${message}`,
      );
    },
  },
  {
    patterns: ['the error names the Tax Operations role as the role required'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      const attempt = await api(ctx, 'POST', `/api/address-changes/${change.id}/approve`, {
        actor: USERS.ADVISOR,
      });
      ctx.assert(!attempt.ok, 'The API accepted an approval that should have been rejected');
      const message = attempt.json?.error?.message ?? '';
      ctx.assert(
        /Tax Operations/i.test(message) && /role/i.test(message),
        `The error does not name the Tax Operations role: ${message}`,
      );
    },
  },

  // ---- Client list -------------------------------------------------------
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => openClientListAs(ctx, 'ADVISOR'),
  },
  {
    patterns: ['the summary counts the change among the address changes to approve'],
    run: async (ctx) => {
      const item = await approvalSummary(ctx);
      const figure = Number((await item.locator('.figure').innerText()).trim());
      const list = await api(ctx, 'GET', '/api/clients');
      ctx.assert(list.ok, `Could not load the client list through the API: ${list.status}`);
      const pending = list.json.clients.filter((c) => c.pendingChangeStatus).length;
      ctx.assert(
        Number.isFinite(figure) && figure >= 1,
        `The address changes to approve figure does not count the change: ${figure}`,
      );
      ctx.assert(
        figure === pending,
        `The summary counts ${figure} changes but the API has ${pending} awaiting approval`,
      );
    },
  },
  {
    patterns: ['the summary names Tax Operations as the waiting role'],
    run: async (ctx) => {
      const item = await approvalSummary(ctx);
      const text = await item.innerText();
      ctx.assert(
        /Tax Operations/i.test(text),
        `The approval summary does not name Tax Operations: ${text}`,
      );
    },
  },
  {
    patterns: ['the summary shows the change as waiting for the acting user'],
    run: async (ctx) => {
      const item = await approvalSummary(ctx);
      const text = await item.innerText();
      ctx.assert(
        /waiting for you/i.test(text),
        `The approval summary does not show the change waiting for the acting user: ${text}`,
      );
      ctx.assert(
        /Tax Operations/i.test(text),
        `The approval summary does not show the acting Tax Operations user: ${text}`,
      );
    },
  },
  {
    patterns: [
      "the client's Address change column shows that the change is awaiting Tax Operations",
    ],
    run: async (ctx) => {
      const { row, index } = await clientRow(ctx);
      const cell = row.locator('td').nth(index);
      const text = await cell.innerText();
      ctx.assert(
        /awaiting Tax Operations/i.test(text),
        `The Address change column does not show the change awaiting Tax Operations: ${text}`,
      );
    },
  },
  {
    patterns: ['the row is marked as needing a person'],
    run: async (ctx) => {
      const { row } = await clientRow(ctx);
      const cls = (await row.getAttribute('class')) ?? '';
      ctx.assert(cls.includes('needs-person'), `The row is not marked as needing a person: ${cls}`);
      ctx.assert(
        (await row.locator('.badge-flag').count()) > 0,
        'The row has no flag badge for a person to act',
      );
    },
  },

  // ---- Client page: progress steps --------------------------------------
  {
    patterns: ['the change shows that it is awaiting Tax Operations'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const badge = article.locator('.badge').first();
      await badge.waitFor();
      const text = await badge.innerText();
      ctx.assert(
        /awaiting Tax Operations/i.test(text),
        `The change status does not show it awaiting Tax Operations: ${text}`,
      );
    },
  },
  {
    patterns: ["the Supervising Principal approval step is done with the approver's name"],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      await assertStepState(ctx, article, 'Principal approval', 'done');
      const text = await stepItem(article, 'Principal approval').innerText();
      ctx.assert(
        text.includes(USERS.SUPERVISING_PRINCIPAL.name),
        `The Supervising Principal approval step does not show the approver's name: ${text}`,
      );
    },
  },
  {
    patterns: ['the Tax Operations approval step is current'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      await assertStepState(ctx, article, 'Tax Operations approval', 'current');
      const text = await stepItem(article, 'Tax Operations approval').innerText();
      ctx.assert(
        /(waiting|needs you|awaiting)/i.test(text),
        `The Tax Operations approval step is not shown as awaiting a person: ${text}`,
      );
    },
  },
  {
    patterns: ['the in-effect step is still upcoming'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      await assertStepState(ctx, article, 'In effect', 'upcoming');
    },
  },
  {
    patterns: ['the change is shown as effective'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const badge = article.locator('.badge').first();
      await badge.waitFor();
      const text = await badge.innerText();
      ctx.assert(/effective/i.test(text), `The change is not shown as effective: ${text}`);
      const cls = (await badge.getAttribute('class')) ?? '';
      ctx.assert(cls.includes('badge-ok'), `The effective badge is not shown as complete: ${cls}`);
    },
  },
  {
    patterns: ['both approval steps are done'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      await assertStepState(ctx, article, 'Principal approval', 'done');
      await assertStepState(ctx, article, 'Tax Operations approval', 'done');
    },
  },
  {
    patterns: ["both approval steps show their approvers' names"],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const principal = await stepItem(article, 'Principal approval').innerText();
      const tax = await stepItem(article, 'Tax Operations approval').innerText();
      ctx.assert(
        principal.includes(USERS.SUPERVISING_PRINCIPAL.name),
        `The Supervising Principal approval step does not show the approver's name: ${principal}`,
      );
      ctx.assert(
        tax.includes(USERS.TAX_OPERATIONS.name),
        `The Tax Operations approval step does not show the approver's name: ${tax}`,
      );
    },
  },
  {
    patterns: ['the system confirms that the new address is effective'],
    run: async (ctx) => {
      const notices = ctx.page.getByRole('status').filter({ hasText: /effective/i });
      await notices.first().waitFor();
      const text = await notices.first().innerText();
      ctx.assert(
        /new address is effective/i.test(text),
        `The confirmation does not say the new address is effective: ${text}`,
      );
    },
  },

  // ---- Same-state address changes ---------------------------------------
  {
    patterns: ["the Advisor submits a valid new address in the client's current state"],
    run: async (ctx) => {
      const view = await getView(ctx);
      const current = view.client.effectiveAddress;
      const next = {
        line1: '10 Main Street',
        city: current.city,
        state: current.state,
        postalCode: current.postalCode === '08540' ? '08541' : '08540',
      };
      st.sameStateAddress = next;
      await ctx.page.getByLabel('Street address').fill(next.line1);
      await ctx.page.getByLabel('City').fill(next.city);
      await ctx.page.getByLabel('State').selectOption(next.state);
      await ctx.page.getByLabel('ZIP code').fill(next.postalCode);
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
      await ctx.page.locator('.notice').first().waitFor();
    },
  },
  {
    patterns: ['the change is effective immediately'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      ctx.assert(
        change.status === 'EFFECTIVE',
        `The same-state change is not effective, status is ${change.status}`,
      );
      const requested = change.history.find((e) => e.action === 'Address change requested');
      const effective = change.history.find((e) => e.action === 'Address effective');
      ctx.assert(effective, 'The history does not record the address becoming effective');
      ctx.assert(
        requested && effective.at === requested.at,
        `The change was not effective immediately (${requested?.at} then ${effective.at})`,
      );
      if (st.sameStateAddress) {
        const view = await getView(ctx);
        ctx.assert(
          JSON.stringify(view.client.effectiveAddress) === JSON.stringify(st.sameStateAddress),
          'The submitted same-state address is not the effective address',
        );
      }
    },
  },
  {
    patterns: ['no approval step is shown for the change'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const steps = article.getByRole('list', { name: 'Progress' }).first();
      await steps.waitFor();
      const text = await steps.innerText();
      ctx.assert(
        !/Principal approval/i.test(text) && !/Tax Operations approval/i.test(text),
        `An approval step is shown for a same-state change: ${text}`,
      );
    },
  },
  {
    patterns: ['no tax documents are flagged for the change'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const text = await article.innerText();
      ctx.assert(
        !/Tax documents/i.test(text),
        `Tax documents are flagged for a same-state change: ${text}`,
      );
      ctx.assert(
        (await article.locator('.docs').count()) === 0,
        'The tax documents section is shown for a same-state change',
      );
    },
  },
  {
    patterns: ["the Advisor chooses the same state as the client's current state"],
    run: async (ctx) => {
      const view = await getView(ctx);
      const state = view.client.effectiveAddress.state;
      await ctx.page.getByLabel('State').selectOption(state);
      st.sameState = state;
      const hint = ctx.page
        .getByRole('region', { name: 'Change mailing address' })
        .locator('.route-hint');
      await hint.waitFor();
      ctx.assert(
        new RegExp(`\\b${state}\\b`).test(await hint.innerText()),
        `The form does not reflect the client's current state ${state}`,
      );
    },
  },
  {
    patterns: [
      'the Advisor is told before submission that the change takes effect as soon as it is submitted',
    ],
    run: async (ctx) => {
      const hint = ctx.page
        .getByRole('region', { name: 'Change mailing address' })
        .locator('.route-hint');
      await hint.waitFor();
      const text = await hint.innerText();
      ctx.assert(
        /takes? effect as soon as/i.test(text) && /submit/i.test(text),
        `The form does not say the change takes effect as soon as it is submitted: ${text}`,
      );
    },
  },
];
