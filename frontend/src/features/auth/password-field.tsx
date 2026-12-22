"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Field, TextInput } from "@/components/ui/field";

export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  hint,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Field label={label} htmlFor={id} hint={hint}>
        <TextInput
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          minLength={autoComplete === "new-password" ? 8 : 1}
          maxLength={72}
          className="pr-12"
        />
      </Field>
      <button
        type="button"
        className="absolute top-8 right-0 grid size-11 place-items-center rounded-xl text-mist hover:text-paper"
        aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
        aria-controls={id}
        aria-pressed={visible}
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
