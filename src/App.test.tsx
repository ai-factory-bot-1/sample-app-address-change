import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApi, fetchFor } from '../server/testing.ts';
import { App } from './App.tsx';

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

    expect(await screen.findByText(/Supervising Principal must approve/)).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');
    const card = screen.getByRole('article', { name: 'Address change AC-2' });
    expect(within(card).getByText('Awaiting approval')).toBeInTheDocument();
    expect(within(card).getByText('State tax residency certification')).toBeInTheDocument();

    await actAs('Supervising Principal');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));

    expect(
      await screen.findByText(/Tax Operations approval is still required/),
    ).toBeInTheDocument();
    const steps = within(card).getByRole('list', { name: 'Progress' });
    const principalStep = within(steps)
      .getByText('Principal approval')
      .closest('li') as HTMLElement;
    expect(principalStep).toHaveClass('is-done');
    expect(principalStep).toHaveTextContent('Approved by Priya Shah, Supervising Principal');
    const taxStep = within(steps).getByText('Tax Operations approval').closest('li') as HTMLElement;
    expect(taxStep).toHaveClass('is-current');
    expect(taxStep).toHaveTextContent('Waiting for Tax Operations');

    await actAs('Tax Operations');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));
    expect(await screen.findByText('Approved. The new address is effective.')).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent(
      '200 Park Avenue, New York, NY 10166',
    );
    expect(within(steps).getByText('Tax Operations approval').closest('li')).toHaveTextContent(
      'Approved by Taylor Brooks, Tax Operations',
    );
  });

  it('keeps a same-state change immediate with no approval or flagged documents', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    await screen.findByTestId('effective-address');

    await user.type(screen.getByLabelText('Street address'), '1 State Street');
    await user.type(screen.getByLabelText('City'), 'Trenton');
    await user.selectOptions(screen.getByLabelText('State'), 'NJ');
    await user.type(screen.getByLabelText('ZIP code'), '08608');
    expect(
      screen.getByText(/Stays in NJ\. This change takes effect as soon as you submit\./),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));

    expect(await screen.findByText('The new address is effective.')).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent(
      '1 State Street, Trenton, NJ 08608',
    );
    const card = screen.getByRole('article', { name: 'Address change AC-2' });
    expect(within(card).getByText('Effective')).toBeInTheDocument();
    expect(within(card).queryByText('Principal approval')).not.toBeInTheDocument();
    expect(within(card).queryByText('Tax Operations approval')).not.toBeInTheDocument();
    expect(within(card).getByText('No approval needed')).toBeInTheDocument();
    expect(within(card).queryByText('Tax documents that may be affected')).not.toBeInTheDocument();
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
