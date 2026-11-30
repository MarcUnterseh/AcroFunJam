import { canKeepRepertoire, myRepertoireLabels } from '@acrofunjam/core';
import { useEffect, useRef, useState } from 'react';
import { ValidationNav } from '../contribution/ValidationNav';
import { Link, NavLink, useLocation } from 'react-router';
import { returnPathFrom } from '../identity/return-path';
import { useSession } from '../identity/SessionContext';
import { myRepertoirePath } from '../paths';
import { accountInitial } from './account-initial';
import { useAnnounce } from './Announcer';
import { Logo } from './Logo';

/** Site header (docs/design/composants/en-tete.md): the account area keeps its size in its three states. */
export function SiteHeader() {
  const { session, signOut } = useSession();
  const location = useLocation();
  const announce = useAnnounce();
  const retour = encodeURIComponent(returnPathFrom(location));
  const signInLink = useRef<HTMLAnchorElement>(null);
  const [focusSignIn, setFocusSignIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // The sign-out button disappears while focused: give the focus to "Se connecter" instead.
  useEffect(() => {
    if (focusSignIn && session.status === 'visitor') {
      signInLink.current?.focus();
      setFocusSignIn(false);
    }
  }, [focusSignIn, session.status]);

  const onSignOut = async () => {
    setSigningOut(true);
    const result = await signOut();
    setSigningOut(false);
    announce(result.ok ? 'Déconnexion effectuée.' : "La déconnexion n'a pas pu aboutir. Réessaie.");
    if (result.ok) setFocusSignIn(true);
  };

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link to="/" className="site-header__brand">
          <Logo />
          AcroFunJam
        </Link>
        <ValidationNav />
        <nav
          aria-label="Compte"
          className="site-header__account"
          aria-busy={session.status === 'checking' || undefined}
        >
          {session.status === 'visitor' && (
            <>
              <NavLink
                ref={signInLink}
                to={`/connexion?retour=${retour}`}
                className="button button--secondary"
              >
                Se connecter
              </NavLink>
              <NavLink to={`/inscription?retour=${retour}`} className="button button--primary">
                S'inscrire
              </NavLink>
            </>
          )}
          {session.status === 'signedIn' && (
            <>
              {/* Story 15b (D1, UX-87): first, so that the identity stays next to the button it concerns; no aria-label. */}
              {canKeepRepertoire(session) && (
                <NavLink to={myRepertoirePath} className="button button--secondary header-link">
                  <span className="header-link__long">{myRepertoireLabels.headerLink}</span>
                  <span className="header-link__short" aria-hidden="true">
                    {myRepertoireLabels.headerLinkShort}
                  </span>
                </NavLink>
              )}
              <span className="site-header__email" title={session.email}>
                <span className="visually-hidden">Compte connecté : </span>
                {session.email}
              </span>
              {/* Decorative: the address stays in the accessible name above, hidden only visually on narrow screens. */}
              <span className="site-header__avatar" aria-hidden="true">
                {accountInitial(session.email)}
              </span>
              <button
                type="button"
                className="button button--secondary"
                aria-disabled={signingOut || undefined}
                onClick={() => void (signingOut ? undefined : onSignOut())}
              >
                {signingOut ? 'Déconnexion…' : 'Se déconnecter'}
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
