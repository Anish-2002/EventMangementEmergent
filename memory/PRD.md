# Nectar Event Management Platform - PRD

## Project Overview
**Name:** Nectar - Eco-Modern Event Management Platform  
**Version:** 2.0  
**Last Updated:** March 2026

## Original Problem Statement
Full-stack Event Management platform with:
- User authentication (Organizer/Attendee roles)
- Event creation and management
- Stripe payment checkout for tickets
- QR code tickets with wallet integration (Apple/Google mock)
- Email automation (ticket confirmation, organizer notifications)
- Organizer dashboard with "Announce New Event"
- Check-in system with camera QR scanning
- Social proof/urgency features (FOMO)

## User Personas
1. **Event Attendees** - Users who want to discover and attend events
2. **Event Organizers** - Users who create, manage, and promote events

## Architecture

### Tech Stack
- **Frontend:** React 19, Tailwind CSS, Shadcn/UI, Framer Motion
- **Backend:** FastAPI (Python)
- **Database:** MongoDB
- **Payments:** Stripe (test mode)
- **Email:** Resend API
- **Auth:** JWT-based custom authentication

### Key APIs
- `/api/auth/*` - Authentication (register, login, forgot/reset password)
- `/api/events/*` - Event CRUD, cancel, posts, interest
- `/api/tickets/*` - Ticket purchase, checkout, my-tickets
- `/api/checkin/*` - QR code check-in
- `/api/wallet/*` - Apple/Google Wallet (mock)
- `/api/upload/*` - Image upload

## Core Requirements (Static)
1. ✅ User registration with role selection (Organizer/Attendee)
2. ✅ Event CRUD operations (organizers only)
3. ✅ Stripe checkout integration
4. ✅ QR code ticket generation
5. ✅ Mobile check-in with camera scanning
6. ✅ Email notifications (ticket confirmation, organizer alerts)
7. ✅ Follower/audience tracking
8. ✅ Social proof (FOMO) features

## What's Been Implemented

### Phase 1 (Initial Build) - March 2026
- ✅ Database schema (users, events, tickets, followers)
- ✅ JWT authentication system
- ✅ Event CRUD API
- ✅ Stripe Checkout integration
- ✅ QR code ticket generation
- ✅ Mobile check-in with html5-qrcode
- ✅ Apple/Google Wallet mock implementation
- ✅ Email automation (Resend)
- ✅ Organizer dashboard
- ✅ FOMO/social proof (recent bookings, tickets left)

### Phase 2 (Feature Expansion) - March 2026
- ✅ Forgot Password flow (email reset via Resend)
- ✅ Separate auth pages for attendees and organizers
- ✅ Event image upload from device (local storage)
- ✅ "Mark as Interested" feature
- ✅ Event Posts/Updates to interested users and ticket holders
- ✅ Automatic refunds on event cancellation (Stripe)
- ✅ Event cancellation workflow with notifications

## Prioritized Backlog

### P0 (Critical) - DONE
- [x] Core authentication
- [x] Event creation and listing
- [x] Ticket purchase flow
- [x] QR code generation

### P1 (High Priority) - DONE
- [x] Check-in system
- [x] Email notifications
- [x] Wallet integration (mock)
- [x] Forgot password

### P2 (Medium Priority) - DONE
- [x] Separate auth flows
- [x] Image upload
- [x] Mark as interested
- [x] Event posts/updates
- [x] Automatic refunds

### P3 (Nice to Have) - FUTURE
- [ ] Real Apple Wallet integration (requires certificates)
- [ ] Real Google Wallet integration (requires API account)
- [ ] Advanced analytics dashboard
- [ ] Social media sharing with generated images
- [ ] Nectar points/loyalty program
- [ ] Multi-ticket purchases
- [ ] Promo codes/discounts
- [ ] Recurring events

## Next Tasks
1. **Email validation:** Add Resend API key to enable real email sending
2. **Production Stripe:** Configure production Stripe keys
3. **Real Wallet Integration:** Obtain Apple/Google certificates
4. **Social Sharing:** Generate shareable event images (html-to-image)
5. **Analytics:** Add detailed event analytics for organizers
6. **Search & Filters:** Advanced event search with categories

## Environment Variables Required
```
MONGO_URL - MongoDB connection string
DB_NAME - Database name
STRIPE_API_KEY - Stripe API key
RESEND_API_KEY - Resend API key for emails
SENDER_EMAIL - Email sender address
JWT_SECRET - JWT signing secret
FRONTEND_URL - Frontend URL for email links
```

## Known Limitations
- Apple/Google Wallet passes are mock implementations
- Email sending requires valid Resend API key
- Stripe is in test mode
- Single ticket purchase per event per user
