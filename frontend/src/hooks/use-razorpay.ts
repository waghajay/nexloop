"use client";

import * as React from "react";
import type { RazorpayOptions } from "@/types/razorpay";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

let scriptPromise: Promise<boolean> | null = null;

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }
  if (window.Razorpay) {
    return Promise.resolve(true);
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => {
        scriptPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export function useRazorpay() {
  const [loadingScript, setLoadingScript] = React.useState(false);

  const openCheckout = React.useCallback(
    async (options: RazorpayOptions): Promise<boolean> => {
      setLoadingScript(true);
      try {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          return false;
        }
        const instance = new window.Razorpay(options);
        instance.open();
        return true;
      } finally {
        setLoadingScript(false);
      }
    },
    []
  );

  return { loadingScript, openCheckout };
}
