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
  description?: string;
  order_id?: string;
  handler?: (response: RazorpayHandlerResponse) => void | Promise<void>;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
    backdrop_color?: string;
  };
  config?: {
    display?: {
      sequence?: string[];
      preferences?: {
        show_default_blocks?: boolean;
      };
    };
  };
  modal?: {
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
  paymentMethod = "upi",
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

  await new Promise<void>((resolve, reject) => {
    const razorpay = new window.Razorpay({
      key: order.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency || "INR",
      name: "OrboDoc",
      description: "Patient wallet recharge",
      order_id: order.order_id,
      prefill: {
        name: patientName || undefined,
        email: patientEmail || undefined,
        contact: patientPhone || undefined,
      },
      theme: {
        color: "#0f766e",
        backdrop_color: "#0f172a",
      },
      config: {
        display: {
          sequence: [paymentMethod],
          preferences: {
            show_default_blocks: false,
          },
        },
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
