"use client";

export interface ContactDetails {
  email: string;
  phone: string;
  whatsapp: string;
  emergencyContact: string;
}

interface Props {
  contact: ContactDetails;
  onChange: (contact: ContactDetails) => void;
}

export default function ContactForm({
  contact,
  onChange,
}: Props) {
  function update(
    field: keyof ContactDetails,
    value: string
  ) {
    onChange({
      ...contact,
      [field]: value,
    });
  }

  return (
    <div className="rounded-2xl border bg-white p-6 shadow-sm">

      <h2 className="mb-6 text-xl font-bold">
        Contact Information
      </h2>

      <div className="grid gap-5 md:grid-cols-2">

        <div>
          <label className="mb-2 block font-medium">
            Email Address
          </label>

          <input
            type="email"
            className="h-12 w-full rounded-xl border px-4"
            value={contact.email}
            onChange={(e) =>
              update("email", e.target.value)
            }
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Phone Number
          </label>

          <input
            type="tel"
            className="h-12 w-full rounded-xl border px-4"
            value={contact.phone}
            onChange={(e) =>
              update("phone", e.target.value)
            }
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            WhatsApp
          </label>

          <input
            type="tel"
            className="h-12 w-full rounded-xl border px-4"
            value={contact.whatsapp}
            onChange={(e) =>
              update("whatsapp", e.target.value)
            }
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Emergency Contact
          </label>

          <input
            className="h-12 w-full rounded-xl border px-4"
            value={contact.emergencyContact}
            onChange={(e) =>
              update(
                "emergencyContact",
                e.target.value
              )
            }
          />
        </div>

      </div>

    </div>
  );
}