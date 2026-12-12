"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { verifyDocument, type VerificationResponse } from "@/services/public-service";

export type VerifyState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "valid"; data: VerificationResponse }
  | { kind: "revoked"; data: VerificationResponse }
  | { kind: "not_found" }
  | { kind: "network_error"; lastId: string };

export function useVerify() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const idFromUrl = searchParams.get("id")?.trim() ?? "";

  const [state, setState] = React.useState<VerifyState>(
    idFromUrl ? { kind: "loading" } : { kind: "idle" }
  );
  const resultRef = React.useRef<HTMLDivElement | null>(null);
  const lastFetchedIdRef = React.useRef<string | null>(null);

  const runVerify = React.useCallback(async (rawId: string, scrollOnMobile = false) => {
    const docId = rawId.trim();
    if (!docId) return;

    lastFetchedIdRef.current = docId;
    setState({ kind: "loading" });

    try {
      const data = await verifyDocument(docId);
      if (data.is_valid) {
        setState({ kind: "valid", data });
      } else if (data.revoked) {
        setState({ kind: "revoked", data });
      } else {
        setState({ kind: "revoked", data: { ...data, revoked: true } });
      }

      if (
        scrollOnMobile &&
        typeof window !== "undefined" &&
        window.innerWidth < 768
      ) {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setState({ kind: "not_found" });
        return;
      }
      setState({ kind: "network_error", lastId: docId });
    }
  }, []);

  React.useEffect(() => {
    if (!idFromUrl) {
      lastFetchedIdRef.current = null;
      return;
    }
    if (lastFetchedIdRef.current === idFromUrl) return;
    void runVerify(idFromUrl, false);
  }, [idFromUrl, runVerify]);

  const submitVerify = React.useCallback(
    async (documentId: string) => {
      const trimmed = documentId.trim();
      const params = new URLSearchParams(searchParams.toString());
      params.set("id", trimmed);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      await runVerify(trimmed, true);
    },
    [pathname, router, runVerify, searchParams]
  );

  const retry = React.useCallback(() => {
    const targetId =
      state.kind === "network_error" ? state.lastId : idFromUrl;
    if (targetId) {
      void runVerify(targetId, false);
    }
  }, [idFromUrl, runVerify, state]);

  return {
    state,
    idFromUrl,
    resultRef,
    submitVerify,
    retry,
  };
}
