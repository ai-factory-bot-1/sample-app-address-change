/* eslint-disable -- generated code */
const ROLES = { ADVISOR: 'Advisor', SP: 'Supervising Principal', OPS: 'Operations' };
const ACTORS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SP: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPS: { name: 'Sam Rivera', role: 'OPERATIONS' },
};
const digits = (s) => String(s ?? '').replace(/\D/g, '');
const STATE = new WeakMap();
const st = (ctx) => {
  if (!STATE.has(ctx.page)) STATE.set(ctx.page, { id: 'C-1001', role: 'ADVISOR' });
  return STATE.get(ctx.page);
};

async function open(ctx, id, role = 'ADVISOR') {
  const s = st(ctx);
  s.id = id;
  s.role = role;
  await ctx.page.goto(ctx.baseUrl + '/clients/' + id);
  await ctx.page.locator('#acting-as').selectOption({ label: ROLES[role] });
  await ctx.page.getByRole('heading', { level: 1 }).waitFor();
}
async function reopen(ctx) {
  const s = st(ctx);
  await open(ctx, s.id, s.role);
}
async function post(ctx, path, body) {
  return ctx.page.request.post(ctx.baseUrl + '/api' + path, { data: body });
}
async function view(ctx, id) {
  const r = await ctx.page.request.get(ctx.baseUrl + '/api/clients/' + (id ?? st(ctx).id));
  return r.json();
}
async function apiAs(ctx, id, path, body, who = 'ADVISOR') {
  const r = await post(ctx, `/clients/${id}${path}`, { actor: ACTORS[who], ...body });
  ctx.assert(r.ok(), `API setup ${path} failed with ${r.status()}`);
}
const phoneInput = (ctx) => ctx.page.locator('#client-phone-input');
const dialog = (ctx) => ctx.page.getByRole('alertdialog');
const shownPhone = (ctx) => ctx.page.getByTestId('client-phone');

async function enterPhone(ctx, value) {
  await phoneInput(ctx).fill(value);
  st(ctx).typed = value;
}
async function submitPhone(ctx) {
  await ctx.page.getByRole('button', { name: /^(Add|Change) phone number$/ }).click();
}
async function savePhoneViaUi(ctx, value) {
  await enterPhone(ctx, value);
  await submitPhone(ctx);
  await dialog(ctx).getByRole('button', { name: 'Confirm change' }).click();
  await ctx.page
    .getByTestId('client-phone')
    .filter({ hasText: digits(value).slice(-4) })
    .waitFor();
}
async function addNoteViaUi(ctx, text) {
  await ctx.page.locator('#client-note').fill(text);
  await ctx.page.getByRole('button', { name: 'Add note' }).click();
  await dialog(ctx).getByRole('button', { name: 'Confirm note' }).click();
  await ctx.page.getByLabel('Notes', { exact: true }).getByText(text).waitFor();
}
async function removePhoneViaUi(ctx) {
  await ctx.page.getByRole('button', { name: 'Remove phone number' }).click();
  await dialog(ctx).getByRole('button', { name: 'Confirm removal' }).click();
  await ctx.page.getByTestId('client-phone').filter({ hasText: 'No phone number' }).waitFor();
}
async function clientsList(ctx) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.getByPlaceholder('Search by name, ID, phone or city').waitFor();
}
const filter = (ctx) => ctx.page.getByPlaceholder('Search by name, ID, phone or city');
const rowOf = (ctx, name) => ctx.page.getByRole('row').filter({ hasText: name });

async function noEditControls(ctx) {
  const r = await view(ctx);
  ctx.assert(r.contactEvents.length > 0, 'There are no contact history entries');
  await reopen(ctx);
  for (const label of ['Notes', 'Contact details history']) {
    const sec = ctx.page.getByLabel(label, { exact: true });
    ctx.assert((await sec.getByRole('button').count()) === 0, `${label} has buttons`);
    ctx.assert((await sec.locator('input, textarea, select').count()) === 0, `${label} has inputs`);
  }
  for (const method of ['put', 'patch', 'delete']) {
    const res = await ctx.page.request[method](ctx.baseUrl + `/api/clients/${st(ctx).id}/notes`, {
      data: { actor: ACTORS.ADVISOR, text: 'x' },
    });
    ctx.assert(!res.ok(), `${method} on notes was accepted`);
  }
}

export default [
  // ---- Givens: clients
  {
    patterns: [
      'a client with no phone number on record',
      'an Advisor is adding a phone number on the client page',
    ],
    run: async (ctx) => open(ctx, 'C-1003'),
  },
  {
    patterns: [
      'a client with a phone number on record',
      'a client with a phone number and an email on record',
      'an Advisor has entered a new phone number on the client page',
      'a client with a phone number on record and an Advisor on the client page',
      'an Advisor on a client page',
      'an Advisor has entered a note on the client page',
    ],
    run: async (ctx, ...args) => {
      await open(ctx, 'C-1001');
    },
  },
  {
    patterns: ['a Supervising Principal opens a client page'],
    run: async (ctx) => open(ctx, 'C-1001', 'SP'),
  },
  {
    patterns: [
      'a client with a preferred way to be reached on record',
      'a client with a phone number and a preferred way to be reached',
      'a client whose preferred way to be reached is phone',
    ],
    run: async (ctx) => {
      await open(ctx, 'C-1002');
    },
  },
  // ---- T01 / T02
  {
    patterns: ['an Advisor adds a phone number from the client page'],
    run: async (ctx) => {
      st(ctx).newPhone = '(415) 555 0199';
      await savePhoneViaUi(ctx, st(ctx).newPhone);
    },
  },
  {
    patterns: ['an Advisor changes the phone number to a different number from the client page'],
    run: async (ctx) => {
      st(ctx).newPhone = '(415) 555 0177';
      await savePhoneViaUi(ctx, st(ctx).newPhone);
    },
  },
  {
    patterns: [
      'the phone number is saved for that client',
      'the new phone number is saved for that client',
    ],
    run: async (ctx) => {
      const r = await view(ctx);
      ctx.assert(
        digits(r.client.phone) === digits(st(ctx).newPhone),
        `Saved phone is ${r.client.phone}`,
      );
      await reopen(ctx);
      const text = await shownPhone(ctx).innerText();
      ctx.assert(digits(text) === digits(st(ctx).newPhone), `Client page shows ${text}`);
    },
  },
  // ---- T03 / T04
  {
    patterns: ['the Advisor enters a number that does not have ten digits including an area code'],
    run: async (ctx) => {
      await enterPhone(ctx, '555 0199');
      await submitPhone(ctx);
    },
  },
  {
    patterns: ['an Advisor enters the phone number already on record'],
    run: async (ctx) => {
      const r = await view(ctx);
      await enterPhone(ctx, digits(r.client.phone));
      await submitPhone(ctx);
    },
  },
  {
    patterns: ['the phone number change is refused with a message beside the field'],
    run: async (ctx) => {
      const err = ctx.page.locator('#client-phone-input-error');
      await err.waitFor({ timeout: 3000 }).catch(() => {});
      ctx.assert(await err.isVisible(), 'No message beside the phone field');
      ctx.assert(
        (await err.innerText()).trim().length > 0,
        'Message beside the phone field is empty',
      );
      ctx.assert((await dialog(ctx).count()) === 0, 'A confirmation was offered');
    },
  },
  {
    patterns: [
      "the change is refused with a message beside the field saying it is already the client's phone number",
    ],
    run: async (ctx) => {
      const err = ctx.page.locator('#client-phone-input-error');
      await err.waitFor({ timeout: 3000 }).catch(() => {});
      ctx.assert(await err.isVisible(), 'No message beside the phone field');
      const t = (await err.innerText()).toLowerCase();
      ctx.assert(t.includes('already') && t.includes('phone'), `Message was: ${t}`);
    },
  },
  {
    patterns: ['the typed number stays in the field'],
    run: async (ctx) => {
      ctx.assert(
        (await phoneInput(ctx).inputValue()) === st(ctx).typed,
        'Typed number is not in the field',
      );
    },
  },
  // ---- T05
  {
    patterns: ['the Advisor goes to save the change'],
    run: async (ctx) => {
      await enterPhone(ctx, '(415) 555 0166');
      await submitPhone(ctx);
    },
  },
  {
    patterns: ['the system asks the Advisor to confirm before saving'],
    run: async (ctx) => {
      await dialog(ctx)
        .waitFor({ timeout: 3000 })
        .catch(() => {});
      ctx.assert(await dialog(ctx).isVisible(), 'No confirmation is shown');
      const r = await view(ctx);
      if (st(ctx).typed)
        ctx.assert(
          digits(r.client.phone) !== digits(st(ctx).typed),
          'It was saved without confirming',
        );
      if (st(ctx).noteText)
        ctx.assert(r.contactEvents.length === 0, 'It was saved without confirming');
    },
  },
  {
    patterns: ['the confirmation shows the number the change takes from and to'],
    run: async (ctx) => {
      const t = digits(await dialog(ctx).innerText());
      ctx.assert(t.includes('2015550123'), 'Old number missing from confirmation');
      ctx.assert(t.includes(digits(st(ctx).typed)), 'New number missing from confirmation');
    },
  },
  {
    patterns: ['the confirmation says the old number cannot be recovered afterwards'],
    run: async (ctx) => {
      const t = (await dialog(ctx).innerText()).toLowerCase();
      ctx.assert(
        /cannot be (recovered|restored|undone)|not be recovered/.test(t),
        `Confirmation: ${t}`,
      );
    },
  },
  // ---- T06
  {
    patterns: ['the client page is shown'],
    run: async (ctx) => reopen(ctx),
  },
  {
    patterns: ['the phone number form is locked with a note to switch to Advisor in the top bar'],
    run: async (ctx) => {
      const sec = ctx.page.getByLabel('Phone number', { exact: true });
      ctx.assert((await sec.locator('input').count()) === 0, 'Phone input is still available');
      ctx.assert(
        (await sec.getByRole('button', { name: /phone number/i }).count()) === 0,
        'Phone buttons are available',
      );
      const t = (await sec.innerText()).toLowerCase();
      ctx.assert(t.includes('advisor') && t.includes('top bar'), `Note was: ${t}`);
    },
  },
  // ---- T07-T09
  {
    patterns: ['an actor who is not an Advisor sends a phone number change with invalid input'],
    run: async (ctx) => {
      st(ctx).res = await post(ctx, '/clients/C-1001/phone', { actor: ACTORS.OPS, phone: '12' });
    },
  },
  {
    patterns: [
      'an actor who is not an Advisor sends a preferred contact change with invalid input',
    ],
    run: async (ctx) => {
      st(ctx).res = await post(ctx, '/clients/C-1001/preferred-contact', {
        actor: ACTORS.SP,
        preferredContact: 'FAX',
      });
    },
  },
  {
    patterns: ['an actor who is not an Advisor sends a note with invalid input'],
    run: async (ctx) => {
      st(ctx).res = await post(ctx, '/clients/C-1001/notes', { actor: ACTORS.OPS, text: '   ' });
    },
  },
  { patterns: ['the request is handled'], run: async () => {} },
  {
    patterns: ['the API refuses it with 403'],
    run: async (ctx) => {
      ctx.assert(st(ctx).res.status() === 403, `Status was ${st(ctx).res.status()}`);
    },
  },
  {
    patterns: ['the role is checked before the input is validated'],
    run: async (ctx) => {
      ctx.assert(st(ctx).res.status() === 403, `Status was ${st(ctx).res.status()}, not 403`);
      const body = JSON.stringify(
        await st(ctx)
          .res.json()
          .catch(() => ({})),
      );
      ctx.assert(!/"fields":\{"/.test(body), 'Response carries field validation errors');
    },
  },
  // ---- T10
  {
    patterns: ['an Advisor saves a new phone number for a client'],
    run: async (ctx) => {
      await open(ctx, 'C-1003');
      st(ctx).newPhone = '(415) 555 0155';
      await savePhoneViaUi(ctx, st(ctx).newPhone);
    },
  },
  {
    patterns: ["an Advisor changes a client's phone number"],
    run: async (ctx) => {
      await open(ctx, 'C-1001');
      st(ctx).newPhone = '(415) 555 0144';
      await savePhoneViaUi(ctx, st(ctx).newPhone);
      st(ctx).kind = 'PHONE';
    },
  },
  {
    patterns: ['the change is saved', 'the note is saved', 'the removal is saved'],
    run: async (ctx) => {
      const r = await view(ctx);
      ctx.assert(r.contactEvents.length > 0, 'Nothing was recorded');
    },
  },
  {
    patterns: [
      'the change takes effect at once with no approval',
      'the removal takes effect at once with no approval',
      'the note takes effect at once with no approval',
    ],
    run: async (ctx) => {
      const r = await view(ctx);
      ctx.assert(r.contactEvents.length > 0, 'No change recorded');
      ctx.assert(
        !r.addressChanges.some(
          (c) =>
            c.status &&
            /PENDING|WAITING/i.test(c.status) &&
            c.clientId === st(ctx).id &&
            c.createdAfterSeed,
        ),
        'Change waits',
      );
      await reopen(ctx);
      const body = (await ctx.page.locator('body').innerText()).toLowerCase();
      ctx.assert(
        !/waiting for approval|pending approval|awaiting approval/.test(
          body.replace(/address change[^.]*waiting for approval/g, ''),
        ) || r.addressChanges.length > 0,
        'Page mentions approval',
      );
      if (st(ctx).newPhone) {
        const t = await shownPhone(ctx).innerText();
        ctx.assert(digits(t) === digits(st(ctx).newPhone), `Client page shows ${t}`);
      }
      if (st(ctx).kind === 'PREFERRED') {
        const t = await ctx.page.getByTestId('client-preferred').innerText();
        ctx.assert(/email/i.test(t), `Preferred contact shows ${t}`);
      }
      if (st(ctx).noteText) {
        await ctx.page
          .getByLabel('Notes', { exact: true })
          .getByText(st(ctx).noteText)
          .waitFor({ timeout: 3000 });
      }
      if (st(ctx).removed) {
        ctx.assert(/no phone/i.test(await shownPhone(ctx).innerText()), 'Phone still shown');
      }
    },
  },
  {
    patterns: ['the full number shows on the client page'],
    run: async (ctx) => {
      const t = await shownPhone(ctx).innerText();
      ctx.assert(
        digits(t) === digits(st(ctx).newPhone) && digits(t).length === 10,
        `Client page shows ${t}`,
      );
    },
  },
  {
    patterns: ['the full number shows in the client list'],
    run: async (ctx) => {
      await clientsList(ctx);
      const row = rowOf(ctx, 'Daniel Kim');
      ctx.assert(
        digits(await row.innerText()).includes(digits(st(ctx).newPhone)),
        'List row lacks the full number',
      );
    },
  },
  // ---- T11
  {
    patterns: ['the contact details history is read'],
    run: async (ctx) => reopen(ctx),
  },
  {
    patterns: ['the record shows who made it, when, the old value and the new value'],
    run: async (ctx) => {
      const r = await view(ctx);
      const e = r.contactEvents[0];
      ctx.assert(e, 'No history entry');
      ctx.assert(e.actor && e.role && e.at, 'Entry lacks who or when');
      ctx.assert('from' in e && 'to' in e, 'Entry lacks old and new value');
      await reopen(ctx);
      const sec = ctx.page.getByLabel('Contact details history', { exact: true });
      const t = await sec.innerText();
      ctx.assert(t.includes(e.actor), 'History does not show who');
      ctx.assert(/\d{4}|\d{1,2}:\d\d/.test(t), 'History does not show when');
    },
  },
  {
    patterns: [
      'the record cannot be edited or removed afterwards',
      'the entries cannot be edited or removed by anyone',
    ],
    run: async (ctx) => noEditControls(ctx),
  },
  // ---- T12
  {
    patterns: ['the Advisor goes to remove the phone number'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: 'Remove phone number' }).click();
    },
  },
  {
    patterns: ['the system asks for confirmation naming the number'],
    run: async (ctx) => {
      await dialog(ctx)
        .waitFor({ timeout: 3000 })
        .catch(() => {});
      ctx.assert(await dialog(ctx).isVisible(), 'No confirmation is shown');
      ctx.assert(
        digits(await dialog(ctx).innerText()).includes('2015550123'),
        'Confirmation does not name the number',
      );
    },
  },
  {
    patterns: ['the confirmation says the client will have no phone number afterwards'],
    run: async (ctx) => {
      const t = (await dialog(ctx).innerText()).toLowerCase();
      ctx.assert(/no phone number/.test(t), `Confirmation: ${t}`);
    },
  },
  {
    patterns: ['the confirmation says this cannot be undone'],
    run: async (ctx) => {
      ctx.assert(
        /cannot be undone/i.test(await dialog(ctx).innerText()),
        'Does not say it cannot be undone',
      );
    },
  },
  // ---- T13 / T14
  {
    patterns: ["an Advisor removes a client's phone number"],
    run: async (ctx) => {
      await open(ctx, 'C-1001');
      st(ctx).oldPhone = '(201) 555 0123';
      await removePhoneViaUi(ctx);
      st(ctx).removed = true;
    },
  },
  {
    patterns: ["an Advisor removes the client's phone number"],
    run: async (ctx) => {
      await removePhoneViaUi(ctx);
    },
  },
  {
    patterns: ['the client page shows no phone number'],
    run: async (ctx) => {
      await reopen(ctx);
      ctx.assert(/no phone/i.test(await shownPhone(ctx).innerText()), 'Phone still shown');
    },
  },
  {
    patterns: ['the client list no longer finds the client by that number'],
    run: async (ctx) => {
      await clientsList(ctx);
      await filter(ctx).fill('2015550123');
      ctx.assert(
        (await rowOf(ctx, 'Jordan Lee').count()) === 0,
        'Client still found by the old number',
      );
    },
  },
  {
    patterns: ['the preferred way to be reached is cleared to not set'],
    run: async (ctx) => {
      const r = await view(ctx);
      ctx.assert(!r.client.preferredContact, `Preferred is ${r.client.preferredContact}`);
    },
  },
  {
    patterns: ['the client page says so'],
    run: async (ctx) => {
      await reopen(ctx);
      const t = await ctx.page.getByTestId('client-preferred').innerText();
      ctx.assert(/not set/i.test(t), `Page shows ${t}`);
    },
  },
  // ---- T15 / T16
  {
    patterns: [
      'an Advisor chooses email as the preferred way to be reached',
      "an Advisor changes a client's preferred way to be reached",
    ],
    run: async (ctx) => {
      await open(ctx, 'C-1001');
      await ctx.page.locator('#preferred-contact').selectOption({ label: 'Email' });
      await ctx.page.getByRole('button', { name: 'Save preferred contact' }).click();
      await ctx.page.getByTestId('client-preferred').filter({ hasText: 'Email' }).waitFor();
      st(ctx).kind = 'PREFERRED';
    },
  },
  {
    patterns: ['the choice is saved with no address typed'],
    run: async (ctx) => {
      const r = await view(ctx);
      ctx.assert(
        r.client.preferredContact === 'EMAIL',
        `Preferred is ${r.client.preferredContact}`,
      );
      ctx.assert(
        (await ctx.page
          .getByLabel('Preferred contact', { exact: true })
          .locator('input[type=email], input[type=text]')
          .count()) === 0,
        'An address field is shown',
      );
    },
  },
  {
    patterns: ['the Advisor can later change the choice to phone or post'],
    run: async (ctx) => {
      const opts = await ctx.page.locator('#preferred-contact option').allInnerTexts();
      ctx.assert(
        opts.some((o) => /phone/i.test(o)) && opts.some((o) => /post/i.test(o)),
        `Options: ${opts}`,
      );
      await ctx.page.locator('#preferred-contact').selectOption({ label: 'Post' });
      await ctx.page.getByRole('button', { name: 'Save preferred contact' }).click();
      await ctx.page
        .getByTestId('client-preferred')
        .filter({ hasText: 'Post' })
        .waitFor({ timeout: 3000 });
    },
  },
  {
    patterns: ['an Advisor views the preferred way to be reached choices on the client page'],
    run: async (ctx) => {
      await ctx.page.locator('#preferred-contact').waitFor();
    },
  },
  {
    patterns: ['phone is not offered'],
    run: async (ctx) => {
      const opts = await ctx.page.locator('#preferred-contact option').allInnerTexts();
      ctx.assert(!opts.some((o) => /phone/i.test(o)), `Options: ${opts}`);
    },
  },
  {
    patterns: ['email and post are offered'],
    run: async (ctx) => {
      const opts = await ctx.page.locator('#preferred-contact option').allInnerTexts();
      ctx.assert(
        opts.some((o) => /email/i.test(o)) && opts.some((o) => /post/i.test(o)),
        `Options: ${opts}`,
      );
    },
  },
  // ---- T17
  {
    patterns: ['an Operations user opens the client page'],
    run: async (ctx) => open(ctx, 'C-1002', 'OPS'),
  },
  {
    patterns: ['the Operations user can read the preferred way to be reached on the client page'],
    run: async (ctx) => {
      const t = await ctx.page.getByTestId('client-preferred').innerText();
      ctx.assert(/phone/i.test(t), `Page shows ${t}`);
    },
  },
  {
    patterns: ['the Operations user cannot change it'],
    run: async (ctx) => {
      ctx.assert(
        (await ctx.page.locator('#preferred-contact').count()) === 0,
        'Preferred contact select is available',
      );
      ctx.assert(
        (await ctx.page.getByRole('button', { name: /save preferred contact/i }).count()) === 0,
        'Save button is available',
      );
      const res = await post(ctx, '/clients/C-1002/preferred-contact', {
        actor: ACTORS.OPS,
        preferredContact: 'POST',
      });
      ctx.assert(res.status() === 403, `API status ${res.status()}`);
    },
  },
  // ---- T18
  {
    patterns: ['nothing is sent to the client'],
    run: async (ctx) => {
      const sent = [];
      ctx.page.on('request', (rq) => sent.push(rq.url()));
      const r = await view(ctx);
      ctx.assert(
        r.contactEvents.every((e) => ['PHONE', 'PREFERRED', 'NOTE'].includes(e.kind)),
        'Unexpected record kind',
      );
      ctx.assert(
        !/sent to the client|email sent|we have sent/i.test(
          await ctx.page.locator('body').innerText(),
        ),
        'Page says something was sent',
      );
      const hasSend = await ctx.page.getByRole('button', { name: /send|notify/i }).count();
      ctx.assert(hasSend === 0, 'A send control is shown');
    },
  },
  // ---- T19-T21
  {
    patterns: ['the Advisor adds a short note'],
    run: async (ctx) => {
      st(ctx).noteText = 'Called the client about the statement.';
      await addNoteViaUi(ctx, st(ctx).noteText);
    },
  },
  {
    patterns: ['the note is saved for that client'],
    run: async (ctx) => {
      const r = await view(ctx);
      ctx.assert(
        r.contactEvents.some((e) => e.kind === 'NOTE' && e.text === st(ctx).noteText),
        'Note not saved',
      );
      await reopen(ctx);
      await ctx.page
        .getByLabel('Notes', { exact: true })
        .getByText(st(ctx).noteText)
        .waitFor({ timeout: 3000 });
    },
  },
  {
    patterns: ['the Advisor tries to add an empty note'],
    run: async (ctx) => {
      await ctx.page.locator('#client-note').fill('');
      await ctx.page.getByRole('button', { name: 'Add note' }).click();
    },
  },
  {
    patterns: ['the note is refused with a message beside the field'],
    run: async (ctx) => {
      const err = ctx.page.locator('#client-note-error');
      await err.waitFor({ timeout: 3000 }).catch(() => {});
      ctx.assert(await err.isVisible(), 'No message beside the note field');
      const r = await view(ctx);
      ctx.assert(r.contactEvents.length === 0, 'An empty note was saved');
    },
  },
  {
    patterns: ['the Advisor goes to save the note'],
    run: async (ctx) => {
      st(ctx).noteText = 'Client prefers morning calls.';
      await ctx.page.locator('#client-note').fill(st(ctx).noteText);
      await ctx.page.getByRole('button', { name: 'Add note' }).click();
    },
  },
  {
    patterns: ['the confirmation says the note cannot be edited or removed once added'],
    run: async (ctx) => {
      const t = (await dialog(ctx).innerText()).toLowerCase();
      ctx.assert(/cannot be edited/.test(t) && /removed/.test(t), `Confirmation: ${t}`);
    },
  },
  // ---- T22
  {
    patterns: ['a client with several notes'],
    run: async (ctx) => {
      st(ctx).id = 'C-1001';
      for (const text of ['First note', 'Second note', 'Third note']) {
        await apiAs(ctx, 'C-1001', '/notes', { text });
      }
    },
  },
  {
    patterns: ['a Supervising Principal opens the client page'],
    run: async (ctx) => open(ctx, 'C-1001', 'SP'),
  },
  {
    patterns: ['the notes show newest first'],
    run: async (ctx) => {
      const items = await ctx.page
        .getByLabel('Notes', { exact: true })
        .locator('li')
        .allInnerTexts();
      const idx = ['Third note', 'Second note', 'First note'].map((n) =>
        items.findIndex((i) => i.includes(n)),
      );
      ctx.assert(
        idx.every((i) => i >= 0) && idx[0] < idx[1] && idx[1] < idx[2],
        `Order: ${items.join(' | ')}`,
      );
    },
  },
  {
    patterns: ['each note shows who added it and when'],
    run: async (ctx) => {
      const items = await ctx.page
        .getByLabel('Notes', { exact: true })
        .locator('li')
        .allInnerTexts();
      ctx.assert(
        items.length > 0 &&
          items.every((i) => i.includes('Alex Morgan') && /\d{4}|\d:\d\d/.test(i)),
        `Notes: ${items.join(' | ')}`,
      );
    },
  },
  {
    patterns: ['the Supervising Principal can read them'],
    run: async (ctx) => {
      ctx.assert(
        await ctx.page.getByLabel('Notes', { exact: true }).getByText('Third note').isVisible(),
        'Notes not readable',
      );
    },
  },
  // ---- T23
  {
    patterns: ['an Advisor adds a note to a client'],
    run: async (ctx) => {
      await open(ctx, 'C-1001');
      st(ctx).noteText = 'Reviewed the account today.';
      await addNoteViaUi(ctx, st(ctx).noteText);
    },
  },
  {
    patterns: ['the record shows who added it, when, and its text'],
    run: async (ctx) => {
      const r = await view(ctx);
      const e = r.contactEvents.find((x) => x.kind === 'NOTE');
      ctx.assert(
        e && e.actor && e.at && e.text === st(ctx).noteText,
        'Record lacks who, when or text',
      );
      await reopen(ctx);
      const t = await ctx.page.getByLabel('Notes', { exact: true }).innerText();
      ctx.assert(t.includes(e.actor) && t.includes(e.text), 'Notes do not show who and text');
    },
  },
  // ---- T24
  {
    patterns: ['any role opens the client page'],
    run: async (ctx) => open(ctx, 'C-1002', 'OPS'),
  },
  {
    patterns: ['the client page shows the phone number in full'],
    run: async (ctx) => {
      const t = await shownPhone(ctx).innerText();
      ctx.assert(digits(t) === '2125550188', `Page shows ${t}`);
    },
  },
  {
    patterns: ['the client page shows the preferred way to be reached'],
    run: async (ctx) => {
      const t = await ctx.page.getByTestId('client-preferred').innerText();
      ctx.assert(/phone/i.test(t), `Page shows ${t}`);
    },
  },
  // ---- T25-T29
  {
    patterns: ['a client with changes to phone number, preferred way to be reached and notes'],
    run: async (ctx) => {
      st(ctx).id = 'C-1001';
      await apiAs(ctx, 'C-1001', '/phone', { phone: '(415) 555 0111' });
      await apiAs(ctx, 'C-1001', '/preferred-contact', { preferredContact: 'POST' });
      await apiAs(ctx, 'C-1001', '/notes', { text: 'Latest note here' });
    },
  },
  {
    patterns: ['the contact details history shows every change newest first'],
    run: async (ctx) => {
      const items = await ctx.page
        .getByLabel('Contact details history', { exact: true })
        .locator('li')
        .allInnerTexts();
      ctx.assert(items.length === 3, `Entries: ${items.length}`);
      ctx.assert(
        /Latest note here/.test(items[0]) && /post/i.test(items[1]) && /415/.test(items[2]),
        `Order: ${items.join(' | ')}`,
      );
    },
  },
  {
    patterns: ['each entry shows who made it and their role and when it happened'],
    run: async (ctx) => {
      const items = await ctx.page
        .getByLabel('Contact details history', { exact: true })
        .locator('li')
        .allInnerTexts();
      ctx.assert(
        items.length > 0 &&
          items.every(
            (i) => i.includes('Alex Morgan') && i.includes('Advisor') && /\d{4}|\d:\d\d/.test(i),
          ),
        `Entries: ${items.join(' | ')}`,
      );
    },
  },
  {
    patterns: ['each entry shows what changed from and to, or the text of an added note'],
    run: async (ctx) => {
      const items = await ctx.page
        .getByLabel('Contact details history', { exact: true })
        .locator('li')
        .allInnerTexts();
      ctx.assert(items.length === 3, `Entries: ${items.length}`);
      ctx.assert(items[0].includes('Latest note here'), 'Note text missing');
      ctx.assert(
        /from/i.test(items[1]) && /post/i.test(items[1]),
        'Preferred change lacks from/to',
      );
      ctx.assert(
        /from/i.test(items[2]) &&
          digits(items[2]).includes('2015550123') &&
          digits(items[2]).includes('4155550111'),
        'Phone change lacks from/to',
      );
    },
  },
  {
    patterns: ['a client whose phone number was removed'],
    run: async (ctx) => {
      st(ctx).id = 'C-1001';
      await apiAs(ctx, 'C-1001', '/phone/remove', {});
    },
  },
  {
    patterns: ['the removal entry shows the old number'],
    run: async (ctx) => {
      const t = await ctx.page
        .getByLabel('Contact details history', { exact: true })
        .locator('li')
        .first()
        .innerText();
      ctx.assert(digits(t).includes('2015550123'), `Entry: ${t}`);
    },
  },
  {
    patterns: ['the removal entry shows that no number is on record now'],
    run: async (ctx) => {
      const t = await ctx.page
        .getByLabel('Contact details history', { exact: true })
        .locator('li')
        .first()
        .innerText();
      ctx.assert(/no phone number|no number/i.test(t), `Entry: ${t}`);
    },
  },
  {
    patterns: ['a client with entries in the contact details history'],
    run: async (ctx) => {
      st(ctx).id = 'C-1001';
      await apiAs(ctx, 'C-1001', '/notes', { text: 'A history note' });
    },
  },
  {
    patterns: ['an Advisor views the history'],
    run: async (ctx) => open(ctx, 'C-1001', 'ADVISOR'),
  },
  {
    patterns: ['every role can read the history without needing a role'],
    run: async (ctx) => {
      for (const role of ['SP', 'OPS']) {
        await open(ctx, 'C-1001', role);
        const t = await ctx.page.getByLabel('Contact details history', { exact: true }).innerText();
        ctx.assert(t.includes('A history note'), `${role} cannot read the history`);
      }
      const r = await ctx.page.request.get(ctx.baseUrl + '/api/clients/C-1001');
      ctx.assert(r.ok(), 'History API needs a role');
    },
  },
  {
    patterns: ['a client with no contact detail changes'],
    run: async (ctx) => {
      st(ctx).id = 'C-1004';
    },
  },
  {
    patterns: ['the contact details history section says nothing has changed'],
    run: async (ctx) => {
      const t = await ctx.page.getByLabel('Contact details history', { exact: true }).innerText();
      ctx.assert(/nothing has changed/i.test(t), `Section: ${t}`);
    },
  },
  {
    patterns: ['a client with both contact detail changes and address changes'],
    run: async (ctx) => {
      st(ctx).id = 'C-1002';
      await apiAs(ctx, 'C-1002', '/notes', { text: 'Contact note' });
    },
  },
  {
    patterns: ['the contact details history is a separate section from the address change history'],
    run: async (ctx) => {
      const c = ctx.page.getByLabel('Contact details history', { exact: true });
      const a = ctx.page.getByLabel('Address changes', { exact: true });
      ctx.assert((await c.count()) === 1 && (await a.count()) === 1, 'A section is missing');
      ctx.assert(
        (await a.getByText('Contact note').count()) === 0,
        'Contact entries are in address history',
      );
      ctx.assert(
        (await c.getByText(/Address change AC-1/).count()) === 0,
        'Address entries are in contact history',
      );
    },
  },
  {
    patterns: ['the address change history keeps its current behavior'],
    run: async (ctx) => {
      const a = ctx.page.getByLabel('Address changes', { exact: true });
      ctx.assert((await a.getByText(/AC-1/).count()) > 0, 'Address change AC-1 is not listed');
    },
  },
  // ---- T30-T33
  {
    patterns: [
      'the client list is shown with a client who has a phone number',
      'the client list is shown',
      'the client list is shown with a client who has no phone number',
    ],
    run: async (ctx) => clientsList(ctx),
  },
  {
    patterns: ['an Advisor types part of the phone number in the filter'],
    run: async (ctx) => {
      await filter(ctx).fill('555 0123');
    },
  },
  {
    patterns: ['only clients whose number matches are shown'],
    run: async (ctx) => {
      await ctx.page.getByText('Jordan Lee').first().waitFor();
      ctx.assert((await rowOf(ctx, 'Jordan Lee').count()) === 1, 'Matching client not shown');
      for (const n of ['Maria Gonzalez', 'Daniel Kim', 'Aisha Patel'])
        ctx.assert((await rowOf(ctx, n).count()) === 0, `${n} is shown`);
    },
  },
  {
    patterns: ['the same client is found with or without spaces and brackets'],
    run: async (ctx) => {
      for (const q of ['(201) 555 0123', '2015550123', '201555', '(201)5550123', '555-0123']) {
        await filter(ctx).fill(q);
        await ctx.page.waitForTimeout(150);
        ctx.assert((await rowOf(ctx, 'Jordan Lee').count()) === 1, `Not found with "${q}"`);
        ctx.assert(
          (await rowOf(ctx, 'Daniel Kim').count()) === 0,
          `Wrong client found with "${q}"`,
        );
      }
    },
  },
  {
    patterns: ['an Advisor filters by name, client ID, account number, email or address'],
    run: async (ctx) => {
      st(ctx).queries = [
        ['Maria', 'Maria Gonzalez'],
        ['C-1003', 'Daniel Kim'],
        ['WS-400104', 'Aisha Patel'],
        ['jordan.lee@example.com', 'Jordan Lee'],
        ['Seattle', 'Daniel Kim'],
      ];
    },
  },
  {
    patterns: ['the filter matches those fields as it does today'],
    run: async (ctx) => {
      for (const [q, name] of st(ctx).queries) {
        await filter(ctx).fill(q);
        await ctx.page.waitForTimeout(150);
        ctx.assert((await rowOf(ctx, name).count()) === 1, `"${q}" did not find ${name}`);
        ctx.assert(
          (await ctx.page.getByRole('row').filter({ hasText: /C-\d+/ }).count()) === 1,
          `"${q}" found other clients`,
        );
      }
    },
  },
  {
    patterns: ['a row for a client with a phone number renders'],
    run: async (ctx) => {
      await rowOf(ctx, 'Maria Gonzalez').waitFor();
    },
  },
  {
    patterns: ['the row shows the phone number in full'],
    run: async (ctx) => {
      const t = await rowOf(ctx, 'Maria Gonzalez').innerText();
      ctx.assert(digits(t).includes('2125550188'), `Row: ${t}`);
    },
  },
  {
    patterns: ["the row renders and an Advisor filters by that client's name"],
    run: async (ctx) => {
      await filter(ctx).fill('Daniel Kim');
      await rowOf(ctx, 'Daniel Kim').waitFor();
    },
  },
  {
    patterns: ['the row shows nothing in the phone number spot'],
    run: async (ctx) => {
      const row = rowOf(ctx, 'Daniel Kim');
      const heads = await ctx.page.getByRole('columnheader').allInnerTexts();
      const i = heads.findIndex((h) => /phone/i.test(h));
      ctx.assert(i >= 0, 'No phone column');
      const cell = (await row.getByRole('cell').nth(i).innerText()).trim();
      ctx.assert(cell === '', `Phone cell shows "${cell}"`);
    },
  },
  {
    patterns: ['the client is still found by name'],
    run: async (ctx) => {
      ctx.assert((await rowOf(ctx, 'Daniel Kim').count()) === 1, 'Client not found by name');
    },
  },
];
