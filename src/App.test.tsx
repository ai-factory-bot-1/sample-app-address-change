import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApi, fetchFor } from '../server/testing.ts';
import { App } from './App.tsx';
import { DEMO_USERS } from './domain/roles.ts';

function openApp(path: string) {
  const { handle } = createTestApi();
  vi.stubGlobal('fetch', fetchFor(handle));
  window.history.pushState(null, '', path);
  return render(<App />);
}

async function actAs(role: string) {
  await userEvent.selectOptions(screen.getByLabelText('Acting as'), role);
}

beforeEach(() => {
  vi.unstubAllGlobals();
});

describe('client address change', () => {
  it('sends a move to another state for approval, then applies it once approved', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    expect(await screen.findByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');

    await user.type(screen.getByLabelText('Street address'), '200 Park Avenue');
    await user.type(screen.getByLabelText('City'), 'New York');
    await user.selectOptions(screen.getByLabelText('State'), 'NY');
    await user.type(screen.getByLabelText('ZIP code'), '10166');
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));

    expect(
      await screen.findByText(/Supervising Principal then Tax Operations must approve/),
    ).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');
    const card = screen.getByRole('article', { name: 'Address change AC-2' });
    expect(within(card).getByText('Awaiting approval')).toBeInTheDocument();
    expect(within(card).getByText('State tax residency certification')).toBeInTheDocument();

    await actAs('Supervising Principal');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));

    expect(
      await screen.findByText('Approved. The change now waits for Tax Operations approval.'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');
    expect(within(card).getByText('Priya Shah · Supervising Principal')).toBeInTheDocument();

    await actAs('Tax Operations');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));

    expect(await screen.findByText('Approved. The new address is effective.')).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent(
      '200 Park Avenue, New York, NY 10166',
    );
    expect(within(card).getByText('Taylor Brooks · Tax Operations')).toBeInTheDocument();
  });

  it('locks the first approval to the Supervising Principal and the second to Tax Operations', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    await screen.findByTestId('effective-address');
    await user.type(screen.getByLabelText('Street address'), '200 Park Avenue');
    await user.type(screen.getByLabelText('City'), 'New York');
    await user.selectOptions(screen.getByLabelText('State'), 'NY');
    await user.type(screen.getByLabelText('ZIP code'), '10166');
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));

    const card = await screen.findByRole('article', { name: 'Address change AC-2' });
    const steps = within(card).getByRole('list', { name: 'Progress' });
    expect(within(steps).getByText('Supervising Principal approval').closest('li')).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(within(steps).getByText('Tax Operations approval').closest('li')).toHaveClass(
      'is-upcoming',
    );

    await actAs('Tax Operations');
    expect(
      within(card).getByText(
        'Waiting for Supervising Principal approval. Switch role in the top bar to approve.',
      ),
    ).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Approve address change' })).toBeNull();

    await actAs('Supervising Principal');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));
    expect(
      await within(card).findByText(
        'Waiting for Tax Operations approval. Switch role in the top bar to approve.',
      ),
    ).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Approve address change' })).toBeNull();
    const taxSteps = within(card).getByRole('list', { name: 'Progress' });
    expect(within(taxSteps).getByText('Supervising Principal approval').closest('li')).toHaveClass(
      'is-done',
    );
    expect(within(taxSteps).getByText('Tax Operations approval').closest('li')).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(within(taxSteps).getByText('In effect').closest('li')).toHaveClass('is-upcoming');
    expect(within(card).queryByText('Effective')).toBeNull();

    await actAs('Tax Operations');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));
    expect(await screen.findByText('Approved. The new address is effective.')).toBeInTheDocument();
    expect(within(card).getByText('Effective')).toBeInTheDocument();
    const finalSteps = within(card).getByRole('list', { name: 'Progress' });
    expect(
      within(finalSteps).getByText('Supervising Principal approval').closest('li'),
    ).toHaveClass('is-done');
    expect(within(finalSteps).getByText('Tax Operations approval').closest('li')).toHaveClass(
      'is-done',
    );
    expect(within(finalSteps).getByText('In effect').closest('li')).toHaveClass('is-done');
  });

  it('offers Tax Operations in the acting-as picker and shows that user in the top bar', async () => {
    openApp('/clients');
    const user = userEvent.setup();
    const picker = screen.getByLabelText('Acting as');
    expect(within(picker).getByRole('option', { name: 'Tax Operations' })).toBeInTheDocument();

    await user.selectOptions(picker, 'Tax Operations');
    expect(screen.getByText('Taylor Brooks')).toBeInTheDocument();
    expect(screen.getByText('TB')).toBeInTheDocument();
  });

  it('shows field errors from the server', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    await screen.findByTestId('effective-address');
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));
    expect(await screen.findByText('Enter the street address')).toBeInTheDocument();
    expect(screen.getByText('Enter a 5-digit ZIP code')).toBeInTheDocument();
  });
});

describe('client list', () => {
  const newYork = { line1: '200 Park Avenue', city: 'New York', state: 'NY', postalCode: '10166' };

  async function openListWithPending(stage: 'principal' | 'tax') {
    const { handle } = createTestApi();
    const proposed = await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: DEMO_USERS.ADVISOR,
      proposedAddress: newYork,
    });
    const changeId = (proposed.body as { addressChanges: { id: string }[] }).addressChanges[0]!.id;
    if (stage === 'tax') {
      await handle('POST', `/api/address-changes/${changeId}/approve`, {
        actor: DEMO_USERS.SUPERVISING_PRINCIPAL,
      });
    }
    vi.stubGlobal('fetch', fetchFor(handle));
    window.history.pushState(null, '', '/clients');
    render(<App />);
  }

  it('names the Supervising Principal while the first approval is missing', async () => {
    await openListWithPending('principal');
    expect(await screen.findByText('With the Supervising Principal')).toBeInTheDocument();
  });

  it('names Tax Operations once the Supervising Principal has approved', async () => {
    await openListWithPending('tax');
    expect(await screen.findByText('With Tax Operations')).toBeInTheDocument();
    expect(screen.getByText('Waiting for Tax Operations')).toBeInTheDocument();
  });
});

describe('account opening', () => {
  it('lets an advisor submit a new application', async () => {
    openApp('/applications/new');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('First name'), 'Grace');
    await user.type(screen.getByLabelText('Last name'), 'Hopper');
    await user.type(screen.getByLabelText('Date of birth'), '1990-12-09');
    await user.type(screen.getByLabelText('Email'), 'grace@example.com');
    await user.type(screen.getByLabelText('Phone'), '617-555-0100');
    await user.type(screen.getByLabelText('Street address'), '1 Beacon Street');
    await user.type(screen.getByLabelText('City'), 'Boston');
    await user.selectOptions(screen.getByLabelText('State'), 'MA');
    await user.type(screen.getByLabelText('ZIP code'), '02108');
    await user.selectOptions(screen.getByLabelText('Account type'), 'ROTH_IRA');
    await user.selectOptions(screen.getByLabelText('Investment objective'), 'GROWTH');
    await user.selectOptions(screen.getByLabelText('Risk tolerance'), 'MODERATE');
    await user.click(screen.getByRole('button', { name: 'Submit application' }));

    expect(await screen.findByRole('heading', { name: 'Grace Hopper' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/applications/APP-2');
    expect(screen.getByText('Awaiting approval')).toBeInTheDocument();
  });

  it('lets Operations approve a submitted application and adds the client', async () => {
    openApp('/applications/APP-1');
    const user = userEvent.setup();
    expect(await screen.findByRole('heading', { name: 'Ethan Brooks' })).toBeInTheDocument();
    expect(screen.getByText(/Waiting for Operations/)).toBeInTheDocument();

    await actAs('Operations');
    await user.click(screen.getByRole('button', { name: 'Approve and open account' }));

    expect(await screen.findByText('Account opened')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'View client C-1005' }));
    expect(await screen.findByTestId('effective-address')).toHaveTextContent('New York, NY 10036');
  });
});
