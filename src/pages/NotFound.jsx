import { Link } from 'react-router-dom';
import SiteShell from '../components/SiteShell';

const NotFound = () => (
  <SiteShell>
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-12 sm:px-8">
      <p className="display-wide outline-type text-[clamp(5rem,20vw,14rem)] text-signal">404</p>
      <h1 className="display-wide mt-4 text-[clamp(2.6rem,7vw,5rem)] text-cream">Wrong room.</h1>
      <p className="mt-5 max-w-prose text-lg text-mist">The party’s not here. If you followed a pass link, ask for it to be sent again.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/" className="btn btn-signal btn-lg">
          Back to the party
        </Link>
        <Link to="/pass" className="btn btn-ghost btn-lg">
          My pass
        </Link>
      </div>
    </div>
  </SiteShell>
);

export default NotFound;
