interface Props {
  message?: string;
}

export function FormFieldError({ message }: Props) {
  if (!message) return null;
  return <p className="text-xs text-destructive mt-1">{message}</p>;
}