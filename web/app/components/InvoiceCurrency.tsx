import { currencyLabel, SUPPORTED_CURRENCIES } from '@/src/utils/currency';

export default function InvoiceCurrency({ value, onChange }: {
  value: string;
  onChange: (currency: string) => void;
}) {
  return (
    <select aria-label="Invoice currency" required value={value}
      onChange={event => onChange(event.target.value)}
      className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-900">
      {!value && <option value="">Choose currency</option>}
      {SUPPORTED_CURRENCIES.map(code => <option key={code} value={code}>{currencyLabel(code)}</option>)}
    </select>
  );
}
