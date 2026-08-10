export type AdminField = {
  key: string;
  label: string;
  type?:
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "boolean"
  | "status"
  | "tags"
  | "email"
  | "image";
  required?: boolean;
};

export type AdminResource = {
  table: string;
  title: string;
  description: string;
  searchable: string[];
  status?: boolean;
  statusOptions?: string[];
  readOnly?: boolean;
  detailPath?: string;
  fields: AdminField[];
};

export const leadStatuses = ["New", "Contacted", "Qualified", "Converted", "Closed"];

export const adminResources: Record<string, AdminResource> = {
  "flight-bookings": {
    table: "flight_bookings",
    title: "Flight Bookings",
    description: "Reconcile paid bookings, Duffel orders, ticketing, confirmation delivery, cancellations and refunds.",
    searchable: ["customer_email", "booking_reference", "duffel_order_id", "stripe_session_id", "airline", "origin", "destination"],
    status: true,
    statusOptions: ["payment_pending", "payment_received_booking_pending", "booking_processing", "booked", "ticketed", "cancelled", "refunded"],
    readOnly: true,
    detailPath: "/admin/flight-bookings",
    fields: [
      { key: "airline", label: "Airline" },
      { key: "origin", label: "Origin" },
      { key: "destination", label: "Destination" },
      { key: "booking_reference", label: "Booking Reference" },
      { key: "status", label: "Status" },
      { key: "customer_amount", label: "Customer Amount", type: "number" },
      { key: "supplier_amount", label: "Supplier Amount", type: "number" },
      { key: "markup_amount", label: "Markup", type: "number" },
    ],
  },
  documents: {
    table: "documents",
    title: "Document Vault Review",
    description: "Review uploaded documents and set a verification status. Files are accessed only through authorized signed links.",
    searchable: ["document_type", "file_name", "verification_status"],
    status: true,
    fields: [
      { key: "document_type", label: "Document Type", required: true },
      { key: "verification_status", label: "Verification Status", type: "status" },
      { key: "expiry_date", label: "Expiry Date", type: "date" },
      { key: "notes", label: "Review Notes", type: "textarea" }
    ]
  },
  "visa-applications": {
    table: "visa_applications",
    title: "Visa Applications",
    description: "Review visa cases, assign staff and safely progress manual processing.",
    searchable: ["reference", "destination_country", "visa_type", "provider_reference"],
    status: true,
    fields: [
      { key: "destination_country", label: "Destination", required: true },
      { key: "visa_type", label: "Visa Type" },
      { key: "travel_purpose", label: "Purpose" },
      { key: "departure_date", label: "Departure", type: "date" },
      { key: "return_date", label: "Return", type: "date" },
      { key: "status", label: "Case Status", type: "status" },
      { key: "payment_status", label: "Payment Status" },
      { key: "provider_reference", label: "Provider Reference" },
      { key: "customer_notes", label: "Customer-visible update", type: "textarea" },
      { key: "internal_notes", label: "Internal notes", type: "textarea" }
    ]
  },
  "visa-rules": {
    table: "visa_rules",
    title: "Visa Rules",
    description: "Manage verified requirements only. Unverified rules are never shown as customer guidance.",
    searchable: ["passport_country", "destination_country", "visa_type", "source_name"],
    fields: [
      { key: "passport_country", label: "Passport Country", required: true },
      { key: "residence_country", label: "Residence Country" },
      { key: "destination_country", label: "Destination Country", required: true },
      { key: "travel_purpose", label: "Purpose", required: true },
      { key: "visa_status", label: "Visa Status", required: true },
      { key: "visa_type", label: "Visa Type" },
      { key: "processing_time_min", label: "Min Working Days", type: "number" },
      { key: "processing_time_max", label: "Max Working Days", type: "number" },
      { key: "insurance_required", label: "Insurance Required", type: "boolean" },
      { key: "source_name", label: "Official Source" },
      { key: "source_url", label: "Source URL" },
      { key: "verified_at", label: "Verified At", type: "date" },
      { key: "is_active", label: "Active", type: "boolean" }
    ]
  },
  "insurance-requests": {
    table: "insurance_requests",
    title: "Insurance Requests",
    description: "Manual insurance assistance requests. Jay is not the insurer.",
    searchable: ["destination_country", "residence_country", "requested_coverage", "status"],
    status: true,
    fields: [
      { key: "destination_country", label: "Destination", required: true },
      { key: "residence_country", label: "Residence Country" },
      { key: "departure_date", label: "Departure", type: "date" },
      { key: "return_date", label: "Return", type: "date" },
      { key: "requested_coverage", label: "Requested Coverage", type: "textarea" },
      { key: "status", label: "Status", type: "status" }
    ]
  },
  "insurance-quotes": {
    table: "insurance_quotes",
    title: "Insurance Quotes",
    description: "Enter provider quotes received through approved manual provider channels.",
    searchable: ["provider_name", "plan_name", "status"],
    status: true,
    fields: [
      { key: "insurance_request_id", label: "Insurance Request ID", required: true },
      { key: "provider_name", label: "Licensed Provider", required: true },
      { key: "plan_name", label: "Plan" },
      { key: "coverage_summary", label: "Coverage Summary", type: "textarea" },
      { key: "amount", label: "Price", type: "number", required: true },
      { key: "currency", label: "Currency", required: true },
      { key: "status", label: "Status", type: "status" }
    ]
  },
  "provider-integrations": {
    table: "provider_integrations",
    title: "Providers",
    description: "Manual-first provider configuration. Never enter API secrets here.",
    searchable: ["provider_name", "provider_type", "integration_mode"],
    fields: [
      { key: "provider_name", label: "Provider Name", required: true },
      { key: "provider_type", label: "Type", required: true },
      { key: "integration_mode", label: "Mode", required: true },
      { key: "is_active", label: "Active", type: "boolean" }
    ]
  },
  services: {
  table: "services",
  title: "Services",
  description: "Manage public service cards, pricing and active visibility.",
  searchable: ["title", "description", "pricing"],
  fields: [
    { key: "title", label: "Title", required: true },
    { key: "slug", label: "Slug", required: true },
    { key: "description", label: "Description", type: "textarea", required: true },
    { key: "pricing", label: "Pricing" },

    { key: "hero_image", label: "Hero Image", type: "image" },
    { key: "banner_image", label: "Banner Image", type: "image" },
    { key: "background_image", label: "Background Image", type: "image" },

    { key: "is_active", label: "Active", type: "boolean" }
  ]
},
  "flight-requests": {
    table: "flight_requests",
    title: "Flight Requests",
    description: "Manage flight leads, statuses, notes and follow-ups.",
    searchable: ["first_name", "last_name", "email", "phone", "departure_city", "destination_city"],
    status: true,
    fields: [
      { key: "first_name", label: "First Name", required: true },
      { key: "last_name", label: "Last Name", required: true },
      { key: "email", label: "Email", type: "email", required: true },
      { key: "phone", label: "Phone", required: true },
      { key: "departure_city", label: "Departure City", required: true },
      { key: "destination_city", label: "Destination City", required: true },
      { key: "travel_date", label: "Travel Date", type: "date", required: true },
      { key: "return_date", label: "Return Date", type: "date" },
      { key: "passengers", label: "Passengers", type: "number" },
      { key: "status", label: "Status", type: "status" },
      { key: "tags", label: "Tags", type: "tags" },
      { key: "internal_notes", label: "Admin Notes", type: "textarea" },
      { key: "follow_up_date", label: "Follow-up Date", type: "date" },
      { key: "estimated_value", label: "Estimated Value", type: "number" }
    ]
  },
  "visa-requests": {
    table: "visa_requests",
    title: "Visa Requests",
    description: "Manage visa assistance leads.",
    searchable: ["nationality", "destination_country", "purpose_of_travel", "email", "phone"],
    status: true,
    fields: [
      { key: "nationality", label: "Nationality", required: true },
      { key: "destination_country", label: "Destination Country", required: true },
      { key: "purpose_of_travel", label: "Purpose", required: true },
      { key: "travel_date", label: "Travel Date", type: "date", required: true },
      { key: "email", label: "Email", type: "email", required: true },
      { key: "phone", label: "Phone", required: true },
      { key: "status", label: "Status", type: "status" },
      { key: "tags", label: "Tags", type: "tags" },
      { key: "internal_notes", label: "Admin Notes", type: "textarea" },
      { key: "follow_up_date", label: "Follow-up Date", type: "date" }
    ]
  },
  consultations: {
    table: "consultations",
    title: "Consultations",
    description: "Track paid and pending consultation bookings.",
    searchable: ["name", "email", "phone", "topic", "payment_status"],
    status: true,
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "email", label: "Email", type: "email", required: true },
      { key: "phone", label: "Phone", required: true },
      { key: "topic", label: "Topic", required: true },
      { key: "preferred_date", label: "Preferred Date", type: "date", required: true },
      { key: "payment_status", label: "Payment Status" },
      { key: "fee_usd", label: "Fee USD", type: "number" },
      { key: "status", label: "Status", type: "status" },
      { key: "tags", label: "Tags", type: "tags" },
      { key: "internal_notes", label: "Admin Notes", type: "textarea" },
      { key: "follow_up_date", label: "Follow-up Date", type: "date" }
    ]
  },
  "contact-messages": {
    table: "contact_messages",
    title: "Contact Messages",
    description: "Manage contact form inquiries.",
    searchable: ["name", "email", "phone", "message"],
    status: true,
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "email", label: "Email", type: "email", required: true },
      { key: "phone", label: "Phone" },
      { key: "message", label: "Message", type: "textarea", required: true },
      { key: "status", label: "Status", type: "status" },
      { key: "tags", label: "Tags", type: "tags" },
      { key: "internal_notes", label: "Admin Notes", type: "textarea" },
      { key: "follow_up_date", label: "Follow-up Date", type: "date" }
    ]
  },
  "blog-posts": {
    table: "blog_posts",
    title: "Blog Posts",
    description: "Manage Supabase-powered travel content.",
    searchable: ["title", "excerpt", "category", "content"],
    fields: [
      { key: "title", label: "Title", required: true },
      { key: "slug", label: "Slug", required: true },
      { key: "excerpt", label: "Excerpt", type: "textarea", required: true },
      { key: "content", label: "Content", type: "textarea", required: true },
      { key: "category", label: "Category", required: true },
      { key: "status", label: "Publish Status" }
    ]
  },
  testimonials: {
    table: "testimonials",
    title: "Testimonials",
    description: "Manage social proof shown on public pages.",
    searchable: ["name", "location", "quote"],
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "location", label: "Location" },
      { key: "quote", label: "Quote", type: "textarea", required: true },
      { key: "is_active", label: "Active", type: "boolean" }
    ]
  },
  faq: {
    table: "faq_items",
    title: "FAQ Items",
    description: "Manage public FAQ content.",
    searchable: ["question", "answer"],
    fields: [
      { key: "question", label: "Question", required: true },
      { key: "answer", label: "Answer", type: "textarea", required: true },
      { key: "sort_order", label: "Sort Order", type: "number" },
      { key: "is_active", label: "Active", type: "boolean" }
    ]
  },
  hotels: {
    table: "hotel_requests",
    title: "Hotel Requests",
    description: "Manage hotel inquiries and recommendations.",
    searchable: ["name", "email", "destination", "budget"],
    status: true,
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "email", label: "Email", type: "email", required: true },
      { key: "phone", label: "Phone" },
      { key: "destination", label: "Destination", required: true },
      { key: "check_in", label: "Check-in", type: "date", required: true },
      { key: "check_out", label: "Check-out", type: "date", required: true },
      { key: "guests", label: "Guests", type: "number" },
      { key: "budget", label: "Budget" },
      { key: "notes", label: "Notes", type: "textarea" },
      { key: "status", label: "Status", type: "status" },
      { key: "tags", label: "Tags", type: "tags" },
      { key: "internal_notes", label: "Admin Notes", type: "textarea" }
    ]
  },
  "advisor-leads": {
    table: "advisor_leads",
    title: "Advisor Leads",
    description: "Manage FORA-style travel advisor inquiries.",
    searchable: ["name", "email", "trip_type", "destination", "budget"],
    status: true,
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "email", label: "Email", type: "email", required: true },
      { key: "phone", label: "Phone" },
      { key: "trip_type", label: "Trip Type", required: true },
      { key: "destination", label: "Destination" },
      { key: "travel_dates", label: "Travel Dates" },
      { key: "budget", label: "Budget" },
      { key: "notes", label: "Notes", type: "textarea" },
      { key: "status", label: "Status", type: "status" },
      { key: "tags", label: "Tags", type: "tags" },
      { key: "internal_notes", label: "Admin Notes", type: "textarea" }
    ]
  },
  media: {
  table: "media_library",
  title: "Media Library",
  description: "Upload and manage website images.",
  searchable: ["title", "category"],
  fields: [
    {
      key: "title",
      label: "Title",
      required: true
    },
    {
      key: "image_url",
      label: "Image",
      type: "image",
      required: true
    },
    {
      key: "category",
      label: "Category"
    },
    {
      key: "is_active",
      label: "Active",
      type: "boolean"
    }
  ]
  }
};
