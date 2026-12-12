"use client";

import { useVerify } from "./use-verify";
import { VerifyForm } from "./verify-form";
import { VerifyResult } from "./verify-result";

export function VerifyWorkbench() {
  const { state, idFromUrl, resultRef, submitVerify, retry } = useVerify();

  return (
    <div className="grid gap-6 md:grid-cols-2 items-start">
      <VerifyForm
        initialDocumentId={idFromUrl}
        loading={state.kind === "loading"}
        onSubmit={submitVerify}
      />
      <div ref={resultRef}>
        <VerifyResult state={state} onRetry={retry} />
      </div>
    </div>
  );
}
