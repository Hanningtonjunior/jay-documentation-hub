"use client";

import { FieldError } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  label: string;
  error?: FieldError;
  textarea?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement> &
  React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Field({ label, error, textarea, ...props }: Props) {
  const id = props.name || label;

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {textarea ? <Textarea id={id} {...props} /> : <Input id={id} {...props} />}
      {error ? <p className="text-sm text-red-600">{error.message}</p> : null}
    </div>
  );
}
