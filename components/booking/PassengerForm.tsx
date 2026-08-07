"use client";

import { useState } from "react";

export interface Passenger {
  firstName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  nationality: string;
  passportNumber: string;
  passportExpiry: string;
}

interface Props {
  passenger: Passenger;
  onChange: (passenger: Passenger) => void;
}

export default function PassengerForm({
  passenger,
  onChange,
}: Props) {
  function update(
    field: keyof Passenger,
    value: string
  ) {
    onChange({
      ...passenger,
      [field]: value,
    });
  }

  return (
    <div className="rounded-2xl border bg-white p-6 shadow-sm">

      <h2 className="mb-6 text-xl font-bold">
        Passenger Details
      </h2>

      <div className="grid gap-5 md:grid-cols-2">

        <div>
          <label className="mb-2 block font-medium">
            First Name
          </label>

          <input
            className="h-12 w-full rounded-xl border px-4"
            value={passenger.firstName}
            onChange={(e) =>
              update("firstName", e.target.value)
            }
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Last Name
          </label>

          <input
            className="h-12 w-full rounded-xl border px-4"
            value={passenger.lastName}
            onChange={(e) =>
              update("lastName", e.target.value)
            }
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Gender
          </label>

          <select
            className="h-12 w-full rounded-xl border px-4"
            value={passenger.gender}
            onChange={(e) =>
              update("gender", e.target.value)
            }
          >
            <option value="">
              Select
            </option>

            <option value="male">
              Male
            </option>

            <option value="female">
              Female
            </option>

            <option value="other">
              Other
            </option>

          </select>
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Date of Birth
          </label>

          <input
            type="date"
            className="h-12 w-full rounded-xl border px-4"
            value={passenger.dateOfBirth}
            onChange={(e) =>
              update(
                "dateOfBirth",
                e.target.value
              )
            }
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Nationality
          </label>

          <input
            className="h-12 w-full rounded-xl border px-4"
            value={passenger.nationality}
            onChange={(e) =>
              update(
                "nationality",
                e.target.value
              )
            }
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Passport Number
          </label>

          <input
            className="h-12 w-full rounded-xl border px-4"
            value={passenger.passportNumber}
            onChange={(e) =>
              update(
                "passportNumber",
                e.target.value
              )
            }
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Passport Expiry
          </label>

          <input
            type="date"
            className="h-12 w-full rounded-xl border px-4"
            value={passenger.passportExpiry}
            onChange={(e) =>
              update(
                "passportExpiry",
                e.target.value
              )
            }
          />
        </div>

      </div>

    </div>
  );
}