import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function FieldSelect({ id, label, value, onChange, items, disabled = false }: {
  id?: string; label: string; value: string; onChange: (value: string) => void;
  items: readonly { value: string; label: string }[]; disabled?: boolean;
}) {
  return <Select value={value} onValueChange={onChange} disabled={disabled}>
    <SelectTrigger id={id} aria-label={label}><SelectValue placeholder={label}/></SelectTrigger>
    <SelectContent>{items.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
  </Select>;
}