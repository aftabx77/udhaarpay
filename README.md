# 💸 UdhaarPay — WhatsApp Payment & Udhaar Reminder SaaS

A mobile-first micro-SaaS web application designed for Indian small businesses, local shops, and freelancers to track pending payments (*udhaar*) and send instant, clickable WhatsApp payment reminders with UPI integration.

## ✨ Key Features
- **Instant Guest Mode & Auth:** Zero-friction onboarding with Guest Mode (data isolation) and Email/Password authentication powered by Supabase.
- **One-Tap WhatsApp Reminders:** Generates pre-filled, polite Hinglish reminder messages with a direct `/pay` link.
- **Public UPI Payment Page (`/pay`):** Displays a dynamic scannable UPI QR code and a direct **Pay via UPI App** button (GPay, PhonePe, Paytm) with zero transaction fees.
- **Self-Confirmation & UTR Tracking:** Customers can confirm payments with optional UTR digits, automatically moving records from *Pending* to *Paid* in real-time.

## 🛠️ Tech Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend & Database:** Supabase (PostgreSQL, Row Level Security, Auth)
- **Deployment:** Lovable Cloud / Vercel

## 🚀 Live Demo
Check out the live application here:https://udhaar-nudge-pay.vercel.app
