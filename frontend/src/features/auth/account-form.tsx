"use client";

import { useSyncExternalStore, type FormEventHandler, type ReactNode } from "react";

const subscribe = () => () => {};
const ready = () => true;
const waiting = () => false;

// Render the fields on the server, but wait for the submit handler and CSRF
// client before accepting input. Never serialize account fields in a URL.
export function AccountForm({
  children,
  className,
  onSubmit,
}: {
  children: ReactNode;
  className: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
}) {
  const hydrated = useSyncExternalStore(subscribe, ready, waiting);
  return (
    <form method="post" onSubmit={onSubmit} aria-busy={!hydrated}>
      <fieldset className={className} disabled={!hydrated}>
        {children}
      </fieldset>
      <noscript>Enable JavaScript to use your account securely.</noscript>
    </form>
  );
}
