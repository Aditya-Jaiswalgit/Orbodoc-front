import { API_ROOT } from "@/config/api";

interface RazorpayOrderResponse {
  key_id?: string;
  order_id: string;
  amount: number;
  currency?: string;
  display_amount?: number;
}

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name?: string;
  image?: string;
  description?: string;
  order_id?: string;
  handler?: (response: RazorpayHandlerResponse) => void | Promise<void>;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  readonly?: {
    name?: boolean;
    email?: boolean;
    contact?: boolean;
  };
  config?: {
    display?: {
      sequence?: string[];
      preferences?: {
        show_default_blocks?: boolean;
      };
    };
  };
  theme?: {
    color?: string;
    backdrop_color?: string;
  };
  modal?: {
    animation?: boolean;
    backdropclose?: boolean;
    confirm_close?: boolean;
    escape?: boolean;
    handleback?: boolean;
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
}

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const CHECKOUT_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#115e59"/><stop offset="1" stop-color="#0891b2"/></linearGradient></defs><rect width="256" height="256" rx="58" fill="url(#g)"/><circle cx="128" cy="128" r="77" fill="none" stroke="#fff" stroke-width="24"/><rect x="113" y="73" width="30" height="110" rx="10" fill="#fff"/><rect x="73" y="113" width="110" height="30" rx="10" fill="#fff"/></svg>`;

const getCheckoutLogo = () =>
  `data:image/svg+xml;base64,${window.btoa(CHECKOUT_LOGO_SVG)}`;

const normalizeCheckoutContact = (value?: string | null) => {
  const raw = String(value || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (!digits) return undefined;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return raw.startsWith("+") ? raw : `+${digits}`;
};

export const loadRazorpayScript = () =>
  new Promise<void>((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }

    const existing = document.querySelector('script[data-razorpay="true"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Razorpay")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.razorpay = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay"));
    document.body.appendChild(script);
  });

type WalletRechargeCustomer = {
  amount: number;
  paymentMethod?: WalletRechargePaymentMethod;
  patientName?: string | null;
  patientEmail?: string | null;
  patientPhone?: string | null;
  onSuccess: (result: { balance: number; paymentId: string }) => void | Promise<void>;
};

export type WalletRechargePaymentMethod =
  | "upi"
  | "card"
  | "netbanking"
  | "wallet";

type StartPatientWalletRechargeParams = WalletRechargeCustomer & {
  token: string;
};

type StartMarketplaceWalletRechargeParams = WalletRechargeCustomer & {
  phone: string;
};

type StartWalletRechargeCheckoutParams = WalletRechargeCustomer & {
  createOrderUrl: string;
  verifyUrl: string;
  headers?: Record<string, string>;
  identityPayload?: Record<string, string>;
};

const startWalletRechargeCheckout = async ({
  amount,
  patientName,
  patientEmail,
  patientPhone,
  onSuccess,
  createOrderUrl,
  verifyUrl,
  headers = {},
  identityPayload = {},
}: StartWalletRechargeCheckoutParams) => {
  await loadRazorpayScript();
  const checkoutLogo = getCheckoutLogo();

  const orderResponse = await fetch(createOrderUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify({ amount, ...identityPayload }),
  });
  const orderResult = await orderResponse.json().catch(() => ({}));
  if (!orderResponse.ok || !orderResult?.success) {
    throw new Error(orderResult?.message || "Failed to create wallet recharge order");
  }

  const order = (orderResult?.data || {}) as RazorpayOrderResponse;
  const checkoutName = String(patientName || "").trim() || "OrboDoc Patient";
  const checkoutEmail = String(patientEmail || "").trim() || undefined;
  const checkoutContact = normalizeCheckoutContact(patientPhone);

  await new Promise<void>((resolve, reject) => {
    const razorpay = new window.Razorpay({
      key: order.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency || "INR",
      name: "OrboDoc",
      image: checkoutLogo,
      description: "Secure wallet recharge",
      order_id: order.order_id,
      prefill: {
        name: checkoutName,
        email: checkoutEmail,
        contact: checkoutContact,
      },
      readonly: {
        name: Boolean(checkoutName),
        email: Boolean(checkoutEmail),
        contact: Boolean(checkoutContact),
      },
      config: {
        display: {
          sequence: ["upi", "card", "netbanking", "wallet"],
          preferences: {
            show_default_blocks: true,
          },
        },
      },
      theme: {
        color: "#0f766e",
        backdrop_color: "#0f172a",
      },
      handler: async (response) => {
        try {
          const verifyResponse = await fetch(verifyUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...headers,
            },
            body: JSON.stringify({
              ...identityPayload,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const verifyResult = await verifyResponse.json().catch(() => ({}));
          if (!verifyResponse.ok || !verifyResult?.success) {
            throw new Error(verifyResult?.message || "Wallet recharge verification failed");
          }

          await onSuccess({
            balance: Number(verifyResult?.data?.balance || 0),
            paymentId: response.razorpay_payment_id,
          });
          resolve();
        } catch (error) {
          reject(error);
        }
      },
      modal: {
        animation: true,
        backdropclose: false,
        confirm_close: true,
        escape: true,
        handleback: true,
        ondismiss: () => reject(new Error("Payment cancelled")),
      },
    });

    razorpay.open();
  });
};

export const startPatientWalletRecharge = async ({
  token,
  ...customer
}: StartPatientWalletRechargeParams) =>
  startWalletRechargeCheckout({
    ...customer,
    createOrderUrl: `${API_ROOT}/wallet/recharge/create-order`,
    verifyUrl: `${API_ROOT}/wallet/recharge/verify`,
    headers: { Authorization: `Bearer ${token}` },
  });

export const startMarketplaceWalletRecharge = async ({
  phone,
  ...customer
}: StartMarketplaceWalletRechargeParams) =>
  startWalletRechargeCheckout({
    ...customer,
    createOrderUrl: `${API_ROOT}/doctors/marketplace/wallet/recharge/create-order`,
    verifyUrl: `${API_ROOT}/doctors/marketplace/wallet/recharge/verify`,
    identityPayload: { phone },
  });
