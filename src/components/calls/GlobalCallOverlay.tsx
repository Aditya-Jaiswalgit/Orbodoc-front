import {
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { Socket } from "socket.io-client";
import { API_ROOT } from "@/config/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { IndianRupee, Maximize2, Phone, PhoneOff, Video, Wallet } from "lucide-react";
import { getVideoCallSocket } from "@/services/video-call/socket";
import { toast } from "sonner";
import { startPatientWalletRecharge } from "@/lib/patientWalletRecharge";
import { useVideoCall } from "@/contexts/VideoCallContext";

type IncomingCallPayload = {
  appointmentId: string;
  videoRoomId: string;
  patientId: string;
  doctorId: string;
  callerName: string;
  callerRole: "patient" | "doctor";
  appointmentDate: string;
  appointmentTime: string;
};

type WidgetPosition = {
  x: number;
  y: number;
};

const WIDGET_WIDTH = 280;
const WIDGET_HEIGHT = 212;
const WIDGET_MARGIN = 20;

const getDefaultWidgetPosition = (): WidgetPosition => {
  if (typeof window === "undefined") {
    return { x: 0, y: 0 };
  }

  return {
    x: Math.max(WIDGET_MARGIN, window.innerWidth - WIDGET_WIDTH - WIDGET_MARGIN),
    y: Math.max(
      WIDGET_MARGIN,
      window.innerHeight - WIDGET_HEIGHT - WIDGET_MARGIN,
    ),
  };
};

const clampWidgetPosition = (position: WidgetPosition): WidgetPosition => {
  if (typeof window === "undefined") return position;

  return {
    x: Math.min(
      Math.max(WIDGET_MARGIN, position.x),
      Math.max(WIDGET_MARGIN, window.innerWidth - WIDGET_WIDTH - WIDGET_MARGIN),
    ),
    y: Math.min(
      Math.max(WIDGET_MARGIN, position.y),
      Math.max(
        WIDGET_MARGIN,
        window.innerHeight - WIDGET_HEIGHT - WIDGET_MARGIN,
      ),
    ),
  };
};

function PersistentCallVideo({ stream }: { stream: MediaStream | null }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    const startPlayback = () => {
      if (stream) void video.play().catch(() => undefined);
    };
    startPlayback();
    video.addEventListener("loadedmetadata", startPlayback);
    video.addEventListener("canplay", startPlayback);
    return () => {
      video.removeEventListener("loadedmetadata", startPlayback);
      video.removeEventListener("canplay", startPlayback);
      video.srcObject = null;
    };
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}

export function GlobalCallOverlay() {
  const { user, isAuthenticated } = useAuth();
  const {
    activeCall,
    localStream,
    remoteStream,
    remoteConnected,
    sessionJoined,
    setActiveCallMetadata,
  } = useVideoCall();
  const remoteHasLiveVideo = Boolean(
    remoteStream
      ?.getVideoTracks()
      .some((track) => track.readyState === "live"),
  );
  const widgetStream = remoteHasLiveVideo ? remoteStream : localStream;
  const navigate = useNavigate();
  const location = useLocation();
  const socketRef = useRef<Socket | null>(null);
  const ringtoneContextRef = useRef<AudioContext | null>(null);
  const ringtoneTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const [incomingCall, setIncomingCall] = useState<IncomingCallPayload | null>(
    null,
  );
  const [walletRechargeOpen, setWalletRechargeOpen] = useState(false);
  const [walletRechargeAmount, setWalletRechargeAmount] = useState("500");
  const [walletRecharging, setWalletRecharging] = useState(false);
  const [walletCheckLoading, setWalletCheckLoading] = useState(false);
  const [walletCheck, setWalletCheck] = useState<{
    billing_model: string;
    wallet_balance: number;
    required_amount: number;
    sufficient_balance: boolean;
  } | null>(null);
  const [widgetPosition, setWidgetPosition] = useState<WidgetPosition>(
    getDefaultWidgetPosition,
  );
  const incomingCallRef = useRef<IncomingCallPayload | null>(null);
  const pendingAcceptCallRef = useRef<IncomingCallPayload | null>(null);

  const roleName = String(
    (user as { role?: string; roleName?: string; role_name?: string } | null)
      ?.role ??
      (user as { role?: string; roleName?: string; role_name?: string } | null)
        ?.roleName ??
      (user as { role?: string; roleName?: string; role_name?: string } | null)
        ?.role_name ??
      sessionStorage.getItem("role") ??
      "",
  )
    .trim()
    .toLowerCase();
  const userType = roleName === "patient" ? "patient" : "staff";
  const userId = String(
    (user as {
      patient_id?: string | number;
      user_id?: string | number;
      id?: string | number;
    } | null)?.patient_id ??
      (user as {
        patient_id?: string | number;
        user_id?: string | number;
        id?: string | number;
      } | null)?.user_id ??
      (user as {
        patient_id?: string | number;
        user_id?: string | number;
        id?: string | number;
      } | null)?.id ??
      "",
  ).trim();

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  useEffect(() => {
    if (!incomingCall) {
      pendingAcceptCallRef.current = null;
      setWalletRechargeOpen(false);
      setWalletCheck(null);
    }
  }, [incomingCall]);

  useEffect(() => {
    if (!isAuthenticated || !userId) return;
    if (!socketRef.current) {
      socketRef.current = getVideoCallSocket();
    }
    const socket = socketRef.current;
    const registerUser = () => {
      socket.emit("register-user", { userType, userId });
    };

    socket.on("connect", registerUser);
    if (socket.connected) registerUser();

    return () => {
      socket.off("connect", registerUser);
    };
  }, [isAuthenticated, userId, userType]);

  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    if (!socketRef.current) {
      socketRef.current = getVideoCallSocket();
    }
    const socket = socketRef.current;
    if (!socket) return;
    const rejectAsBusy = (payload: {
      appointment_id?: string | number;
      patient_id?: string | number;
      doctor_id?: string | number;
      caller_role?: "patient" | "doctor";
    }) => {
      socket.emit("call-rejected", {
        appointment_id: String(payload.appointment_id || ""),
        doctor_id: String(payload.doctor_id || ""),
        patient_id: String(payload.patient_id || ""),
        caller_role: payload.caller_role === "doctor" ? "doctor" : "patient",
        reason: "User is busy on another call",
      });
    };

    const onIncomingCall = (payload: {
      appointment_id?: string | number;
      video_room_id?: string;
      patient_id?: string | number;
      doctor_id?: string | number;
      caller_name?: string;
      caller_role?: "patient" | "doctor";
      appointment_date?: string;
      appointment_time?: string;
    }) => {
      const appointmentId = String(payload.appointment_id || "");
      const nextIncomingCall: IncomingCallPayload = {
        appointmentId,
        videoRoomId: String(payload.video_room_id || ""),
        patientId: String(payload.patient_id || ""),
        doctorId: String(payload.doctor_id || ""),
        callerName: String(payload.caller_name || "Caller"),
        callerRole: payload.caller_role === "doctor" ? "doctor" : "patient",
        appointmentDate: String(payload.appointment_date || ""),
        appointmentTime: String(payload.appointment_time || ""),
      };
      const activeSession = activeCall;
      const existingIncomingCall = incomingCallRef.current;
      const hasDifferentIncomingCall =
        existingIncomingCall &&
        existingIncomingCall.appointmentId !== nextIncomingCall.appointmentId;
      const hasAnotherActiveCall =
        sessionJoined &&
        activeSession &&
        activeSession.appointmentId !== nextIncomingCall.appointmentId;

      if (
        sessionJoined &&
        activeSession?.appointmentId === nextIncomingCall.appointmentId
      ) {
        socket.emit("call-accepted", {
          appointment_id: nextIncomingCall.appointmentId,
          video_room_id: nextIncomingCall.videoRoomId,
          doctor_id: nextIncomingCall.doctorId,
          patient_id: nextIncomingCall.patientId,
          caller_role: nextIncomingCall.callerRole,
        });
        return;
      }

      if (hasAnotherActiveCall || hasDifferentIncomingCall) {
        rejectAsBusy(payload);
        toast.info(`${nextIncomingCall.callerName} tried to call, but you are busy.`);
        return;
      }

      if (
        existingIncomingCall &&
        existingIncomingCall.appointmentId === nextIncomingCall.appointmentId
      ) {
        return;
      }

      setIncomingCall(nextIncomingCall);
    };

    socket.on("incoming-call", onIncomingCall);
    return () => {
      socket.off("incoming-call", onIncomingCall);
    };
  }, [activeCall, isAuthenticated, sessionJoined, userId]);

  useEffect(() => {
    const stopRingtone = () => {
      if (ringtoneTimerRef.current !== null) {
        window.clearInterval(ringtoneTimerRef.current);
        ringtoneTimerRef.current = null;
      }
      if (ringtoneContextRef.current) {
        void ringtoneContextRef.current.close().catch(() => undefined);
        ringtoneContextRef.current = null;
      }
    };

    if (!incomingCall) {
      stopRingtone();
      return;
    }

    try {
      const audioContext = new window.AudioContext();
      ringtoneContextRef.current = audioContext;
      const playTone = () => {
        const now = audioContext.currentTime;
        const primary = audioContext.createOscillator();
        const secondary = audioContext.createOscillator();
        const gain = audioContext.createGain();

        primary.type = "sine";
        primary.frequency.setValueAtTime(880, now);
        secondary.type = "sine";
        secondary.frequency.setValueAtTime(660, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.12, now + 0.16);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

        primary.connect(gain);
        secondary.connect(gain);
        gain.connect(audioContext.destination);
        primary.start(now);
        secondary.start(now + 0.08);
        primary.stop(now + 0.34);
        secondary.stop(now + 0.34);
      };

      void audioContext.resume().then(() => {
        playTone();
        ringtoneTimerRef.current = window.setInterval(playTone, 1400);
      });
    } catch {
      // Browser autoplay restrictions may block this.
    }

    return stopRingtone;
  }, [incomingCall]);

  useEffect(() => {
    const handleResize = () => {
      setWidgetPosition((current) => clampWidgetPosition(current));
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const acceptIncomingCall = async () => {
    if (!incomingCall) return;

    try {
      const token = sessionStorage.getItem("token") || "";
      const nextRoomId = String(incomingCall.videoRoomId || "").trim();
      const isPatientJoiningDoctorCall =
        userType === "patient" && incomingCall.callerRole === "doctor";
      if (!isPatientJoiningDoctorCall) {
        const response = await fetch(
          `${API_ROOT}/appointments/${incomingCall.appointmentId}/start-call`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Failed to accept video call");
        }
      }

      socketRef.current.emit("call-accepted", {
        appointment_id: incomingCall.appointmentId,
        video_room_id: nextRoomId || undefined,
        doctor_id: incomingCall.doctorId,
        patient_id: incomingCall.patientId,
        caller_role: incomingCall.callerRole,
      });

      setActiveCallMetadata({
        appointmentId: incomingCall.appointmentId,
        roomId: nextRoomId,
        label: incomingCall.callerName,
        caller: incomingCall.callerRole,
        acceptedAt: Date.now(),
      });
      setIncomingCall(null);
      navigate(
        `/appointments/video-call/${incomingCall.appointmentId}${
          nextRoomId ? `?roomId=${encodeURIComponent(nextRoomId)}` : ""
        }`,
      );
    } catch (error) {
      setWalletCheckLoading(false);
      toast.error(
        error instanceof Error ? error.message : "Failed to accept call",
      );
    } finally {
      setWalletCheckLoading(false);
    }
  };

  const handleWalletRecharge = async () => {
    if (!pendingAcceptCallRef.current) return;

    try {
      setWalletRecharging(true);
      const token = sessionStorage.getItem("token") || "";
      await startPatientWalletRecharge({
        amount: Number(walletRechargeAmount),
        token,
        patientName: user?.full_name,
        patientEmail: user?.email,
        patientPhone: user?.phone,
        onSuccess: async () => {
          toast.success("Wallet recharged successfully");
          setWalletRechargeOpen(false);
          const pendingCall = pendingAcceptCallRef.current;
          pendingAcceptCallRef.current = null;
          setWalletCheck(null);
          setIncomingCall(pendingCall);
          if (pendingCall) {
            setTimeout(() => {
              void acceptIncomingCall();
            }, 150);
          }
        },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Wallet recharge failed");
    } finally {
      setWalletRecharging(false);
    }
  };

  const rejectIncomingCall = () => {
    if (!incomingCall) return;
    socketRef.current.emit("call-rejected", {
      appointment_id: incomingCall.appointmentId,
      doctor_id: incomingCall.doctorId,
      patient_id: incomingCall.patientId,
      caller_role: incomingCall.callerRole,
      reason:
        incomingCall.callerRole === "doctor"
          ? "Patient rejected the call"
          : "Doctor rejected the call",
    });
    setIncomingCall(null);
  };

  const isOnVideoCallPage = useMemo(
    () => location.pathname.startsWith("/appointments/video-call/"),
    [location.pathname],
  );

  const openCallPage = () => {
    if (!activeCall) return;

    navigate(
      `/appointments/video-call/${activeCall.appointmentId}${
        activeCall.roomId ? `?roomId=${encodeURIComponent(activeCall.roomId)}` : ""
      }`,
    );
  };

  const startWidgetDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragStateRef.current = {
      pointerId: event.pointerId,
      offsetX: event.clientX - widgetPosition.x,
      offsetY: event.clientY - widgetPosition.y,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onWidgetDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current || dragStateRef.current.pointerId !== event.pointerId) {
      return;
    }

    setWidgetPosition(
      clampWidgetPosition({
        x: event.clientX - dragStateRef.current.offsetX,
        y: event.clientY - dragStateRef.current.offsetY,
      }),
    );
  };

  const stopWidgetDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current || dragStateRef.current.pointerId !== event.pointerId) {
      return;
    }

    dragStateRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <>
      {incomingCall ? (
        <div className="fixed inset-x-4 top-20 z-[120] mx-auto max-w-md">
          <Card className="border-primary/20 shadow-2xl">
            <CardContent className="space-y-4 p-4">
              <div>
                <p className="text-base font-semibold">Incoming Video Call</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {incomingCall.callerName} is calling you.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {incomingCall.appointmentDate || "-"}{" "}
                  {incomingCall.appointmentTime || ""}
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={rejectIncomingCall}>
                  <PhoneOff className="mr-2 h-4 w-4" />
                  Reject
                </Button>
                <Button onClick={() => void acceptIncomingCall()} disabled={walletCheckLoading}>
                  <Phone className="mr-2 h-4 w-4" />
                  {walletCheckLoading ? "Checking..." : "Accept"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {activeCall && !isOnVideoCallPage ? (
        <div
          className="fixed z-[110] w-[280px] touch-none select-none"
          style={{ left: widgetPosition.x, top: widgetPosition.y }}
        >
          <Card className="overflow-hidden border-primary/20 bg-background/95 shadow-2xl backdrop-blur">
            <div
              className="flex cursor-grab items-center justify-between border-b bg-slate-950/95 px-3 py-2 text-white active:cursor-grabbing"
              onPointerDown={startWidgetDrag}
              onPointerMove={onWidgetDrag}
              onPointerUp={stopWidgetDrag}
              onPointerCancel={stopWidgetDrag}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">Live Video Call</p>
                <p className="truncate text-xs text-white/70">
                  {activeCall.label || "Consultation in progress"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openCallPage}
              className="relative block h-[144px] w-full overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-black text-left transition hover:brightness-110"
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(45,212,191,0.18),transparent_35%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.18),transparent_30%)]" />
              <div className="absolute inset-0 z-0 flex items-center justify-center">
                {widgetStream ? (
                  <PersistentCallVideo stream={widgetStream} />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/10">
                    <Video className="h-7 w-7 text-white" />
                  </div>
                )}
              </div>
              <div className="absolute left-3 top-3 z-10 inline-flex items-center gap-2 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-emerald-300 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {remoteConnected ? "Call Active" : "Reconnecting"}
              </div>
              <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pb-3 pt-10 text-white">
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      Tap to return to call
                    </p>
                    <p className="truncate text-[11px] text-white/70">
                      Mini widget stays visible on every page
                    </p>
                  </div>
                  <Maximize2 className="h-4 w-4 shrink-0 text-white/80" />
                </div>
              </div>
            </button>
          </Card>
        </div>
      ) : null}

      <Dialog open={walletRechargeOpen} onOpenChange={setWalletRechargeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              Recharge Wallet
            </DialogTitle>
            <DialogDescription>
              Your wallet balance is not enough for this call. Pay securely through Razorpay to recharge.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {walletCheck ? (
              <div className="rounded-xl border bg-muted/30 p-3 text-sm">
                <p>Current Balance: ₹{walletCheck.wallet_balance.toFixed(2)}</p>
                <p>Required Amount: ₹{walletCheck.required_amount.toFixed(2)}</p>
                <p className="font-medium text-red-600">
                  Shortfall: ₹{Math.max(walletCheck.required_amount - walletCheck.wallet_balance, 0).toFixed(2)}
                </p>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="incoming_wallet_amount">Amount</Label>
              <Input
                id="incoming_wallet_amount"
                type="number"
                min="1"
                step="0.01"
                value={walletRechargeAmount}
                onChange={(event) => setWalletRechargeAmount(event.target.value)}
                placeholder="Enter recharge amount"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setWalletRechargeOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void handleWalletRecharge()}
                disabled={
                  walletRecharging ||
                  Number(walletRechargeAmount || 0) <= 0
                }
              >
                <IndianRupee className="mr-2 h-4 w-4" />
                {walletRecharging ? "Recharging..." : "Recharge & Join"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
