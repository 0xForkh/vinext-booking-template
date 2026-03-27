"use client";

import { useState, useEffect, useCallback } from "react";

interface Booking {
  id: number;
  date: string;
  start_time: string;
  duration: number;
  guests: number;
  booking_type: string;
  name: string;
  email: string;
  phone: string;
  notes: string | null;
  status: "pending" | "confirmed" | "cancelled";
  locale: string;
  created_at: string;
}

type Tab = "pending" | "upcoming" | "all";

export function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tab, setTab] = useState<Tab>("pending");
  const [loading, setLoading] = useState(false);

  // Check auth on mount
  useEffect(() => {
    fetch("/api/admin/login")
      .then((r) => r.json())
      .then((data) => setAuthenticated(data.authenticated))
      .catch(() => setAuthenticated(false));
  }, []);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (data.ok) {
      setAuthenticated(true);
    } else {
      setLoginError(data.error || "Invalid password");
    }
  };

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (tab === "pending") {
      params.set("status", "pending");
      params.set("upcoming", "true");
    } else if (tab === "upcoming") {
      params.set("upcoming", "true");
    }
    try {
      const res = await fetch(`/api/admin/bookings?${params}`);
      const data = await res.json();
      setBookings(data.bookings || []);
    } catch {
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    if (authenticated) fetchBookings();
  }, [authenticated, tab, fetchBookings]);

  const updateStatus = async (id: number, status: "confirmed" | "cancelled") => {
    await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    fetchBookings();
  };

  // Loading state
  if (authenticated === null) {
    return <div className="py-20 text-center text-gray-500">Loading...</div>;
  }

  // Login form
  if (!authenticated) {
    return (
      <div className="mx-auto max-w-sm py-20">
        <h1 className="mb-6 text-2xl font-bold text-center">Admin Login</h1>
        <form onSubmit={login} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
            className="block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {loginError && <p className="text-sm text-red-600">{loginError}</p>}
          <button
            type="submit"
            className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Login
          </button>
        </form>
      </div>
    );
  }

  // Dashboard
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Bookings</h1>
        <a href="/" className="text-sm text-blue-600 hover:underline">&larr; Back to site</a>
      </div>

      {/* Tabs */}
      <div className="mb-4 flex gap-1 rounded-lg bg-gray-100 p-1">
        {(["pending", "upcoming", "all"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {t === "pending" ? "Pending" : t === "upcoming" ? "Upcoming" : "All"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-8 text-center text-gray-500">Loading...</p>
      ) : bookings.length === 0 ? (
        <p className="py-8 text-center text-gray-500">No bookings found</p>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="flex items-start justify-between rounded-lg border bg-white p-4 shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{b.name}</span>
                  <StatusBadge status={b.status} />
                </div>
                <div className="mt-1 text-sm text-gray-600">
                  {b.date} at {b.start_time} &middot; {b.guests} guest{b.guests !== 1 ? "s" : ""}
                  {b.booking_type !== "standard" && ` &middot; ${b.booking_type}`}
                </div>
                <div className="mt-1 text-sm text-gray-500">
                  {b.email} &middot; {b.phone}
                </div>
                {b.notes && (
                  <div className="mt-1 text-sm italic text-gray-400">{b.notes}</div>
                )}
              </div>
              {b.status === "pending" && (
                <div className="ml-4 flex gap-2">
                  <button
                    onClick={() => updateStatus(b.id, "confirmed")}
                    className="rounded-md bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => updateStatus(b.id, "cancelled")}
                    className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };

  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${colors[status] || "bg-gray-100 text-gray-800"}`}>
      {status}
    </span>
  );
}
