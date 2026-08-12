insert into services (title, slug, description, pricing) values
('Flights', 'flights', 'Flight search, booking and managed request support.', 'Live fare or quote'),
('Hotels', 'hotels', 'Hotel quote and reservation coordination.', 'Request a quote'),
('Visa Assistance', 'visa-assistance', 'Visa documentation and application assistance without approval guarantees.', 'Request a quote'),
('Travel Insurance', 'travel-insurance', 'Travel insurance referral and coordination with provider disclosure.', 'Request a quote'),
('Airport Transfers', 'airport-transfers', 'Airport pickup and drop-off coordination.', 'Request a quote'),
('CV, Résumé & Cover Letters', 'cv-resume-cover-letters', 'Professional document preparation with review and revision tracking.', 'Request a quote'),
('Translations', 'translations', 'Managed document translation requests.', 'Request a quote'),
('Documentation Support', 'documentation-support', 'Forms, checklists, file organisation and secure deliverable handling.', 'Request a quote'),
('Consultations', 'consultations', 'Focused travel and documentation guidance.', 'Fee confirmed at checkout'),
('Residency & Immigration Guidance', 'residency-immigration-guidance', 'Managed information and document support with non-legal-advice boundaries.', 'Request a quote')
on conflict (slug) do nothing;

insert into faq_items (question, answer, sort_order) values
('Do you only serve travelers from Uganda?', 'No. We support clients across Uganda, Kuwait, UAE, East Africa and GCC countries.', 1),
('Can you guarantee visa approval?', 'No agency can ethically guarantee approval. We help you prepare accurate documentation and understand the process.', 2),
('Can I pay for a consultation online?', 'Yes. Stripe Checkout is included for secure consultation payments.', 3);

insert into blog_posts (title, slug, excerpt, content, category, status, published_at) values
('Documents to Prepare Before Traveling from Uganda to Kuwait', 'uganda-to-kuwait-travel-documents', 'A practical checklist for travelers preparing travel files.', 'Prepare a valid passport, visa support documents, ticket details, accommodation proof and emergency contacts before departure.', 'Visa guides', 'published', now()),
('How to Plan a Smooth UAE Transit', 'uae-transit-planning', 'What to review before booking a connecting itinerary.', 'Check transit visa rules, minimum connection times, baggage transfer details and onward ticket requirements.', 'Travel guides', 'published', now()),
('Kuwait Expat Document Readiness Checklist', 'kuwait-expat-document-updates', 'Keep residency, passport, insurance and travel records organized.', 'Review residency expiry dates, passport validity, insurance records and stored copies of essential travel documents.', 'Kuwait updates', 'published', now());
