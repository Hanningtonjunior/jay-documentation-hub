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
  | "image"
  | "json";
  required?: boolean;
};

export type AdminResource = {
  table: string;
  title: string;
  description: string;
  searchable: string[];
  status?: boolean;
  statusField?: string;
  statusOptions?: string[];
  readOnly?: boolean;
  archiveInsteadOfDelete?: boolean;
  detailPath?: string;
  fields: AdminField[];
};

export const leadStatuses = ["New", "Contacted", "Qualified", "Converted", "Closed"];

export const adminResources: Record<string, AdminResource> = {
  plans: {
    table: "plans",
    title: "Plans & Entitlements",
    description: "Configure plan pricing, Stripe price references, features, limits and grace periods. Secrets never belong here.",
    searchable: ["code", "name", "description", "audience", "status"],
    status: true,
    statusOptions: ["draft", "active", "archived"],
    archiveInsteadOfDelete: true,
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Name", required: true },
      { key: "description", label: "Description", type: "textarea", required: true },
      { key: "audience", label: "Audience", required: true },
      { key: "status", label: "Status", type: "status" },
      { key: "price_monthly", label: "Monthly Price", type: "number" },
      { key: "price_yearly", label: "Annual Price", type: "number" },
      { key: "currency", label: "Currency", required: true },
      { key: "stripe_price_monthly_id", label: "Stripe Monthly Price ID" },
      { key: "stripe_price_yearly_id", label: "Stripe Annual Price ID" },
      { key: "features", label: "Features JSON", type: "json", required: true },
      { key: "limits", label: "Limits JSON", type: "json", required: true },
      { key: "grace_period_days", label: "Grace Period Days", type: "number" },
      { key: "display_order", label: "Display Order", type: "number" },
    ],
  },
  subscriptions: {
    table: "subscriptions",
    title: "Subscriptions",
    description: "Reconcile Stripe subscription status, renewals, grace periods and cancellation state.",
    searchable: ["stripe_customer_id", "stripe_subscription_id", "status", "billing_interval"],
    status: true,
    statusOptions: ["incomplete", "trialing", "active", "past_due", "grace", "paused", "cancelled", "unpaid", "expired"],
    readOnly: true,
    fields: [
      { key: "user_id", label: "User ID" }, { key: "plan_id", label: "Plan ID" },
      { key: "status", label: "Status" }, { key: "billing_interval", label: "Interval" },
      { key: "current_period_end", label: "Period End" }, { key: "grace_ends_at", label: "Grace Ends" },
      { key: "cancel_at_period_end", label: "Cancels at Period End", type: "boolean" },
    ],
  },
  "service-requests": {
    table: "service_requests",
    title: "Managed Service Requests",
    description: "Triage, quote, assign and complete managed travel and document services.",
    searchable: ["reference", "service_slug", "customer_name", "customer_email", "status", "supplier_reference"],
    status: true,
    statusOptions: ["received", "triage", "awaiting_documents", "in_review", "quoted", "awaiting_payment", "paid", "assigned", "in_progress", "customer_review", "revision_requested", "completed", "cancelled", "declined"],
    fields: [
      { key: "service_slug", label: "Service", required: true },
      { key: "customer_name", label: "Customer", required: true },
      { key: "customer_email", label: "Email", type: "email", required: true },
      { key: "customer_phone", label: "Phone" },
      { key: "status", label: "Status", type: "status" },
      { key: "priority", label: "Priority" },
      { key: "intake", label: "Intake JSON", type: "json" },
      { key: "customer_notes", label: "Customer-visible Notes", type: "textarea" },
      { key: "internal_notes", label: "Internal Notes", type: "textarea" },
      { key: "assigned_to", label: "Assigned Profile ID" },
      { key: "supplier_name", label: "Supplier" },
      { key: "supplier_reference", label: "Supplier Reference" },
      { key: "supplier_terms", label: "Supplier Terms", type: "textarea" },
      { key: "cancellation_terms", label: "Cancellation Terms", type: "textarea" },
      { key: "quote_amount", label: "Quote Amount", type: "number" },
      { key: "quote_currency", label: "Quote Currency" },
      { key: "payment_status", label: "Payment Status" },
      { key: "due_at", label: "Due At" },
    ],
  },
  "booking-change-requests": {
    table: "booking_change_requests",
    title: "Cancellation & Refund Requests",
    description: "Review customer requests, fare policies, provider references and refund amounts.",
    searchable: ["request_type", "reason", "status", "provider_reference"],
    status: true,
    statusOptions: ["requested", "under_review", "provider_pending", "approved", "declined", "completed", "cancelled"],
    fields: [
      { key: "request_type", label: "Request Type" }, { key: "reason", label: "Reason", type: "textarea" },
      { key: "status", label: "Status", type: "status" }, { key: "provider_reference", label: "Provider Reference" },
      { key: "requested_amount", label: "Requested Amount", type: "number" }, { key: "approved_amount", label: "Approved Amount", type: "number" },
      { key: "currency", label: "Currency" }, { key: "reviewed_by", label: "Reviewer Profile ID" },
    ],
  },
  "refundability-rules": {
    table: "refundability_rules",
    title: "Refundability & Risk Rules",
    description: "Record supplier conditions separately from Jay goodwill policy. A supplier non-refundable fare cannot be overridden as supplier-refundable.",
    searchable: ["origin", "destination", "carrier", "fare_class", "status", "platform_risk_classification", "customer_explanation"],
    status: true,
    statusOptions: ["draft", "active", "archived"],
    archiveInsteadOfDelete: true,
    fields: [
      { key: "origin", label: "Origin" }, { key: "destination", label: "Destination" }, { key: "carrier", label: "Carrier" },
      { key: "cabin_class", label: "Cabin Class" }, { key: "fare_class", label: "Fare Class" },
      { key: "travel_start_date", label: "Travel Start", type: "date" }, { key: "travel_end_date", label: "Travel End", type: "date" },
      { key: "booking_window_min_days", label: "Minimum Booking Window Days", type: "number" }, { key: "booking_window_max_days", label: "Maximum Booking Window Days", type: "number" },
      { key: "supplier_refundable", label: "Supplier Refundable", type: "boolean" }, { key: "supplier_cancellation_penalty", label: "Supplier Cancellation Penalty", type: "number" },
      { key: "supplier_change_allowed", label: "Supplier Change Allowed", type: "boolean" }, { key: "supplier_change_fee", label: "Supplier Change Fee", type: "number" },
      { key: "supplier_currency", label: "Supplier Currency" }, { key: "jay_service_fee_refundable", label: "Jay Service Fee Refundable", type: "boolean" },
      { key: "jay_goodwill_risk_accepted", label: "Jay Goodwill Risk Accepted", type: "boolean" }, { key: "platform_risk_classification", label: "Platform Risk" },
      { key: "priority", label: "Priority", type: "number" }, { key: "effective_at", label: "Effective At" }, { key: "expires_at", label: "Expires At" },
      { key: "status", label: "Status", type: "status" }, { key: "customer_explanation", label: "Customer Explanation", type: "textarea", required: true },
    ],
  },
  "policy-versions": {
    table: "policy_versions",
    title: "Policy Versions",
    description: "Publish and archive versioned policy references. Legal review remains required before real production.",
    searchable: ["slug", "title", "version", "status", "content_reference"],
    status: true,
    statusOptions: ["draft", "published", "archived"],
    archiveInsteadOfDelete: true,
    fields: [
      { key: "slug", label: "Slug", required: true }, { key: "title", label: "Title", required: true }, { key: "version", label: "Version", required: true },
      { key: "status", label: "Status", type: "status" }, { key: "effective_at", label: "Effective At" }, { key: "published_at", label: "Published At" },
      { key: "requires_legal_review", label: "Requires Legal Review", type: "boolean" }, { key: "content_reference", label: "Content Reference", required: true },
    ],
  },
  "refund-calculations": {
    table: "refund_calculations",
    title: "Refund Calculations",
    description: "Calculate customer refunds from funds actually returned without exposing or rewriting internal margin history.",
    searchable: ["currency", "status"], status: true,
    statusOptions: ["draft", "approved", "submitted", "confirmed", "rejected"],
    fields: [
      { key: "booking_id", label: "Booking ID", required: true }, { key: "invoice_id", label: "Invoice ID", required: true }, { key: "payment_id", label: "Payment ID" },
      { key: "supplier_returned_amount", label: "Supplier Funds Returned", type: "number" }, { key: "supplier_penalty_amount", label: "Supplier Penalty", type: "number" },
      { key: "third_party_nonrefundable_amount", label: "Non-refundable Third-party Charges", type: "number" }, { key: "jay_nonrefundable_service_fee_amount", label: "Jay Non-refundable Service Fee", type: "number" },
      { key: "customer_refund_amount", label: "Net Customer Refund", type: "number" }, { key: "currency", label: "Currency", required: true },
      { key: "status", label: "Status", type: "status" }, { key: "rule_id", label: "Rule ID" }, { key: "calculation_snapshot", label: "Calculation Snapshot", type: "json" },
    ],
  },
  "credit-notes": {
    table: "credit_notes", title: "Credit Notes", description: "Append-only credit records for issued invoices; finalized invoice numbers remain unchanged.",
    searchable: ["credit_note_number", "currency", "status", "reason"], status: true, statusOptions: ["issued", "void"],
    fields: [
      { key: "invoice_id", label: "Invoice ID", required: true }, { key: "refund_calculation_id", label: "Refund Calculation ID" },
      { key: "credit_note_number", label: "Credit Note Number", required: true }, { key: "amount", label: "Amount", type: "number", required: true },
      { key: "currency", label: "Currency", required: true }, { key: "status", label: "Status", type: "status" }, { key: "reason", label: "Reason", type: "textarea", required: true },
    ],
  },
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
    statusField: "verification_status",
    statusOptions: ["UNVERIFIED", "VERIFIED", "REJECTED", "EXPIRED"],
    fields: [
      { key: "document_type", label: "Document Type", required: true },
      { key: "verification_status", label: "Verification Status", type: "status" },
      { key: "malware_scan_status", label: "Malware Scan Status" },
      { key: "retention_until", label: "Retention Until", type: "date" },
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
    statusOptions: ["DRAFT", "AWAITING_DOCUMENTS", "READY_FOR_REVIEW", "SUBMITTED", "APPROVED", "REFUSED", "CANCELLED"],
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
    statusOptions: ["DRAFT", "QUOTE_REQUESTED", "QUOTED", "SELECTED", "ISSUED", "CANCELLED"],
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
    statusOptions: ["AVAILABLE", "SELECTED", "EXPIRED", "DECLINED"],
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
    description: "Draft, publish, order, unpublish or archive public service content and pricing.",
    searchable: ["title", "slug", "summary", "description", "full_description"],
    status: true,
    statusOptions: ["draft", "published", "unpublished", "archived"],
    archiveInsteadOfDelete: true,
    fields: [
      { key: "title", label: "Title", required: true },
      { key: "slug", label: "Slug", required: true },
      { key: "summary", label: "Summary", type: "textarea", required: true },
      { key: "description", label: "Card Description", type: "textarea", required: true },
      { key: "full_description", label: "Full Description", type: "textarea", required: true },
      { key: "image_url", label: "Image URL", type: "image" },
      { key: "icon_name", label: "Icon Name" },
      { key: "price_mode", label: "Price Mode", required: true },
      { key: "starting_price", label: "Starting Price", type: "number" },
      { key: "currency", label: "Currency", required: true },
      { key: "pricing", label: "Public Pricing Label" },
      { key: "turnaround_time", label: "Turnaround Time" },
      { key: "cta_label", label: "CTA Label", required: true },
      { key: "cta_href", label: "CTA Link", required: true },
      { key: "status", label: "Publication Status", type: "status" },
      { key: "seo_title", label: "SEO Title" },
      { key: "seo_description", label: "SEO Description", type: "textarea" },
      { key: "display_order", label: "Display Order", type: "number" },
    ],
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
    status: true,
    statusOptions: ["draft", "published"],
    fields: [
      { key: "title", label: "Title", required: true },
      { key: "slug", label: "Slug", required: true },
      { key: "excerpt", label: "Excerpt", type: "textarea", required: true },
      { key: "content", label: "Content", type: "textarea", required: true },
      { key: "category", label: "Category", required: true },
      { key: "status", label: "Publish Status", type: "status" }
    ]
  },
  testimonials: {
    table: "testimonials",
    title: "Testimonials",
    description: "Store approved testimonial records for future publication.",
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
};
