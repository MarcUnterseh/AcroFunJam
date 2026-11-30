import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { Icon } from '../layout/Icon';
import { useAnnounce } from '../layout/Announcer';
import { focusPageTitle } from '../layout/focus';
import { useRouteFlag } from '../layout/route-handle';
import { signInPath } from '../paths';
import { returnPathFrom } from './return-path';
import { useSession } from './SessionContext';

/**
 * Discreet banner (docs/design/composants/bandeau-information.md): the person stays on the page.
 * Not on the pages that tell it themselves (sign-in, registration, a form with its own alert: route handle).
 * It says what a request refused for want of a session did not record (story 15), and takes the focus when asked.
 */
export function SessionExpiredBanner() {
  const { expired, dismissExpired, notRecorded, bannerFocusRequest } = useSession();
  const location = useLocation();
  const announce = useAnnounce();
  const ownNotice = useRouteFlag('ownSessionNotice');
  const shown = expired && !ownNotice;
  const link = useRef<HTMLAnchorElement>(null);
  const focusHandled = useRef(bannerFocusRequest);
  // A narrow no-break space before « : » (story 15, décision D).
  const sentence = notRecorded ? `Ta session a expiré\u202f: ${notRecorded}.` : 'Ta session a expiré.';

  useEffect(() => {
    if (shown) announce(`${sentence} Tu peux te reconnecter.`);
  }, [shown, sentence, announce]);

  useEffect(() => {
    if (!shown || focusHandled.current === bannerFocusRequest) return;
    focusHandled.current = bannerFocusRequest;
    link.current?.focus();
  }, [shown, bannerFocusRequest]);

  if (!shown) return null;

  const close = () => {
    dismissExpired();
    focusPageTitle(); // the close button disappears: do not lose the focus
  };

  return (
    <section aria-label="Session expirée" className="info-banner">
      <p>
        <Icon name="info" /> {sentence}{' '}
        <Link ref={link} to={signInPath(returnPathFrom(location))}>
          Se connecter
        </Link>
      </p>
      <button type="button" className="info-banner__close" onClick={close}>
        Fermer
      </button>
    </section>
  );
}
