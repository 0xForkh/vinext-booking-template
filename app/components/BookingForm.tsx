"use client";

import { useState, useEffect } from "react";

interface BookingConfig {
  minGuests: number;
  maxGuests: number;
  slotDuration: number;
  hours: Record<string, { open: string; close: string } | null>;
  bookingTypes: string[];
  requireApproval: boolean;
}

interface SlotGroup {
  label: string;
  slots: string[];
}

export function BookingForm() {
  const [config, setConfig] = useState<BookingConfig | null>(null);
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState(2);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [slotGroups, setSlotGroups] = useState<SlotGroup[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingType, setBookingType] = useState("standard");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [locale, setLocale] = useState("en");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // Load config
  useEffect(() => {
    fetch("/api/bookings/config")
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => {});
  }, []);

  // Detect locale
  useEffect(() => {
    const lang = navigator.language.startsWith("fr") ? "fr" : "en";
    setLocale(lang);
  }, []);

  // Load slots when date/guests change
  useEffect(() => {
    if (!date) return;
    setLoadingSlots(true);
    setSelectedSlot("");
    fetch(`/api/bookings?date=${date}&guests=${guests}`)
      .then((r) => r.json())
      .then((data) => setSlotGroups(data.groups || []))
      .catch(() => setSlotGroups([]))
      .finally(() => setLoadingSlots(false));
  }, [date, guests]);

  // Set default date to tomorrow
  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setDate(tomorrow.toISOString().split("T")[0]);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || !name || !email || !phone) return;

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          start_time: selectedSlot,
          guests,
          booking_type: bookingType,
          name,
          email,
          phone,
          notes: notes || undefined,
          locale,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Booking failed");
      }

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-8 text-center">
        <div className="text-4xl">&#10003;</div>
        <h2 className="mt-4 text-xl font-semibold text-green-800">
          {locale === "fr" ? "Réservation envoyée !" : "Booking Submitted!"}
        </h2>
        <p className="mt-2 text-green-700">
          {locale === "fr"
            ? "Vous recevrez un email de confirmation."
            : "You'll receive a confirmation email shortly."}
        </p>
        <button
          onClick={() => {
            setSuccess(false);
            setSelectedSlot("");
            setName("");
            setEmail("");
            setPhone("");
            setNotes("");
          }}
          className="mt-6 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
        >
          {locale === "fr" ? "Nouvelle réservation" : "Make Another Booking"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border bg-white p-6 shadow-sm">
      {/* Date & Guests */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            {locale === "fr" ? "Date" : "Date"}
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            min={new Date().toISOString().split("T")[0]}
            required
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            {locale === "fr" ? "Personnes" : "Guests"}
          </label>
          <input
            type="number"
            value={guests}
            onChange={(e) => setGuests(parseInt(e.target.value, 10) || 1)}
            min={config?.minGuests ?? 1}
            max={config?.maxGuests ?? 20}
            required
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Booking type */}
      {config && config.bookingTypes.length > 1 && (
        <div>
          <label className="block text-sm font-medium text-gray-700">
            {locale === "fr" ? "Type" : "Type"}
          </label>
          <select
            value={bookingType}
            onChange={(e) => setBookingType(e.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {config.bookingTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      )}

      {/* Time slots */}
      <div>
        <label className="block text-sm font-medium text-gray-700">
          {locale === "fr" ? "Horaire" : "Time"}
        </label>
        {loadingSlots ? (
          <p className="mt-2 text-sm text-gray-500">
            {locale === "fr" ? "Chargement..." : "Loading available times..."}
          </p>
        ) : slotGroups.length === 0 && date ? (
          <p className="mt-2 text-sm text-gray-500">
            {locale === "fr" ? "Aucun créneau disponible" : "No available times for this date"}
          </p>
        ) : (
          <div className="mt-2 space-y-3">
            {slotGroups.map((group) => (
              <div key={group.label}>
                {slotGroups.length > 1 && (
                  <p className="mb-1 text-xs font-medium uppercase text-gray-400">{group.label}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {group.slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
                        selectedSlot === slot
                          ? "border-blue-500 bg-blue-50 text-blue-700"
                          : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Contact info */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            {locale === "fr" ? "Nom" : "Name"}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={200}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={200}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              {locale === "fr" ? "Téléphone" : "Phone"}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              maxLength={30}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            {locale === "fr" ? "Notes (optionnel)" : "Notes (optional)"}
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={500}
            rows={2}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      <button
        type="submit"
        disabled={!selectedSlot || submitting}
        className="w-full rounded-md bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting
          ? (locale === "fr" ? "Envoi en cours..." : "Submitting...")
          : (locale === "fr" ? "Réserver" : "Book Now")}
      </button>
    </form>
  );
}
