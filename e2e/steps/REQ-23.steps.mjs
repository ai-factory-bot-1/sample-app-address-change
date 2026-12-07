/* eslint-disable -- generated code */
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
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

async function historyRegion(article) {
  const history = article.getByRole('region', { name: 'History' }).first();
  await history.waitFor();
  return history;
}

function approvalEntries(history) {
  return history.locator('li').filter({ hasText: /Approved/ });
}

export default [
  // ---- Progress stages ---------------------------------------------------
  {
    patterns: ['the Tax Operations stage is not identified as awaiting approval'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      await assertStepState(ctx, article, 'Tax Operations approval', 'upcoming');
      const text = await stepItem(article, 'Tax Operations approval').innerText();
      ctx.assert(
        !/(waiting|awaiting|needs?|must approve)/i.test(text),
        `The Tax Operations stage is presented as awaiting approval: ${text}`,
      );
    },
  },
  {
    patterns: ['the Supervising Principal stage is shown as approved'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      await assertStepState(ctx, article, 'Principal approval', 'done');
      const text = await stepItem(article, 'Principal approval').innerText();
      ctx.assert(
        /approved/i.test(text),
        `The Supervising Principal stage does not say it was approved: ${text}`,
      );
      ctx.assert(
        text.includes(USERS.SUPERVISING_PRINCIPAL.name) && /Supervising Principal/i.test(text),
        `The Supervising Principal stage does not show who approved it: ${text}`,
      );
    },
  },

  // ---- Changes and lists -------------------------------------------------
  {
    patterns: ['the change card shows the change as awaiting Tax Operations approval'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const badge = article.locator('.badge').first();
      await badge.waitFor();
      const text = await badge.innerText();
      ctx.assert(
        /awaiting/i.test(text) && /Tax Operations/i.test(text),
        `The change card does not show the change awaiting Tax Operations approval: ${text}`,
      );
    },
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => openClientListAs(ctx, 'ADVISOR'),
  },
  {
    patterns: ['an Advisor opens the client list'],
    run: async (ctx) => openClientListAs(ctx, 'ADVISOR'),
  },

  // ---- History -----------------------------------------------------------
  {
    patterns: [
      'the history shows the Supervising Principal approval followed by the Tax Operations approval',
    ],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const history = await historyRegion(article);
      const approvals = approvalEntries(history);
      ctx.assert(
        (await approvals.count()) === 2,
        `Expected two approvals in the history, found ${await approvals.count()}`,
      );
      const first = await approvals.nth(0).innerText();
      const second = await approvals.nth(1).innerText();
      ctx.assert(
        first.includes(USERS.SUPERVISING_PRINCIPAL.name) && /Supervising Principal/i.test(first),
        `The first approval is not the Supervising Principal's: ${first}`,
      );
      ctx.assert(
        second.includes(USERS.TAX_OPERATIONS.name) && /Tax Operations/i.test(second),
        `The approval after it is not the Tax Operations': ${second}`,
      );
    },
  },
  {
    patterns: ['the entries recorded before the approvals are unchanged'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      const [requested, sent] = change.history;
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
        sent.role === 'SYSTEM' &&
          sent.detail.includes(change.previousAddress.state) &&
          sent.detail.includes(change.proposedAddress.state),
        `The approval-request history entry changed: ${sent?.detail}`,
      );
      ctx.assert(
        Date.parse(sent.at) >= Date.parse(requested.at),
        'The approval request is no longer recorded after the request',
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

  // ---- Waiting-role notes ------------------------------------------------
  {
    patterns: ['the page names the Supervising Principal as the role being awaited'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const approval = article.locator('.approval').first();
      await approval.waitFor();
      const text = await approval.innerText();
      ctx.assert(
        /waiting for (a |the )?Supervising Principal/i.test(text),
        `The page does not name the Supervising Principal as the role being awaited: ${text}`,
      );
    },
  },
  {
    patterns: ['the page names Tax Operations as the role being awaited'],
    run: async (ctx) => {
      const { article } = await changeArticle(ctx);
      const approval = article.locator('.approval').first();
      await approval.waitFor();
      const text = await approval.innerText();
      ctx.assert(
        /waiting for (a |the )?Tax Operations/i.test(text),
        `The page does not name Tax Operations as the role being awaited: ${text}`,
      );
    },
  },

  // ---- Advisor form and confirmation -------------------------------------
  {
    patterns: [
      'the Advisor is told that the change does not take effect until both approvals are given',
    ],
    run: async (ctx) => {
      const hint = ctx.page
        .getByRole('region', { name: 'Change mailing address' })
        .locator('.route-hint');
      await hint.waitFor();
      const text = await hint.innerText();
      ctx.assert(
        /Supervising Principal/i.test(text) && /Tax Operations/i.test(text),
        `The form does not mention both approvals: ${text}`,
      );
      ctx.assert(
        /both approvals/i.test(text),
        `The form does not say both approvals are needed: ${text}`,
      );
      ctx.assert(
        /(does not|doesn't|won't|not)[^.]*(take effect|effective)|until both approvals/i.test(text),
        `The form does not say the change takes effect only after the approvals: ${text}`,
      );
    },
  },
  {
    patterns: ['the page confirms that the new address is effective'],
    run: async (ctx) => {
      const notice = ctx.page.locator('.notice').first();
      await notice.waitFor();
      const text = await notice.innerText();
      ctx.assert(
        /(new address[^.]*effective|effective[^.]*new address)/i.test(text),
        `The page does not confirm that the new address is effective: ${text}`,
      );
    },
  },

  // ---- Summary and initial page ------------------------------------------
  {
    patterns: ['the summary names Tax Operations as the role whose approval is awaited'],
    run: async (ctx) => {
      const item = await approvalSummary(ctx);
      const note = item.locator('.stat-note');
      await note.waitFor();
      const text = await note.innerText();
      ctx.assert(
        /Tax Operations/i.test(text),
        `The approval summary does not name Tax Operations as the role awaited: ${text}`,
      );
    },
  },
  {
    patterns: ['the app is open on any page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByRole('heading', { level: 1, name: 'Clients' }).waitFor();
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },

  // ---- Same-state changes ------------------------------------------------
  {
    patterns: ["the Advisor submits a valid address in the client's current state"],
    run: async (ctx) => {
      const view = await getView(ctx);
      const current = view.client.effectiveAddress;
      const next = {
        line1: current.line1 === '10 Main Street' ? '12 Main Street' : '10 Main Street',
        city: current.city,
        state: current.state,
        postalCode: current.postalCode,
      };
      st.submittedAddress = next;
      await ctx.page.getByLabel('Street address').fill(next.line1);
      await ctx.page.getByLabel('City').fill(next.city);
      await ctx.page.getByLabel('State').selectOption(next.state);
      await ctx.page.getByLabel('ZIP code').fill(next.postalCode);
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
      await ctx.page.locator('.notice').first().waitFor();
    },
  },
  {
    patterns: ['no approval is required'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      ctx.assert(
        change.status === 'EFFECTIVE',
        `The change is not effective without approval, status is ${change.status}`,
      );
      const approvals = change.history.filter((event) => event.action === 'Approved');
      ctx.assert(
        approvals.length === 0,
        `The change needed approval: ${approvals.map((event) => event.actor).join(', ')}`,
      );
      const { article } = await changeArticle(ctx);
      const steps = article.getByRole('list', { name: 'Progress' }).first();
      await steps.waitFor();
      const text = await steps.innerText();
      ctx.assert(
        !/Principal approval/i.test(text) && !/Tax Operations approval/i.test(text),
        `An approval stage is shown for a change that needed no approval: ${text}`,
      );
    },
  },
  {
    patterns: ['no tax documents are flagged'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      ctx.assert(
        Array.isArray(change.flaggedDocuments) && change.flaggedDocuments.length === 0,
        `Tax documents are flagged for the change: ${JSON.stringify(change.flaggedDocuments)}`,
      );
      const { article } = await changeArticle(ctx);
      ctx.assert(
        (await article.locator('.docs').count()) === 0,
        'The tax documents section is shown for a change that should not flag any',
      );
      const text = await article.innerText();
      ctx.assert(
        !/Tax documents/i.test(text),
        `Tax documents are mentioned for the change: ${text}`,
      );
    },
  },
];
