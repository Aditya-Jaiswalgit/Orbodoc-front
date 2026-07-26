import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpDown,
  FilePenLine,
  Mic,
  MicOff,
  Pill,
  Plus,
  PhoneOff,
  Video,
  VideoOff,
  Trash2,
  X,
} from "lucide-react";
import { setActiveCallSession } from "@/components/calls/GlobalCallOverlay";
import {
  PrescriptionLoadingState,
  VideoCallLoadingState,
} from "@/components/loading/BrandedLoaders";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { RefreshButton } from "@/components/common/RefreshButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { API_ROOT } from "@/config/api";
import { cn } from "@/lib/utils";
import { getVideoCallSocket } from "@/services/video-call/socket";
import { toast } from "sonner";

type AppointmentPayload = {
  id: string | number;
  patient_id?: string | number | null;
  doctor_id?: string | number | null;
  patient_name?: string | null;
  doctor_name?: string | null;
  appointment_date?: string | null;
  appointment_time?: string | null;
  consultation_mode?: string | null;
  video_room_id?: string | null;
  call_started_at?: string | null;
  doctor_type?: string | null;
  video_rate_per_minute?: number | null;
};

type PaymentSessionPayload = {
  status?: string | null;
  billing_model?: string | null;
  reserved_amount?: number | null;
  final_amount?: number | null;
  call_started_at?: string | null;
};

type PaymentQuotePayload = {
  rate_per_minute?: number | null;
  grace_seconds?: number | null;
};

type PrescriptionMedicineItem = {
  id?: string | number;
  medicine_id?: string | number | null;
  medicine_name: string;
  dosage?: string | null;
  frequency?: string | null;
  duration?: string | null;
  quantity?: number;
  instruction?: string | null;
};

type PrescriptionPayload = {
  id: string | number;
  appointment_id?: string | number | null;
  patient_id?: string | number | null;
  doctor_id?: string | number | null;
  doctor_name?: string | null;
  symptoms?: string | null;
  diagnosis?: string | null;
  advice?: string | null;
  follow_up_days?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  items?: PrescriptionMedicineItem[];
};

type PrescriptionDraft = {
  symptoms: string;
  diagnosis: string;
  advice: string;
  follow_up_days: number;
  items: PrescriptionMedicineItem[];
};

const emptyMedicineItem = (): PrescriptionMedicineItem => ({
  medicine_name: "",
  dosage: "",
  frequency: "",
  duration: "",
  quantity: 1,
  instruction: "",
});

const emptyPrescriptionDraft = (): PrescriptionDraft => ({
  symptoms: "",
  diagnosis: "",
  advice: "",
  follow_up_days: 0,
  items: [emptyMedicineItem()],
});

const toPrescriptionDraft = (
  prescription?: PrescriptionPayload | null,
): PrescriptionDraft => ({
  symptoms: String(prescription?.symptoms || ""),
  diagnosis: String(prescription?.diagnosis || ""),
  advice: String(prescription?.advice || ""),
  follow_up_days: Number(prescription?.follow_up_days || 0),
  items:
    prescription?.items && prescription.items.length > 0
      ? prescription.items.map((item) => ({
          id: item.id,
          medicine_id: item.medicine_id ?? null,
          medicine_name: String(item.medicine_name || ""),
          dosage: String(item.dosage || ""),
          frequency: String(item.frequency || ""),
          duration: String(item.duration || ""),
          quantity: Number(item.quantity || 1),
          instruction: String(item.instruction || ""),
        }))
      : [emptyMedicineItem()],
});

const rtcConfig: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export default function VideoCallRoomPage() {
  const { appointmentId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const token = sessionStorage.getItem("token") || "";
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
    (user as { patient_id?: string | number; user_id?: string | number; id?: string | number } | null)
      ?.patient_id ??
      (user as { patient_id?: string | number; user_id?: string | number; id?: string | number } | null)
        ?.user_id ??
      (user as { patient_id?: string | number; user_id?: string | number; id?: string | number } | null)
        ?.id ??
      "",
  ).trim();
  const isPatient = userType === "patient";
  const autoCall = searchParams.get("autocall") === "1";
  const callerRole = searchParams.get("caller") === "doctor" ? "doctor" : "patient";
  const embedMode = searchParams.get("embed") === "1";

  const [appointment, setAppointment] = useState<AppointmentPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusText, setStatusText] = useState("Preparing video room...");
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [mediaWarning, setMediaWarning] = useState("");
  const [callAccepted, setCallAccepted] = useState(!autoCall);
  const [callRejected, setCallRejected] = useState(false);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [isLocalPrimary, setIsLocalPrimary] = useState(false);
  const [miniCallActive, setMiniCallActive] = useState(false);
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);
  const [prescriptionSaving, setPrescriptionSaving] = useState(false);
  const [prescriptionPanelOpen, setPrescriptionPanelOpen] = useState(false);
  const [paymentSession, setPaymentSession] = useState<PaymentSessionPayload | null>(null);
  const [paymentQuote, setPaymentQuote] = useState<PaymentQuotePayload | null>(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [rechargeDialogOpen, setRechargeDialogOpen] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState("500");
  const [rechargeReference, setRechargeReference] = useState("");
  const [walletSaving, setWalletSaving] = useState(false);
  const [currentPrescription, setCurrentPrescription] =
    useState<PrescriptionPayload | null>(null);
  const [prescriptionDraft, setPrescriptionDraft] =
    useState<PrescriptionDraft>(emptyPrescriptionDraft);
  const [prescriptionDirty, setPrescriptionDirty] = useState(false);

  const socketRef = useRef(getVideoCallSocket());
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceCandidatesRef = useRef<Map<string, RTCIceCandidateInit[]>>(
    new Map(),
  );
  const joinedRoomRef = useRef(false);
  const miniCallPreferenceRef = useRef(false);

  const roomId = useMemo(
    () => String(appointment?.video_room_id || searchParams.get("roomId") || "").trim(),
    [appointment?.video_room_id, searchParams],
  );
  const canManagePrescription = roleName === "doctor";
  const participantLabel = isPatient
    ? appointment?.doctor_name || "Doctor"
    : appointment?.patient_name || "Patient";

  const fetchAppointment = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${API_ROOT}/appointments/${encodeURIComponent(appointmentId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to load appointment");
      }
      const nextAppointment =
        result?.data?.appointment || result?.appointment || result?.data || null;
      if (!nextAppointment) {
        throw new Error("Appointment not found");
      }
      if (String(nextAppointment.consultation_mode || "") !== "video") {
        throw new Error("This is not a video consultation appointment");
      }
      setAppointment(nextAppointment);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load appointment",
      );
      navigate("/appointments");
    } finally {
      setLoading(false);
    }
  }, [appointmentId, navigate, token]);

  const fetchPaymentStatus = useCallback(async () => {
    if (!appointmentId || !token) return;
    try {
      const response = await fetch(
        `${API_ROOT}/video-payments/${encodeURIComponent(appointmentId)}/status`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) return;
      setPaymentSession(result?.data?.session || null);
      setPaymentQuote(result?.data?.quote || null);
    } catch {
      // non-blocking
    }
  }, [appointmentId, token]);

  const fetchWalletBalance = useCallback(async () => {
    if (!isPatient || !token) return;
    try {
      const response = await fetch(`${API_ROOT}/wallet/balance`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) return;
      setWalletBalance(Number(result?.data?.balance || 0));
    } catch {
      // non-blocking
    }
  }, [isPatient, token]);

  const fetchPrescription = useCallback(
    async (preserveDirtyDraft = true) => {
      if (!appointmentId || !token) return;
      try {
        setPrescriptionLoading(true);
        const listResponse = await fetch(
          `${API_ROOT}/prescriptions?appointment_id=${encodeURIComponent(
            appointmentId,
          )}&limit=10`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );
        const listResult = await listResponse.json().catch(() => ({}));
        if (!listResponse.ok || !listResult?.success) {
          throw new Error(
            listResult?.message || "Failed to fetch prescription",
          );
        }
        const rows = Array.isArray(listResult?.data?.data)
          ? listResult.data.data
          : Array.isArray(listResult?.data)
            ? listResult.data
            : [];
        const match = rows.find(
          (row: { appointment_id?: string | number; id?: string | number }) =>
            String(row?.appointment_id || "") === String(appointmentId),
        );

        if (!match?.id) {
          setCurrentPrescription(null);
          if (!preserveDirtyDraft || !prescriptionDirty) {
            setPrescriptionDraft(emptyPrescriptionDraft());
          }
          return;
        }

        const detailResponse = await fetch(
          `${API_ROOT}/prescriptions/${encodeURIComponent(String(match.id))}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );
        const detailResult = await detailResponse.json().catch(() => ({}));
        if (!detailResponse.ok || !detailResult?.success) {
          throw new Error(
            detailResult?.message || "Failed to fetch prescription details",
          );
        }
        const nextPrescription =
          detailResult?.data?.prescription || detailResult?.data || null;
        setCurrentPrescription(nextPrescription);
        if (!preserveDirtyDraft || !prescriptionDirty) {
          setPrescriptionDraft(toPrescriptionDraft(nextPrescription));
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to fetch prescription",
        );
      } finally {
        setPrescriptionLoading(false);
      }
    },
    [appointmentId, prescriptionDirty, token],
  );

  const attachLocalTracks = useCallback((pc: RTCPeerConnection) => {
    const localStream = localStreamRef.current;
    if (!localStream) return;
    localStream.getTracks().forEach((track) => {
      pc.addTrack(track, localStream);
    });
  }, []);

  const ensureLocalStream = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      setMediaWarning("");
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      return stream;
    } catch {
      try {
        const audioOnlyStream = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: true,
        });
        localStreamRef.current = audioOnlyStream;
        setMediaWarning("Camera unavailable. Joined with audio only.");
        toast.warning("Camera unavailable. Joined with audio only.");
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = null;
        }
        return audioOnlyStream;
      } catch {
        setMediaWarning(
          "Camera and microphone unavailable. Trying to join in listen mode.",
        );
        toast.warning(
          "Camera and microphone unavailable. Trying to join in listen mode.",
        );
        return null;
      }
    }
  }, []);

  const createPeerConnection = useCallback(
    async (peerId: string) => {
      let existing = peerConnectionsRef.current.get(peerId);
      if (existing) return existing;

      await ensureLocalStream();
      const pc = new RTCPeerConnection(rtcConfig);
      attachLocalTracks(pc);

      pc.onicecandidate = (event) => {
        if (!event.candidate || !roomId) return;
        socketRef.current.emit("ice-candidate", {
          video_room_id: roomId,
          candidate: event.candidate,
          targetSocketId: peerId,
        });
      };

      pc.ontrack = (event) => {
        const [stream] = event.streams;
        if (remoteVideoRef.current && stream) {
          remoteVideoRef.current.srcObject = stream;
          setRemoteConnected(true);
          setStatusText("Video call connected");
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setRemoteConnected(true);
          setStatusText("Video call connected");
        }
      };

      peerConnectionsRef.current.set(peerId, pc);
      return pc;
    },
    [attachLocalTracks, ensureLocalStream, roomId],
  );

  const flushPendingIceCandidates = useCallback(async (peerId: string) => {
    const pc = peerConnectionsRef.current.get(peerId);
    if (!pc?.remoteDescription) return;

    const pending = pendingIceCandidatesRef.current.get(peerId) || [];
    if (!pending.length) return;

    for (const candidate of pending) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }

    pendingIceCandidatesRef.current.delete(peerId);
  }, []);

  const joinRoom = useCallback(async () => {
    if (!roomId || joinedRoomRef.current) return;
    await ensureLocalStream();
    joinedRoomRef.current = true;
    setStatusText("Joining video room...");
    if (appointment) {
      setActiveCallSession({
        appointmentId: String(appointment.id),
        roomId,
        label: participantLabel,
        caller: callerRole,
        acceptedAt: Date.now(),
      });
    }
    socketRef.current.emit("join-room", { video_room_id: roomId });
  }, [appointment, callerRole, ensureLocalStream, participantLabel, roomId]);

  const handleEndCall = useCallback(async () => {
    if (roomId && appointment) {
      socketRef.current.emit("call-ended", {
        appointment_id: appointment.id,
        video_room_id: roomId,
        doctor_id: appointment.doctor_id,
        patient_id: appointment.patient_id,
        ended_by: isPatient ? "patient" : "doctor",
      });
    }
    setActiveCallSession(null);

    if (appointmentId) {
      try {
        await fetch(`${API_ROOT}/appointments/${appointmentId}/end-call`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      } catch {
        // keep UX moving even if the persistence endpoint fails
      }
    }

    navigate("/appointments");
  }, [appointment, appointmentId, isPatient, navigate, roomId, token]);

  useEffect(() => {
    void fetchAppointment();
  }, [fetchAppointment]);

  useEffect(() => {
    void fetchPaymentStatus();
  }, [fetchPaymentStatus]);

  useEffect(() => {
    void fetchWalletBalance();
  }, [fetchWalletBalance]);

  const handleWalletRecharge = useCallback(async () => {
    try {
      setWalletSaving(true);
      const response = await fetch(`${API_ROOT}/wallet/recharge`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: Number(rechargeAmount),
          paymentGatewayRef: rechargeReference,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Wallet recharge failed");
      }
      toast.success("Wallet recharged successfully");
      setRechargeReference("");
      setRechargeDialogOpen(false);
      await fetchWalletBalance();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Wallet recharge failed");
    } finally {
      setWalletSaving(false);
    }
  }, [fetchWalletBalance, rechargeAmount, rechargeReference, token]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!userId) return;
    socket.emit("register-user", { userType, userId });
  }, [userId, userType]);

  useEffect(() => {
    const socket = socketRef.current;

    const onRoomJoined = async ({ peers = [] }: { peers?: string[] }) => {
      setStatusText(
        peers.length
          ? "Connecting with participant..."
          : "Waiting for the other participant...",
      );

      for (const peerId of peers) {
        try {
          const pc = await createPeerConnection(peerId);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit("offer", {
            video_room_id: roomId,
            offer,
            targetSocketId: peerId,
          });
        } catch {
          toast.error("Failed to connect video call");
        }
      }
    };

    const onPeerJoined = ({ socketId }: { socketId: string }) => {
      void createPeerConnection(socketId);
      setStatusText("Participant joined. Connecting...");
    };

    const onOffer = async ({
      socketId,
      offer,
    }: {
      socketId: string;
      offer: RTCSessionDescriptionInit;
    }) => {
      try {
        const pc = await createPeerConnection(socketId);
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        await flushPendingIceCandidates(socketId);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("answer", {
          video_room_id: roomId,
          answer,
          targetSocketId: socketId,
        });
      } catch {
        toast.error("Failed to accept call offer");
      }
    };

    const onAnswer = async ({
      socketId,
      answer,
    }: {
      socketId: string;
      answer: RTCSessionDescriptionInit;
    }) => {
      const pc = peerConnectionsRef.current.get(socketId);
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
      await flushPendingIceCandidates(socketId);
    };

    const onIceCandidate = async ({
      socketId,
      candidate,
    }: {
      socketId: string;
      candidate: RTCIceCandidateInit;
    }) => {
      const pc = await createPeerConnection(socketId);
      if (!pc.remoteDescription) {
        const pending = pendingIceCandidatesRef.current.get(socketId) || [];
        pending.push(candidate);
        pendingIceCandidatesRef.current.set(socketId, pending);
        return;
      }
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    };

    const onCallAccepted = (payload: {
      appointment_id?: string | number;
      video_room_id?: string;
    }) => {
      if (String(payload.appointment_id || "") !== String(appointmentId)) return;
      setCallAccepted(true);
      setStatusText("Doctor accepted. Joining room...");
    };

    const onCallRejected = (payload: {
      appointment_id?: string | number;
      reason?: string;
    }) => {
      if (String(payload.appointment_id || "") !== String(appointmentId)) return;
      setCallRejected(true);
      setStatusText(payload.reason || "Doctor declined the call");
      toast.error(payload.reason || "Doctor declined the call");
    };

    const onCallEnded = (payload: { appointment_id?: string | number }) => {
      if (String(payload.appointment_id || "") !== String(appointmentId)) return;
      setActiveCallSession(null);
      toast.info("Call ended");
      navigate("/appointments");
    };

    socket.on("room-joined", onRoomJoined);
    socket.on("peer-joined", onPeerJoined);
    socket.on("offer", onOffer);
    socket.on("answer", onAnswer);
    socket.on("ice-candidate", onIceCandidate);
    socket.on("call-accepted", onCallAccepted);
    socket.on("call-rejected", onCallRejected);
    socket.on("call-ended", onCallEnded);

    return () => {
      socket.off("room-joined", onRoomJoined);
      socket.off("peer-joined", onPeerJoined);
      socket.off("offer", onOffer);
      socket.off("answer", onAnswer);
      socket.off("ice-candidate", onIceCandidate);
      socket.off("call-accepted", onCallAccepted);
      socket.off("call-rejected", onCallRejected);
      socket.off("call-ended", onCallEnded);
    };
  }, [appointmentId, createPeerConnection, navigate, roomId]);

  useEffect(() => {
    if (!appointment || !roomId) return;

    if (autoCall) {
      setStatusText(
        callerRole === "doctor" ? "Calling patient..." : "Calling doctor...",
      );
      socketRef.current.emit(
        "incoming-call",
        {
          appointment_id: appointment.id,
          video_room_id: roomId,
          doctor_id: appointment.doctor_id,
          patient_id: appointment.patient_id,
          caller_name:
            callerRole === "doctor"
              ? appointment.doctor_name || "Doctor"
              : appointment.patient_name || "Patient",
          caller_role: callerRole,
          appointment_date: appointment.appointment_date,
          appointment_time: appointment.appointment_time,
        },
        (ack: { delivered?: boolean }) => {
          if (ack?.delivered === false) {
            setStatusText(
              callerRole === "doctor"
                ? "Patient is offline. Waiting for acceptance..."
                : "Doctor is offline. Waiting for acceptance...",
            );
          } else {
            setStatusText(
              callerRole === "doctor" ? "Ringing patient..." : "Ringing doctor...",
            );
          }
        },
      );
    }
  }, [appointment, autoCall, callerRole, roomId]);

  useEffect(() => {
    if (!appointment || !roomId || !callAccepted || callRejected) return;
    void joinRoom();
  }, [appointment, callAccepted, callRejected, joinRoom, roomId]);

  useEffect(() => {
    if (!appointment || !token) return;
    void fetchPrescription();
  }, [appointment, fetchPrescription, token]);

  useEffect(() => {
    return () => {
      if (document.pictureInPictureElement) {
        void document.exitPictureInPicture().catch(() => undefined);
      }
    };
  }, []);

  const toggleMute = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setIsMuted((prev) => !prev);
  };

  const toggleVideo = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setIsVideoOff((prev) => !prev);
  };

  const getMiniCallVideo = useCallback(() => {
    return remoteConnected ? remoteVideoRef.current : localVideoRef.current;
  }, [remoteConnected]);

  const openMiniCall = useCallback(async () => {
    const video = getMiniCallVideo();
    if (!video || typeof video.requestPictureInPicture !== "function") {
      toast.error("Mini call is not supported in this browser");
      return;
    }
    try {
      await video.requestPictureInPicture();
      setMiniCallActive(true);
      miniCallPreferenceRef.current = true;
    } catch {
      toast.error("Unable to open mini call window");
    }
  }, [getMiniCallVideo]);

  const closeMiniCall = useCallback(async () => {
    miniCallPreferenceRef.current = false;
    if (document.pictureInPictureElement) {
      try {
        await document.exitPictureInPicture();
      } catch {
        // Ignore browser PiP exit failures.
      }
    }
    setMiniCallActive(false);
  }, []);

  useEffect(() => {
    const syncMiniCallState = () => {
      setMiniCallActive(Boolean(document.pictureInPictureElement));
    };

    document.addEventListener("enterpictureinpicture", syncMiniCallState);
    document.addEventListener("leavepictureinpicture", syncMiniCallState);

    return () => {
      document.removeEventListener(
        "enterpictureinpicture",
        syncMiniCallState,
      );
      document.removeEventListener(
        "leavepictureinpicture",
        syncMiniCallState,
      );
    };
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.hidden &&
        callAccepted &&
        !callRejected &&
        !document.pictureInPictureElement &&
        remoteConnected
      ) {
        miniCallPreferenceRef.current = true;
        void openMiniCall();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );
  }, [callAccepted, callRejected, openMiniCall, remoteConnected]);

  useEffect(() => {
    if (!miniCallPreferenceRef.current || !remoteConnected) return;
    if (document.pictureInPictureElement) return;
    void openMiniCall();
  }, [openMiniCall, remoteConnected]);

  const updatePrescriptionDraft = (
    field: keyof Omit<PrescriptionDraft, "items">,
    value: string | number,
  ) => {
    setPrescriptionDirty(true);
    setPrescriptionDraft((prev) => ({
      ...prev,
      [field]: field === "follow_up_days" ? Number(value || 0) : value,
    }));
  };

  const updatePrescriptionItem = (
    index: number,
    field: keyof PrescriptionMedicineItem,
    value: string | number,
  ) => {
    setPrescriptionDirty(true);
    setPrescriptionDraft((prev) => ({
      ...prev,
      items: prev.items.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [field]:
                field === "quantity" ? Number(value || 0) : value,
            }
          : item,
      ),
    }));
  };

  const addPrescriptionItem = () => {
    setPrescriptionDirty(true);
    setPrescriptionDraft((prev) => ({
      ...prev,
      items: [...prev.items, emptyMedicineItem()],
    }));
  };

  const removePrescriptionItem = (index: number) => {
    setPrescriptionDirty(true);
    setPrescriptionDraft((prev) => ({
      ...prev,
      items:
        prev.items.length === 1
          ? [emptyMedicineItem()]
          : prev.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const resetPrescriptionDraft = () => {
    setPrescriptionDirty(false);
    setPrescriptionDraft(toPrescriptionDraft(currentPrescription));
  };

  const savePrescription = async () => {
    if (!appointment || !token) return;
    const validItems = prescriptionDraft.items
      .map((item) => ({
        ...item,
        medicine_name: String(item.medicine_name || "").trim(),
        dosage: String(item.dosage || "").trim(),
        frequency: String(item.frequency || "").trim(),
        duration: String(item.duration || "").trim(),
        instruction: String(item.instruction || "").trim(),
        quantity: Number(item.quantity || 0),
      }))
      .filter((item) => item.medicine_name);

    if (!validItems.length) {
      toast.error("At least one medicine item is required");
      return;
    }

    const payload = {
      appointment_id: String(appointment.id),
      patient_id: String(appointment.patient_id || ""),
      doctor_id: String(appointment.doctor_id || ""),
      symptoms: prescriptionDraft.symptoms.trim(),
      diagnosis: prescriptionDraft.diagnosis.trim(),
      advice: prescriptionDraft.advice.trim(),
      follow_up_days: Number(prescriptionDraft.follow_up_days || 0),
      items: validItems,
      tests: [],
    };

    if (!payload.patient_id) {
      toast.error("Patient not found for this appointment");
      return;
    }

    try {
      setPrescriptionSaving(true);
      const url = currentPrescription?.id
        ? `${API_ROOT}/prescriptions/${encodeURIComponent(
            String(currentPrescription.id),
          )}`
        : `${API_ROOT}/prescriptions`;
      const method = currentPrescription?.id ? "PUT" : "POST";
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to save prescription");
      }
      toast.success(
        currentPrescription?.id
          ? "Prescription updated"
          : "Prescription created",
      );
      setPrescriptionDirty(false);
      setPrescriptionPanelOpen(false);
      await fetchPrescription(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to save prescription",
      );
    } finally {
      setPrescriptionSaving(false);
    }
  };

  const primaryVideoRef = isLocalPrimary ? localVideoRef : remoteVideoRef;
  const secondaryVideoRef = isLocalPrimary ? remoteVideoRef : localVideoRef;
  const primaryLabel = isLocalPrimary ? "You" : participantLabel;
  const secondaryLabel = isLocalPrimary ? participantLabel : "You";
  const primaryWaiting = !isLocalPrimary && !remoteConnected;
  const secondaryWaiting = isLocalPrimary && !remoteConnected;
  const showPrescriptionSplit = prescriptionPanelOpen && !embedMode;

  const pageContent = (
    <div className={cn("space-y-4 sm:space-y-6", embedMode && "space-y-3")}>
          <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <h1
                className={cn(
                  "font-bold leading-tight",
                  embedMode ? "text-base text-white" : "text-3xl sm:text-4xl lg:text-2xl",
                )}
              >
                Video Consultation
              </h1>
              <p
                className={cn(
                  "mt-1 text-sm sm:text-base",
                  embedMode ? "text-white/70" : "text-muted-foreground",
                )}
              >
                {statusText}
              </p>
              {mediaWarning ? (
                <p
                  className={cn(
                    "mt-1 text-sm sm:text-base",
                    embedMode ? "text-amber-300" : "text-amber-600",
                  )}
                >
                  {mediaWarning}
                </p>
              ) : null}
            </div>
            {!embedMode ? (
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => navigate("/appointments")}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Appointments
              </Button>
            ) : null}
          </div>

        {loading ? (
          <Card>
            <CardContent>
              <VideoCallLoadingState />
            </CardContent>
          </Card>
        ) : (
          <>
            <div
              className={cn(
                "grid gap-6 xl:items-stretch",
                showPrescriptionSplit
                  ? "grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(420px,46%)]"
                  : "grid-cols-1",
              )}
            >
              <div className="min-w-0 space-y-4 sm:space-y-6">
                <Card
                  className={cn(
                    embedMode && "border-white/10 bg-slate-950 text-white",
                    showPrescriptionSplit &&
                      "xl:flex xl:flex-col",
                  )}
                >
                  <CardHeader className={cn("pb-4", embedMode && "space-y-1 pb-3")}>
                    <CardTitle className="break-words text-2xl leading-tight sm:text-3xl lg:text-2xl">
                      {isPatient
                        ? `Doctor: ${appointment?.doctor_name || "-"}`
                        : `Patient: ${appointment?.patient_name || "-"}`}
                    </CardTitle>
                  </CardHeader>
                  <CardContent
                    className={cn(
                      showPrescriptionSplit &&
                        "flex h-full flex-col",
                    )}
                  >
                    <div className="relative overflow-hidden rounded-2xl border bg-black shadow-sm">
                      <video
                        ref={primaryVideoRef}
                        autoPlay
                        playsInline
                        muted={isLocalPrimary}
                        className={cn(
                          "w-full object-cover",
                          embedMode
                            ? "h-[180px] sm:h-[220px]"
                            : "",
                          showPrescriptionSplit
                            ? "h-[260px] sm:h-[340px] md:h-[420px] xl:h-[620px]"
                            : "h-[260px] sm:h-[340px] md:h-[420px] xl:h-[520px]",
                        )}
                      />
                      {primaryWaiting ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/70 px-6 text-center text-sm text-white/80">
                          Waiting for participant...
                        </div>
                      ) : null}
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pb-3 pt-10 text-white sm:px-4 sm:pb-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">{primaryLabel}</p>
                          <p className="text-xs text-white/70">
                            {primaryWaiting ? "Connecting..." : "Live video"}
                          </p>
                        </div>
                        {!embedMode ? (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="hidden border-white/15 bg-white/10 text-white hover:bg-white/20 sm:inline-flex"
                            onClick={() => setIsLocalPrimary((prev) => !prev)}
                          >
                            <ArrowUpDown className="mr-2 h-4 w-4" />
                            Swap View
                          </Button>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        className={cn(
                          "absolute bottom-4 right-4 overflow-hidden rounded-2xl border border-white/20 bg-black text-left shadow-2xl transition hover:scale-[1.02]",
                          embedMode ? "w-[104px]" : "w-[96px] sm:w-[132px] lg:w-[168px]",
                        )}
                        onClick={() => setIsLocalPrimary((prev) => !prev)}
                        aria-label="Switch self and participant video view"
                      >
                        <div className="relative">
                          <video
                            ref={secondaryVideoRef}
                            autoPlay
                            playsInline
                            muted={!isLocalPrimary}
                            className={cn(
                              "w-full object-cover",
                              embedMode ? "h-[76px]" : "h-[72px] sm:h-[92px] lg:h-[112px]",
                            )}
                          />
                          {secondaryWaiting ? (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/75 px-3 text-center text-[11px] text-white/75">
                              Waiting...
                            </div>
                          ) : null}
                        </div>
                        <div className="bg-black/90 px-3 py-2 text-white">
                          <p className="truncate text-[11px] font-medium sm:text-xs">
                            {secondaryLabel}
                          </p>
                          {!embedMode ? (
                            <p className="hidden text-[11px] text-white/65 sm:block">
                              Tap to swap
                            </p>
                          ) : null}
                        </div>
                      </button>
                    </div>

                    <div
                      className={cn(
                        "mt-4 flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between",
                        embedMode
                          ? "border-white/10 bg-white/5 text-white"
                          : "bg-muted/20",
                      )}
                    >
                      <span className="text-sm text-muted-foreground">
                        {remoteConnected
                          ? "Both participants are connected."
                          : "Waiting for the other participant to join."}
                      </span>
                      {!embedMode ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="w-full sm:w-auto"
                          onClick={() => setIsLocalPrimary((prev) => !prev)}
                        >
                          <ArrowUpDown className="mr-2 h-4 w-4" />
                          Switch layout
                        </Button>
                      ) : null}
                    </div>
                    <div
                      className={cn(
                        "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center",
                        showPrescriptionSplit ? "mt-auto pt-6" : "mt-6",
                        embedMode && "mt-4 pt-0",
                      )}
                    >
                      <Button
                        variant={embedMode ? "secondary" : "outline"}
                        size={embedMode ? "sm" : "default"}
                        className="w-full lg:w-auto"
                        onClick={toggleMute}
                      >
                        {isMuted ? (
                          <MicOff className="mr-2 h-4 w-4" />
                        ) : (
                          <Mic className="mr-2 h-4 w-4" />
                        )}
                        {isMuted ? "Unmute" : "Mute"}
                      </Button>
                      <Button
                        variant={embedMode ? "secondary" : "outline"}
                        size={embedMode ? "sm" : "default"}
                        className="w-full lg:w-auto"
                        onClick={toggleVideo}
                      >
                        {isVideoOff ? (
                          <VideoOff className="mr-2 h-4 w-4" />
                        ) : (
                          <Video className="mr-2 h-4 w-4" />
                        )}
                        {isVideoOff ? "Turn Video On" : "Turn Video Off"}
                      </Button>
                      <Button
                        size={embedMode ? "sm" : "default"}
                        variant="destructive"
                        className="w-full lg:w-auto"
                        onClick={() => void handleEndCall()}
                      >
                        <PhoneOff className="mr-2 h-4 w-4" />
                        End Call
                      </Button>
                      {!embedMode ? (
                        <>
                          <Button
                            variant={miniCallActive ? "default" : "outline"}
                            className="w-full lg:w-auto"
                            onClick={() =>
                              miniCallActive ? void closeMiniCall() : void openMiniCall()
                            }
                          >
                            <Video className="mr-2 h-4 w-4" />
                            {miniCallActive ? "Close Mini Call" : "Mini Call"}
                          </Button>
                          <Button
                            variant={prescriptionPanelOpen ? "default" : "outline"}
                            className="w-full lg:w-auto"
                            onClick={() => setPrescriptionPanelOpen((prev) => !prev)}
                          >
                            <FilePenLine className="mr-2 h-4 w-4" />
                            {canManagePrescription
                              ? currentPrescription?.id
                                ? "Update Prescription"
                                : "Add Prescription"
                              : "View Prescription"}
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {showPrescriptionSplit ? (
                <Card className="min-w-0 overflow-hidden">
                  <CardHeader className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
                    <div className="flex items-start justify-between gap-3 sm:gap-4">
                      <div className="min-w-0">
                        <CardTitle className="break-words text-xl sm:text-2xl">
                          {canManagePrescription
                            ? currentPrescription?.id
                              ? "Edit Prescription During Call"
                              : "Write Prescription During Call"
                            : "Prescription Shared During Call"}
                        </CardTitle>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {canManagePrescription
                            ? "Doctor can add or update prescription here. Patient sees the latest saved version on this screen."
                            : "Latest saved prescription from the doctor appears here automatically."}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setPrescriptionPanelOpen(false)}
                        aria-label="Close prescription panel"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 px-3 pb-4 pt-4 sm:space-y-5 sm:px-6 sm:pb-6 sm:pt-6">
                  <div className="flex flex-col gap-3 rounded-xl border bg-muted/20 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                    <div className="min-w-0 text-sm text-muted-foreground">
                      {prescriptionLoading ? (
                        <PrescriptionLoadingState label="Syncing latest prescription..." />
                      ) : canManagePrescription ? (
                        "Open and close this side panel anytime during the call."
                      ) : (
                        "Prescription updates appear here without ending the call."
                      )}
                    </div>
                    <RefreshButton onRefresh={() => fetchPrescription(false)} loading={prescriptionLoading} size="sm" />
                  </div>

                  {canManagePrescription ? (
                    <div className="space-y-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="min-w-0 space-y-2">
                          <Label htmlFor="call-rx-follow-up">
                            Follow-up Days
                          </Label>
                          <Input
                            id="call-rx-follow-up"
                            type="number"
                            min="0"
                            value={prescriptionDraft.follow_up_days}
                            onChange={(event) =>
                              updatePrescriptionDraft(
                                "follow_up_days",
                                event.target.value,
                              )
                            }
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        <div className="min-w-0 space-y-2">
                          <Label htmlFor="call-rx-symptoms">Symptoms</Label>
                          <Textarea
                            id="call-rx-symptoms"
                            rows={4}
                            className="min-h-[120px]"
                            value={prescriptionDraft.symptoms}
                            onChange={(event) =>
                              updatePrescriptionDraft(
                                "symptoms",
                                event.target.value,
                              )
                            }
                            placeholder="Enter symptoms"
                          />
                        </div>
                        <div className="min-w-0 space-y-2">
                          <Label htmlFor="call-rx-diagnosis">Diagnosis</Label>
                          <Textarea
                            id="call-rx-diagnosis"
                            rows={4}
                            className="min-h-[120px]"
                            value={prescriptionDraft.diagnosis}
                            onChange={(event) =>
                              updatePrescriptionDraft(
                                "diagnosis",
                                event.target.value,
                              )
                            }
                            placeholder="Enter diagnosis"
                          />
                        </div>
                        <div className="min-w-0 space-y-2">
                          <Label htmlFor="call-rx-advice">Advice</Label>
                          <Textarea
                            id="call-rx-advice"
                            rows={4}
                            className="min-h-[120px]"
                            value={prescriptionDraft.advice}
                            onChange={(event) =>
                              updatePrescriptionDraft(
                                "advice",
                                event.target.value,
                              )
                            }
                            placeholder="Enter medical advice"
                          />
                        </div>
                      </div>

                      <div className="space-y-3 rounded-xl border p-3 sm:p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <p className="font-medium">Medicine Items</p>
                            <p className="text-sm text-muted-foreground">
                              Add the medicines patient should follow after this consultation.
                            </p>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            className="w-full sm:w-auto"
                            onClick={addPrescriptionItem}
                          >
                            <Plus className="mr-2 h-4 w-4" />
                            Add Medicine
                          </Button>
                        </div>

                        <div className="space-y-3">
                          {prescriptionDraft.items.map((item, index) => (
                            <div
                              key={String(item.id || `item-${index}`)}
                              className="rounded-xl border p-3 sm:p-4"
                            >
                              <div className="mb-3 flex items-center justify-between gap-3">
                                <p className="min-w-0 break-words font-medium">
                                  Medicine #{index + 1}
                                </p>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="shrink-0"
                                  onClick={() => removePrescriptionItem(index)}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                                <div className="min-w-0 space-y-2 xl:col-span-2">
                                  <Label>Medicine Name</Label>
                                  <Input
                                    className="w-full"
                                    value={item.medicine_name}
                                    onChange={(event) =>
                                      updatePrescriptionItem(
                                        index,
                                        "medicine_name",
                                        event.target.value,
                                      )
                                    }
                                    placeholder="e.g. Paracetamol 500"
                                  />
                                </div>
                                <div className="min-w-0 space-y-2">
                                  <Label>Dosage</Label>
                                  <Input
                                    className="w-full"
                                    value={String(item.dosage || "")}
                                    onChange={(event) =>
                                      updatePrescriptionItem(
                                        index,
                                        "dosage",
                                        event.target.value,
                                      )
                                    }
                                    placeholder="1 tab"
                                  />
                                </div>
                                <div className="min-w-0 space-y-2">
                                  <Label>Frequency</Label>
                                  <Input
                                    className="w-full"
                                    value={String(item.frequency || "")}
                                    onChange={(event) =>
                                      updatePrescriptionItem(
                                        index,
                                        "frequency",
                                        event.target.value,
                                      )
                                    }
                                    placeholder="BD / TDS"
                                  />
                                </div>
                                <div className="min-w-0 space-y-2">
                                  <Label>Duration</Label>
                                  <Input
                                    className="w-full"
                                    value={String(item.duration || "")}
                                    onChange={(event) =>
                                      updatePrescriptionItem(
                                        index,
                                        "duration",
                                        event.target.value,
                                      )
                                    }
                                    placeholder="5 days"
                                  />
                                </div>
                              </div>
                              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                <div className="min-w-0 space-y-2">
                                  <Label>Quantity</Label>
                                  <Input
                                    className="w-full"
                                    type="number"
                                    min="1"
                                    value={Number(item.quantity || 1)}
                                    onChange={(event) =>
                                      updatePrescriptionItem(
                                        index,
                                        "quantity",
                                        event.target.value,
                                      )
                                    }
                                  />
                                </div>
                                <div className="min-w-0 space-y-2 sm:col-span-2 xl:col-span-3">
                                  <Label>Instruction</Label>
                                  <Input
                                    className="w-full"
                                    value={String(item.instruction || "")}
                                    onChange={(event) =>
                                      updatePrescriptionItem(
                                        index,
                                        "instruction",
                                        event.target.value,
                                      )
                                    }
                                    placeholder="After food / before sleep"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full sm:w-auto"
                          onClick={resetPrescriptionDraft}
                          disabled={!prescriptionDirty || prescriptionSaving}
                        >
                          Reset
                        </Button>
                        <Button
                          type="button"
                          className="w-full sm:w-auto"
                          onClick={() => void savePrescription()}
                          disabled={prescriptionSaving}
                        >
                          {prescriptionSaving ? (
                            <>
                              <Pill className="mr-2 h-4 w-4 animate-pulse" />
                              Saving...
                            </>
                          ) : currentPrescription?.id ? (
                            "Update Prescription"
                          ) : (
                            "Save Prescription"
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : currentPrescription ? (
                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-xl border bg-muted/20 p-4">
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">
                            Doctor
                          </p>
                          <p className="mt-1 font-medium">
                            {currentPrescription.doctor_name || appointment?.doctor_name || "-"}
                          </p>
                        </div>
                        <div className="rounded-xl border bg-muted/20 p-4">
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">
                            Follow-up
                          </p>
                          <p className="mt-1 font-medium">
                            {currentPrescription.follow_up_days ?? 0} days
                          </p>
                        </div>
                        <div className="rounded-xl border bg-muted/20 p-4 sm:col-span-2">
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">
                            Last Updated
                          </p>
                          <p className="mt-1 font-medium">
                            {currentPrescription.updated_at || currentPrescription.created_at
                              ? new Date(
                                  String(
                                    currentPrescription.updated_at ||
                                      currentPrescription.created_at,
                                  ),
                                ).toLocaleString()
                              : "-"}
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        <div className="rounded-xl border p-4">
                          <p className="text-sm font-semibold">Symptoms</p>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {currentPrescription.symptoms || "-"}
                          </p>
                        </div>
                        <div className="rounded-xl border p-4">
                          <p className="text-sm font-semibold">Diagnosis</p>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {currentPrescription.diagnosis || "-"}
                          </p>
                        </div>
                        <div className="rounded-xl border p-4">
                          <p className="text-sm font-semibold">Advice</p>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {currentPrescription.advice || "-"}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border p-4">
                        <p className="text-sm font-semibold">Medicines</p>
                        {currentPrescription.items &&
                        currentPrescription.items.length > 0 ? (
                          <div className="mt-3 grid gap-3 md:grid-cols-2">
                            {currentPrescription.items.map((item, index) => (
                              <div
                                key={String(item.id || `${item.medicine_name}-${index}`)}
                                className="rounded-lg border bg-muted/10 p-3"
                              >
                                <p className="font-medium">
                                  {item.medicine_name || "-"}
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {item.dosage || "-"} | {item.frequency || "-"} | {item.duration || "-"}
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  Qty: {item.quantity ?? 0}
                                  {item.instruction
                                    ? ` • ${item.instruction}`
                                    : ""}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-3 text-sm text-muted-foreground">
                            Doctor has not added medicines yet.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                      {canManagePrescription
                        ? "No prescription added yet. You can start writing it here during the consultation."
                        : "Doctor has not shared a prescription yet. It will appear here once saved."}
                    </div>
                  )}
                  </CardContent>
                </Card>
              ) : null}
            </div>
          </>
        )}

        <Dialog open={rechargeDialogOpen} onOpenChange={setRechargeDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Recharge Wallet</DialogTitle>
              <DialogDescription>
                Wallet top-up karein taaki call ke dauran billing continue rahe.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="call_recharge_amount">Amount</Label>
                <Input
                  id="call_recharge_amount"
                  type="number"
                  min="1"
                  value={rechargeAmount}
                  onChange={(event) => setRechargeAmount(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="call_recharge_reference">Payment Reference</Label>
                <Input
                  id="call_recharge_reference"
                  value={rechargeReference}
                  onChange={(event) => setRechargeReference(event.target.value)}
                  placeholder="Enter UPI/Card/Net Banking reference"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setRechargeDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" onClick={() => void handleWalletRecharge()} disabled={walletSaving}>
                  {walletSaving ? "Recharging..." : "Recharge Wallet"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
  );

  if (embedMode) {
    return (
      <div className="h-screen overflow-auto bg-slate-950 p-2">
        {pageContent}
      </div>
    );
  }

  return <DashboardLayout title="Video Call">{pageContent}</DashboardLayout>;
}
