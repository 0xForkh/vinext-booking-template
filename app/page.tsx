import { BookingForm } from "./components/BookingForm";
import { getEnv } from "@/lib/env";

export default function HomePage() {
  const env = getEnv();

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight">{env.BUSINESS_NAME}</h1>
        <p className="mt-2 text-gray-600">Book your appointment online</p>
      </div>
      <BookingForm />
      <footer className="mt-12 text-center text-sm text-gray-500">
        <p>{env.BUSINESS_ADDRESS}</p>
        <p>{env.BUSINESS_PHONE} &middot; {env.BUSINESS_EMAIL}</p>
      </footer>
    </main>
  );
}
