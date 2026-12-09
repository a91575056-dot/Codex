"use client";

import { useActionState } from "react";
import type { EnvelopeState } from "@/app/(workspace)/budgets/actions";
import { Button } from "./ui/button";

export function MdlReconciliationForm({
  action,
}: {
  action: (state: EnvelopeState, form: FormData) => Promise<EnvelopeState>;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="form-grid">
      <label>
        <input type="checkbox" name="confirm" value="yes" required />
        Confirm corecția unică a soldurilor și a disponibilului MDL.
      </label>
      <Button disabled={pending}>
        {pending ? "Se aplică…" : "Aplică corecția"}
      </Button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.success && <p role="status">{state.success}</p>}
    </form>
  );
}
