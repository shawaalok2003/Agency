import { CheckCircle2, MessageSquare, FileCheck2 } from 'lucide-react';

const activity = [
  { icon: CheckCircle2, text: 'Northwind approved scope v2', time: '12m', color: 'text-emerald-700 bg-emerald-50' },
  { icon: MessageSquare, text: 'Harbor left feedback on the logo', time: '1h', color: 'text-violet-700 bg-violet-50' },
  { icon: FileCheck2, text: 'Kestrel paid invoice #1041', time: '3h', color: 'text-blue-700 bg-blue-50' },
];

export default function DemoOverview() {
  return (
    <div className="grid gap-4 bg-slate-50 p-3 text-sm sm:p-6 md:grid-cols-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:col-span-5">
        {[
          ['Collected', '$21,250', 'M0 39L14 34 26 36 40 21 54 25 68 16 80 18 96 4', '#2563eb'],
          ['Outstanding', '$7,250', 'M0 9L16 14 30 10 44 23 57 21 71 33 83 30 96 38', '#d97706'],
          ['Open projects', '3', 'M0 36H18V26H38V31H57V16H76V8H96', '#7c3aed'],
          ['Pending approvals', '2', 'M0 14H18V6H36V18H56V13H76V30H96', '#0d9488'],
        ].map(([label, value, path, color]) => (
          <div key={label} className="relative rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
            <p className="text-xs font-medium text-slate-600 sm:text-sm">{label}</p>
            <strong className="mt-1 block text-xl font-semibold tracking-tight lg:text-2xl">{value}</strong>
            <svg aria-hidden="true" viewBox="0 0 96 46" className="mt-2 w-full max-w-24 lg:absolute lg:right-4 lg:bottom-4 lg:w-1/3">
              <path d={path + 'V46H0Z'} fill={color} opacity=".08" />
              <path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" />
            </svg>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 md:col-span-3">
        <h3 className="font-semibold">Project progress</h3>
        {[
          ['Northwind Storefront', '75%', 'bg-blue-600'],
          ['Kestrel Mobile Portal', '48%', 'bg-violet-500'],
          ['Harbor Brand Guidelines', '25%', 'bg-teal-500'],
        ].map(([title, width, tone]) => (
          <div key={title} className="mt-4">
            <div className="mb-2 flex justify-between gap-2 text-slate-700">{title}<span>{width}</span></div>
            <div className="h-1.5 rounded-full bg-slate-100">
              <div className={'h-full rounded-full ' + tone} style={{ width }} />
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 md:col-span-2">
        <h3 className="font-semibold">Client activity</h3>
        {activity.map(({ icon: Icon, text, time, color }) => (
          <div key={text} className="mt-5 flex items-center gap-3 text-slate-700">
            <Icon className={'size-8 shrink-0 rounded-full p-2 ' + color} aria-hidden="true" />
            {text}<span className="ml-auto text-xs text-slate-500">{time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
