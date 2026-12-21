import ScopeMark from './ScopeMark';

type LoaderProps = {
  label?: string;
  variant?: 'page' | 'panel' | 'inline';
};

export default function ScopeLoader({ label = 'Loading...', variant = 'page' }: LoaderProps) {
  if (variant !== 'page') {
    return (
      <span role="status" className={variant === 'panel'
        ? 'flex min-h-36 items-center justify-center gap-3 text-sm font-medium text-slate-600'
        : 'inline-flex items-center justify-center gap-2 align-middle'}>
        <span aria-hidden="true" className={`shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin ${variant === 'panel' ? 'size-5 text-blue-600' : 'size-4'}`} />
        {label}
      </span>
    );
  }

  return (
    <div role="status" className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_center,#eaf2ff,white_65%)] px-5 text-center">
      <div>
        <div aria-hidden="true" className="relative mx-auto grid size-20 place-items-center rounded-full bg-white shadow-[0_8px_32px_#2455ce1a] ring-1 ring-blue-100">
          <span className="absolute -inset-1 rounded-full border-[3px] border-blue-100 border-t-blue-600 border-r-sky-400 motion-safe:animate-spin" />
          <ScopeMark />
        </div>
        <p className="mt-6 text-2xl font-semibold tracking-tight text-slate-900">ScopeSync</p>
        <p className="mt-1 text-sm text-slate-600">{label}</p>
      </div>
    </div>
  );
}
