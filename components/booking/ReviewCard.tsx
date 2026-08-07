"use client";

import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  passenger: {
    firstName: string;
    lastName: string;
    passportNumber: string;
    nationality: string;
  };

  contact: {
    email: string;
    phone: string;
    whatsapp: string;
  };

  onContinue: () => void;
}

export default function ReviewCard({
  passenger,
  contact,
  onContinue,
}: Props) {
  return (
    <div className="rounded-2xl border bg-white p-6 shadow-sm">

      <div className="mb-6 flex items-center gap-3">

        <CheckCircle2 className="h-7 w-7 text-green-600" />

        <h2 className="text-2xl font-bold">
          Review Booking
        </h2>

      </div>

      <div className="space-y-6">

        <div>

          <h3 className="mb-2 font-semibold">
            Passenger
          </h3>

          <div className="rounded-xl bg-slate-50 p-4">

            <p>
              <strong>Name:</strong>{" "}
              {passenger.firstName} {passenger.lastName}
            </p>

            <p>
              <strong>Passport:</strong>{" "}
              {passenger.passportNumber}
            </p>

            <p>
              <strong>Nationality:</strong>{" "}
              {passenger.nationality}
            </p>

          </div>

        </div>

        <div>

          <h3 className="mb-2 font-semibold">
            Contact
          </h3>

          <div className="rounded-xl bg-slate-50 p-4">

            <p>
              <strong>Email:</strong>{" "}
              {contact.email}
            </p>

            <p>
              <strong>Phone:</strong>{" "}
              {contact.phone}
            </p>

            <p>
              <strong>WhatsApp:</strong>{" "}
              {contact.whatsapp}
            </p>

          </div>

        </div>

        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">

          By continuing you confirm that all passenger
          information is accurate and matches the passport.

        </div>

        <Button
          onClick={onContinue}
          className="h-14 w-full rounded-xl text-lg"
        >
          Continue to Payment
        </Button>

      </div>

    </div>
  );
}