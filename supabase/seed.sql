insert into services (title, slug, description, pricing) values
('Flight Booking', 'flight-booking', 'Flight quote coordination for Uganda, Kuwait, UAE, East Africa and GCC routes.', 'Quote based'),
('Visa Assistance', 'visa-assistance', 'Visa document preparation, requirements review and travel file guidance.', 'From $35'),
('Travel Insurance', 'travel-insurance', 'Travel insurance coordination for visitors, workers, families and expatriates.', 'Quote based'),
('Hotel Reservations', 'hotel-reservations', 'Hotel booking support near airports, embassies and city centers.', 'Quote based'),
('Airport Transfers', 'airport-transfers', 'Airport pickup and drop-off coordination.', 'Quote based'),
('Document Processing', 'document-processing', 'Travel file organization, forms and document checklist support.', 'From $25');

insert into testimonials (name, location, quote) values
('Miriam A.', 'Kampala to Kuwait', 'Jay Documentation Hub helped me understand every document I needed before booking my travel.'),
('Abdullah K.', 'Kuwait', 'Clear communication, fast follow-up and excellent travel support.'),
('Sarah N.', 'Dubai', 'The consultation saved me time and helped me avoid mistakes with my visa preparation.');

insert into faq_items (question, answer, sort_order) values
('Do you only serve travelers from Uganda?', 'No. We support clients across Uganda, Kuwait, UAE, East Africa and GCC countries.', 1),
('Can you guarantee visa approval?', 'No agency can ethically guarantee approval. We help you prepare accurate documentation and understand the process.', 2),
('Can I pay for a consultation online?', 'Yes. Stripe Checkout is included for secure consultation payments.', 3);

insert into blog_posts (title, slug, excerpt, content, category, status, published_at) values
('Documents to Prepare Before Traveling from Uganda to Kuwait', 'uganda-to-kuwait-travel-documents', 'A practical checklist for travelers preparing travel files.', 'Prepare a valid passport, visa support documents, ticket details, accommodation proof and emergency contacts before departure.', 'Visa guides', 'published', now()),
('How to Plan a Smooth UAE Transit', 'uae-transit-planning', 'What to review before booking a connecting itinerary.', 'Check transit visa rules, minimum connection times, baggage transfer details and onward ticket requirements.', 'Travel guides', 'published', now()),
('Kuwait Expat Document Readiness Checklist', 'kuwait-expat-document-updates', 'Keep residency, passport, insurance and travel records organized.', 'Review residency expiry dates, passport validity, insurance records and stored copies of essential travel documents.', 'Kuwait updates', 'published', now());

insert into hotel_requests (name, email, destination, check_in, check_out, guests, budget, notes) values
('Demo Hotel Lead', 'demo@example.com', 'Dubai', current_date + interval '30 days', current_date + interval '35 days', 2, '$120 per night', 'Near airport preferred')
on conflict do nothing;

insert into advisor_leads (name, email, trip_type, destination, travel_dates, budget, notes) values
('Demo Advisor Lead', 'advisor@example.com', 'Luxury travel planning', 'UAE and Kuwait', 'Next quarter', '$5000+', 'Custom itinerary with documentation timeline')
on conflict do nothing;
