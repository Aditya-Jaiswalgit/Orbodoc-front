import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Loader2, LocateFixed, MapPin, Stethoscope, Video } from "lucide-react";
import { apiRequest } from "@/services/api/client";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import { API_ORIGIN } from "@/config/api";

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

function normalizeDoctorsPayload(payload) {
  if (Array.isArray(payload)) {
    return {
      doctors: payload,
      pagination: null,
    };
  }

  if (payload && typeof payload === "object") {
    const doctors =
      payload.doctors ||
      payload.items ||
      payload.rows ||
      payload.result ||
      payload.data ||
      [];

    const pagination = payload.pagination ||
      (payload.total || payload.page || payload.limit
        ? {
            page: Number(payload.page || 1),
            limit: Number(payload.limit || PAGE_SIZE),
            total: Number(payload.total || doctors.length),
          }
        : null);

    return {
      doctors: Array.isArray(doctors) ? doctors : [],
      pagination,
    };
  }

  return {
    doctors: [],
    pagination: null,
  };
}

function buildDoctorPhoto(doctor) {
  const rawPhoto = (
    doctor?.profile_photo_url ||
    doctor?.photo ||
    doctor?.image ||
    doctor?.avatar_url ||
    ""
  );
  if (!rawPhoto) return "";
  if (/^(https?:\/\/|data:image\/|blob:)/i.test(rawPhoto)) return rawPhoto;
  return `${API_ORIGIN}${String(rawPhoto).startsWith("/") ? "" : "/"}${rawPhoto}`;
}

function formatSessionPrice(doctor) {
  const consultationFee = Number(doctor?.consultation_fee || 0);

  if (consultationFee > 0) {
    return `Rs. ${consultationFee.toLocaleString("en-IN")} / consultation`;
  }

  return "Consultation fee not available";
}

export default function DoctorMarketplace() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [hasMore, setHasMore] = useState(true);
  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [radiusKm, setRadiusKm] = useState("all");

  useEffect(() => {
    let active = true;

    const fetchDoctors = async () => {
      const isFirstPage = page === 1;

      if (isFirstPage) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        setError("");

        const qp = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
        if (userLocation) {
          qp.set("lat", String(userLocation.lat));
          qp.set("lng", String(userLocation.lng));
          if (radiusKm !== "all") qp.set("radius_km", radiusKm);
        }
        const payload = await apiRequest(`/doctors/marketplace?${qp.toString()}`);

        if (!active) return;

        const { doctors: fetchedDoctors, pagination } =
          normalizeDoctorsPayload(payload);

        setDoctors((current) =>
          isFirstPage ? fetchedDoctors : [...current, ...fetchedDoctors],
        );

        if (pagination && Number.isFinite(Number(pagination.total))) {
          const total = Number(pagination.total);
          const currentCount =
            (isFirstPage ? 0 : doctors.length) + fetchedDoctors.length;
          setHasMore(currentCount < total);
        } else {
          setHasMore(fetchedDoctors.length === PAGE_SIZE);
        }
      } catch (fetchError) {
        if (!active) return;
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Failed to load doctors",
        );
        if (isFirstPage) {
          setDoctors([]);
        }
        setHasMore(false);
      } finally {
        if (!active) return;
        setLoading(false);
        setLoadingMore(false);
      }
    };

    void fetchDoctors();

    return () => {
      active = false;
    };
  }, [page, radiusKm, userLocation]);

  const isEmpty = useMemo(
    () => !loading && !error && doctors.length === 0,
    [doctors.length, error, loading],
  );

  const handleToggleLocation = () => {
    if (userLocation) {
      setUserLocation(null);
      setRadiusKm("all");
      setPage(1);
      return;
    }
    if (!navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setPage(1);
        setLocating(false);
      },
      (err) => {
        setError(err.message || "Location permission denied.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const openBookingPage = (doctorId) => {
    navigate(`/appointments?doctorId=${doctorId}&mode=video`);
  };

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-teal-600" />
          <p className="mt-3 text-sm text-slate-600">Loading doctors...</p>
        </div>
      </div>
    );
  }

  if (error && doctors.length === 0) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center">
        <p className="text-sm font-medium text-red-600">{error}</p>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
        <Stethoscope className="mx-auto h-12 w-12 text-slate-300" />
        <h2 className="mt-4 text-xl font-semibold text-slate-900">
          No doctors available
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Please check back later for available teleconsultation doctors.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-teal-600">
            Doctor Marketplace
          </p>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Book a video consultation
          </h1>
          <p className="text-sm text-slate-500">
            Browse verified doctors and choose the right specialist.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleLocation}
            disabled={locating}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-sm transition ${
              userLocation
                ? "border-teal-600 bg-teal-600 text-white hover:bg-teal-700"
                : "border-teal-200 bg-white text-teal-700 hover:bg-teal-50"
            }`}
          >
            {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
            {userLocation ? "Near Me: On" : "Use My Location"}
          </button>
          {userLocation ? (
            <select
              value={radiusKm}
              onChange={(e) => { setRadiusKm(e.target.value); setPage(1); }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm"
            >
              <option value="all">All distances</option>
              <option value="5">Within 5 km</option>
              <option value="10">Within 10 km</option>
              <option value="25">Within 25 km</option>
              <option value="50">Within 50 km</option>
            </select>
          ) : null}
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 shadow-sm">
            {doctors.length} doctor{doctors.length === 1 ? "" : "s"} available
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {doctors.map((doctor) => {
          const doctorId = doctor.id || doctor.doctor_id;
          const photo = buildDoctorPhoto(doctor);

          return (
            <button
              key={String(doctorId)}
              type="button"
              onClick={() => openBookingPage(doctorId)}
              className="group overflow-hidden rounded-[28px] border border-slate-200 bg-white text-left shadow-sm transition-all hover:-translate-y-1 hover:border-teal-200 hover:shadow-xl"
            >
              <div className="relative flex h-52 items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 via-teal-50 to-slate-200">
                {photo ? (
                  <img
                    src={photo}
                    alt={doctor.full_name || "Doctor"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white text-teal-600 shadow-md">
                    <Stethoscope className="h-10 w-10" />
                  </div>
                )}
                <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-teal-700 shadow-sm">
                  <Video className="h-3.5 w-3.5" />
                  Video Consultation
                </div>
                {doctor.distance_km !== null && doctor.distance_km !== undefined ? (
                  <div className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                    <MapPin className="h-3 w-3" />
                    {doctor.distance_km} km away
                  </div>
                ) : doctor.city ? (
                  <div className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm">
                    <MapPin className="h-3 w-3" />
                    {doctor.city}
                  </div>
                ) : null}
              </div>

              <div className="space-y-4 p-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {doctor.full_name || "Doctor"}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-teal-700">
                    {doctor.specialization || "General Practice"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {doctor.qualification || "Qualification not available"}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Consultation Rate
                    </p>
                    <p className="text-base font-bold text-slate-900">
                      {formatSessionPrice(doctor)}
                    </p>
                  </div>
                  <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-700">
                    Online
                  </span>
                </div>

                <div className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#059669] to-[#0d9488] px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(5,150,105,0.22)] transition-all group-hover:-translate-y-0.5">
                  Book Video Consultation
                  <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {hasMore ? (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setPage((current) => current + 1)}
            disabled={loadingMore}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-200 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loadingMore ? "Loading more..." : "Load More Doctors"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
