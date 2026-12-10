import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SmartRsvpFeatureStrip } from './SmartRsvpFeatureStrip';

describe('SmartRsvpFeatureStrip', () => {
  it('renders the six centres in order and keeps every action interactive', () => {
    const actions = Array.from({ length: 6 }, () => vi.fn());
    const { container } = render(
      <SmartRsvpFeatureStrip
        onCommandCentre={actions[0]}
        onCommunications={actions[1]}
        onDelivery={actions[2]}
        onIntelligence={actions[3]}
        onSmsCredits={actions[4]}
        onGuestLiveView={actions[5]}
      />,
    );

    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual([
      'RSVP Command CentreSend & manage invitations',
      'Communications CentreEmail & SMS history',
      'Delivery CentreTracking & resend',
      'Guest Intelligence CentreSmart RSVP analytics',
      'Email & SMS CreditsBalance & top-ups',
      'Guest Live ViewPrivacy & visibility',
    ]);

    buttons.forEach((button, index) => {
      fireEvent.click(button);
      expect(actions[index]).toHaveBeenCalledTimes(1);
    });

    expect(container.firstElementChild).toHaveClass(
      'grid-cols-1',
      'min-[420px]:grid-cols-2',
      'md:grid-cols-3',
      'xl:grid-cols-6',
    );
    buttons.forEach((button) => expect(button).toHaveClass('h-full', 'min-h-16'));
  });
});


it('warms the intended centre on hover, focus and touch without activating it',()=>{
 const intent=vi.fn(),open=vi.fn();render(<SmartRsvpFeatureStrip onCentreIntent={intent} onCommunications={open}/>);
 const button=screen.getByRole('button',{name:/Communications Centre/});
 fireEvent.pointerEnter(button);fireEvent.focus(button);fireEvent.pointerDown(button);
 expect(intent.mock.calls.map(([centre])=>centre)).toEqual(['communications','communications','communications']);
 expect(open).not.toHaveBeenCalled();fireEvent.click(button);expect(open).toHaveBeenCalledOnce();
});
