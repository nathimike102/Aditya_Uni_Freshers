import Spinner from '../components/ui/Spinner';
import { BRAND } from '../brand';

const Splash = ({ label = 'Loading your pass…' }) => (
  <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 bg-night px-6 text-center">
    <p className="display-wide text-6xl text-cream sm:text-7xl">
      {BRAND.name}
      <span className="text-signal">.</span>
    </p>
    <p className="text-mist">
      <Spinner className="h-4 w-4" label={label} />
    </p>
  </div>
);

export default Splash;
