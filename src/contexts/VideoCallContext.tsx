/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getVideoCallSocket } from "@/services/video-call/socket";

export type ActiveVideoCall = {
  appointmentId: string;
  roomId: string;
  label: string;
  caller: "patient" | "doctor";
  acceptedAt: number;
};

type JoinVideoCallInput = ActiveVideoCall;

type VideoCallContextValue = {
  activeCall: ActiveVideoCall | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  remoteConnected: boolean;
  sessionJoined: boolean;
  isMuted: boolean;
  isVideoOff: boolean;
  connectionStatus: string;
  setActiveCallMetadata: (call: ActiveVideoCall | null) => void;
  joinVideoCall: (call: JoinVideoCallInput) => Promise<MediaStream | null>;
  endVideoCallSession: () => void;
  toggleMute: () => void;
  toggleVideo: () => void;
};

const ACTIVE_CALL_STORAGE_KEY = "activeVideoCall";
const rtcConfig: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

const readStoredCall = (): ActiveVideoCall | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(ACTIVE_CALL_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ActiveVideoCall) : null;
  } catch {
    return null;
  }
};

const VideoCallContext = createContext<VideoCallContextValue | null>(null);

export function VideoCallProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef(getVideoCallSocket());
  const remoteAudioElementRef = useRef<HTMLAudioElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceCandidatesRef = useRef<Map<string, RTCIceCandidateInit[]>>(
    new Map(),
  );
  const activeCallRef = useRef<ActiveVideoCall | null>(readStoredCall());
  const joinedRoomRef = useRef("");

  const [activeCall, setActiveCall] = useState<ActiveVideoCall | null>(
    activeCallRef.current,
  );
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [sessionJoined, setSessionJoined] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(
    "Preparing video room...",
  );

  const setActiveCallMetadata = useCallback((call: ActiveVideoCall | null) => {
    activeCallRef.current = call;
    setActiveCall(call);
    if (call) {
      sessionStorage.setItem(ACTIVE_CALL_STORAGE_KEY, JSON.stringify(call));
    } else {
      sessionStorage.removeItem(ACTIVE_CALL_STORAGE_KEY);
    }
  }, []);

  const ensureLocalStream = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: true,
        });
        localStreamRef.current = stream;
        setLocalStream(stream);
        return stream;
      } catch {
        return null;
      }
    }
  }, []);

  const attachLocalTracks = useCallback((pc: RTCPeerConnection) => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
  }, []);

  const flushPendingIceCandidates = useCallback(async (peerId: string) => {
    const pc = peerConnectionsRef.current.get(peerId);
    if (!pc?.remoteDescription) return;

    const pending = pendingIceCandidatesRef.current.get(peerId) || [];
    for (const candidate of pending) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
    pendingIceCandidatesRef.current.delete(peerId);
  }, []);

  const createPeerConnection = useCallback(
    async (peerId: string) => {
      const existing = peerConnectionsRef.current.get(peerId);
      if (existing) return existing;

      await ensureLocalStream();
      const pc = new RTCPeerConnection(rtcConfig);
      attachLocalTracks(pc);

      pc.onicecandidate = (event) => {
        const roomId = activeCallRef.current?.roomId;
        if (!event.candidate || !roomId) return;
        socketRef.current.emit("ice-candidate", {
          video_room_id: roomId,
          candidate: event.candidate,
          targetSocketId: peerId,
        });
      };

      pc.ontrack = (event) => {
        const currentTracks = remoteStreamRef.current?.getTracks() || [];
        const nextTracks = currentTracks.some(
          (track) => track.id === event.track.id,
        )
          ? currentTracks
          : [...currentTracks, event.track];
        const stream = new MediaStream(nextTracks);

        remoteStreamRef.current = stream;
        setRemoteStream(stream);
        setRemoteConnected(true);
        setConnectionStatus("Video call connected");

        event.track.onended = () => {
          const remainingTracks =
            remoteStreamRef.current
              ?.getTracks()
              .filter((track) => track.id !== event.track.id) || [];
          const nextStream = remainingTracks.length
            ? new MediaStream(remainingTracks)
            : null;
          remoteStreamRef.current = nextStream;
          setRemoteStream(nextStream);
        };
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setRemoteConnected(true);
          setConnectionStatus("Video call connected");
        }
        if (["failed", "closed"].includes(pc.connectionState)) {
          peerConnectionsRef.current.delete(peerId);
          if (!peerConnectionsRef.current.size) {
            remoteStreamRef.current = null;
            setRemoteStream(null);
            setRemoteConnected(false);
            setConnectionStatus("Waiting for the other participant...");
          }
        }
      };

      peerConnectionsRef.current.set(peerId, pc);
      return pc;
    },
    [attachLocalTracks, ensureLocalStream],
  );

  const destroySession = useCallback(
    (emitLeave: boolean) => {
      const roomId = activeCallRef.current?.roomId || joinedRoomRef.current;
      if (emitLeave && roomId) {
        socketRef.current.emit("leave-room", { video_room_id: roomId });
      }

      peerConnectionsRef.current.forEach((pc) => pc.close());
      peerConnectionsRef.current.clear();
      pendingIceCandidatesRef.current.clear();
      joinedRoomRef.current = "";

      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      remoteStreamRef.current?.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      remoteStreamRef.current = null;

      setLocalStream(null);
      setRemoteStream(null);
      setRemoteConnected(false);
      setSessionJoined(false);
      setIsMuted(false);
      setIsVideoOff(false);
      setConnectionStatus("Preparing video room...");
      setActiveCallMetadata(null);
    },
    [setActiveCallMetadata],
  );

  useEffect(() => {
    const socket = socketRef.current;

    const onRoomJoined = async ({ peers = [] }: { peers?: string[] }) => {
      setSessionJoined(true);
      setConnectionStatus(
        peers.length
          ? "Connecting with participant..."
          : "Waiting for the other participant...",
      );

      for (const peerId of peers) {
        const pc = await createPeerConnection(peerId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit("offer", {
          video_room_id: activeCallRef.current?.roomId,
          offer,
          targetSocketId: peerId,
        });
      }
    };

    const onPeerJoined = ({ socketId }: { socketId: string }) => {
      void createPeerConnection(socketId);
      setConnectionStatus("Participant joined. Connecting...");
    };

    const onOffer = async ({
      socketId,
      offer,
    }: {
      socketId: string;
      offer: RTCSessionDescriptionInit;
    }) => {
      const pc = await createPeerConnection(socketId);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      await flushPendingIceCandidates(socketId);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("answer", {
        video_room_id: activeCallRef.current?.roomId,
        answer,
        targetSocketId: socketId,
      });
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

    const onPeerLeft = ({ socketId }: { socketId: string }) => {
      peerConnectionsRef.current.get(socketId)?.close();
      peerConnectionsRef.current.delete(socketId);
      if (!peerConnectionsRef.current.size) {
        remoteStreamRef.current = null;
        setRemoteStream(null);
        setRemoteConnected(false);
        setConnectionStatus("Waiting for the other participant...");
      }
    };

    const onCallEnded = (payload: { appointment_id?: string | number }) => {
      if (
        String(payload.appointment_id || "") !==
        String(activeCallRef.current?.appointmentId || "")
      ) {
        return;
      }
      destroySession(false);
    };

    const onConnect = () => {
      const call = activeCallRef.current;
      if (!call?.roomId || !joinedRoomRef.current) return;

      peerConnectionsRef.current.forEach((pc) => pc.close());
      peerConnectionsRef.current.clear();
      pendingIceCandidatesRef.current.clear();
      remoteStreamRef.current?.getTracks().forEach((track) => track.stop());
      remoteStreamRef.current = null;
      setRemoteStream(null);
      setRemoteConnected(false);
      setSessionJoined(false);
      setConnectionStatus("Rejoining video room...");
      socket.emit("join-room", { video_room_id: call.roomId });
    };

    socket.on("connect", onConnect);
    socket.on("room-joined", onRoomJoined);
    socket.on("peer-joined", onPeerJoined);
    socket.on("offer", onOffer);
    socket.on("answer", onAnswer);
    socket.on("ice-candidate", onIceCandidate);
    socket.on("peer-left", onPeerLeft);
    socket.on("call-ended", onCallEnded);

    return () => {
      socket.off("connect", onConnect);
      socket.off("room-joined", onRoomJoined);
      socket.off("peer-joined", onPeerJoined);
      socket.off("offer", onOffer);
      socket.off("answer", onAnswer);
      socket.off("ice-candidate", onIceCandidate);
      socket.off("peer-left", onPeerLeft);
      socket.off("call-ended", onCallEnded);
      destroySession(true);
    };
  }, [createPeerConnection, destroySession, flushPendingIceCandidates]);

  const joinVideoCall = useCallback(
    async (call: JoinVideoCallInput) => {
      const currentCall = activeCallRef.current;
      if (
        currentCall &&
        currentCall.appointmentId !== call.appointmentId
      ) {
        destroySession(true);
      }

      setActiveCallMetadata(call);
      const stream = await ensureLocalStream();

      if (joinedRoomRef.current !== call.roomId) {
        joinedRoomRef.current = call.roomId;
        setSessionJoined(false);
        setConnectionStatus("Joining video room...");
        if (socketRef.current.connected) {
          socketRef.current.emit("join-room", { video_room_id: call.roomId });
        }
      }

      return stream;
    },
    [destroySession, ensureLocalStream, setActiveCallMetadata],
  );

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setIsMuted((current) => !current);
  }, []);

  const toggleVideo = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setIsVideoOff((current) => !current);
  }, []);

  useEffect(() => {
    const audio = remoteAudioElementRef.current;
    if (!audio) return;
    audio.srcObject = remoteStream;
    if (remoteStream) void audio.play().catch(() => undefined);
    return () => {
      audio.srcObject = null;
    };
  }, [remoteStream]);

  const value = useMemo<VideoCallContextValue>(
    () => ({
      activeCall,
      localStream,
      remoteStream,
      remoteConnected,
      sessionJoined,
      isMuted,
      isVideoOff,
      connectionStatus,
      setActiveCallMetadata,
      joinVideoCall,
      endVideoCallSession: () => destroySession(true),
      toggleMute,
      toggleVideo,
    }),
    [
      activeCall,
      connectionStatus,
      destroySession,
      isMuted,
      isVideoOff,
      joinVideoCall,
      localStream,
      remoteConnected,
      remoteStream,
      sessionJoined,
      setActiveCallMetadata,
      toggleMute,
      toggleVideo,
    ],
  );

  return (
    <VideoCallContext.Provider value={value}>
      {children}
      <audio ref={remoteAudioElementRef} autoPlay className="hidden" />
    </VideoCallContext.Provider>
  );
}

export function useVideoCall() {
  const value = useContext(VideoCallContext);
  if (!value) {
    throw new Error("useVideoCall must be used within VideoCallProvider");
  }
  return value;
}
