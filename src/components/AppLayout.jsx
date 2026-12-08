import { Outlet, useLocation } from 'react-router-dom';
import Navigation from './Navigation';
import UpdatePrompt from './UpdatePrompt';
import './shell.css';

// Routes that own the bottom of the screen themselves. The new-bill wizard
// ends in its own Back / Next bar, and two stacked bars is both a collision
// and a question the user shouldn't have to answer — leaving mid-wizard is
// what the Cancel button and its discard prompt are for.
const OWNS_BOTTOM = ['/new-bill'];

export default function AppLayout() {
  const { pathname } = useLocation();
  const showNav = !OWNS_BOTTOM.includes(pathname);

  return (
    // Both states own the bottom strip — the tab bar on most routes, the
    // wizard's own Back / Next bar on the rest — so anything that floats up
    // from the bottom has to clear it either way. The class says which bar it
    // is, not whether there is one; naming it "no tab bar" once led the update
    // toast to drop onto the wizard's Next button and swallow the tap.
    <div className={`app${showNav ? ' app--tabbed' : ' app--owns-bottom'}`}>
      <Outlet />
      {showNav && <Navigation />}
      <UpdatePrompt />
    </div>
  );
}
