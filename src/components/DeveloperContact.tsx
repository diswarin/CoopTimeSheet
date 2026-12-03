import { Globe, Mail } from 'lucide-react';

const LINE_URL = 'https://line.me/ti/p/dAafaikKWB';
const EMAIL = 'mrdiswarin@gmail.com';
const WEB_URL = 'https://mrdiswarin.com';

export function DeveloperContact({ tone }: { tone: 'dark' | 'light' }) {
  const dark = tone === 'dark';
  const linkClass = dark
    ? 'text-teal-50 hover:text-white'
    : 'text-teal-800 hover:text-teal-950';
  const muted = dark ? 'text-teal-100/80' : 'text-slate-500';
  const box = dark
    ? 'border-white/15 text-teal-50'
    : 'border-slate-200 bg-white text-slate-700';

  return (
    <div className={`rounded-2xl border px-4 py-3 text-xs ${box}`}>
      <div className={`font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}>
        ข้อมูลติดต่อผู้พัฒนา
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <a
          href={LINE_URL}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1.5 font-medium underline-offset-2 hover:underline ${linkClass}`}
        >
          LINE: tanapop
        </a>
        <a
          href={`mailto:${EMAIL}`}
          className={`inline-flex items-center gap-1.5 font-medium underline-offset-2 hover:underline ${linkClass}`}
        >
          <Mail className="w-3.5 h-3.5 shrink-0" />
          {EMAIL}
        </a>
        <a
          href={WEB_URL}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1.5 font-medium underline-offset-2 hover:underline ${linkClass}`}
        >
          <Globe className="w-3.5 h-3.5 shrink-0" />
          mrdiswarin.com
        </a>
      </div>
      <p className={`mt-2 ${muted}`}>Mr. Diswarin · CoopTimeSheet</p>
    </div>
  );
}
