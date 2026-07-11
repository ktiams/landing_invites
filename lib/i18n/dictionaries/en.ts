import type es from "./es";

const en: typeof es = {
  nav: {
    packages: "Packages",
    howItWorks: "How it works",
    useCases: "Ideas",
    faq: "FAQ",
    login: "Log in",
    getStarted: "Get started",
  },
  hero: {
    eyebrow: "For every celebration",
    title: "Every moment deserves to be remembered.",
    subtitle:
      "Beautiful digital invitations, frictionless RSVPs, and memories that collect themselves. Create unforgettable events without spreadsheets or group-chat chaos.",
    ctaPrimary: "Create my event",
    ctaSecondary: "See how it works",
    trust: "No apps to install · Share on WhatsApp · Ready in minutes",
  },
  features: {
    eyebrow: "Everything in one place",
    title: "From \"save the date\" to the very last memory",
    items: [
      {
        title: "Invitations",
        description: "Elegant, customizable designs that look perfect on any phone.",
      },
      {
        title: "Guests",
        description: "Organize, track, and export your list and their companions in one dashboard.",
      },
      {
        title: "Experience",
        description: "RSVPs, automatic reminders, and QR check-in on the day of the event.",
      },
      {
        title: "Memories",
        description: "A private, moderated album where your guests upload their best photos.",
      },
    ],
  },
  useCases: {
    eyebrow: "For every kind of celebration",
    title: "Made for every moment that matters",
    subtitle:
      "From birthdays to weddings, graduations and corporate events — we help you create moments people will never forget.",
    items: [
      { name: "Birthdays", emoji: "🎈" },
      { name: "Baby showers", emoji: "🍼" },
      { name: "Graduations", emoji: "🎓" },
      { name: "Corporate events", emoji: "💼" },
      { name: "Weddings", emoji: "💍" },
      { name: "And more", emoji: "✨" },
    ],
  },
  howItWorks: {
    eyebrow: "How it works",
    title: "Your event, ready in three steps",
    steps: [
      {
        title: "Design your invitation",
        description: "Pick a design, add your event details, and publish it with its own link.",
      },
      {
        title: "Share and invite",
        description: "Send it via WhatsApp, email, or QR. Guests respond in seconds — no sign-up needed.",
      },
      {
        title: "Live the moment",
        description: "Track confirmations in real time, check guests in with QR, and collect the photos.",
      },
    ],
  },
  packages: {
    eyebrow: "Packages",
    title: "A plan for every kind of event",
    subtitle: "Pay once per event. No subscriptions, no surprises.",
    priceComingSoon: "Price coming soon",
    perEvent: "per event",
    mostPopular: "Most popular",
    cta: "Get started",
    ctaLuxe: "Choose Luxe",
    plans: {
      simple: {
        name: "Simple",
        tagline: "Everything essential for a flawless event.",
        features: [
          "Customizable digital invitation",
          "RSVP with companions",
          "Real-time guest dashboard",
          "Automatic email confirmations",
          "Scheduled reminders",
          "QR check-in on event day",
        ],
      },
      luxe: {
        name: "Luxe",
        tagline: "The full experience, with memories included.",
        features: [
          "Everything in Simple",
          "Private, moderated photo album",
          "Cost-per-guest metrics",
          "Cost per actual attendee",
          "Expanded design and details",
          "Priority support",
        ],
      },
    },
  },
  faq: {
    eyebrow: "Frequently asked",
    title: "What you might be wondering",
    items: [
      {
        q: "Do my guests need to download an app?",
        a: "No. Everything runs in the browser. They get a link, open the invitation, and confirm in seconds.",
      },
      {
        q: "Can I change the details after publishing?",
        a: "Yes. Edit the date, location, and content anytime — reminders reschedule themselves.",
      },
      {
        q: "How does the photo album work?",
        a: "On the Luxe package, guests upload photos to a private album. You approve each one before it appears, and everything is stored securely.",
      },
      {
        q: "Is it a one-time payment or a subscription?",
        a: "A one-time payment per event. No recurring charges.",
      },
      {
        q: "Can I collaborate with someone else?",
        a: "Yes. You can invite up to two collaborators to manage the event with you.",
      },
    ],
  },
  finalCta: {
    title: "Ready for your next celebration?",
    subtitle: "Create your first event today. It feels as good as it looks.",
    cta: "Create my event",
    secondary: "Talk to us",
  },
  auth: {
    login: {
      title: "Welcome back",
      subtitle: "Sign in to manage your events.",
      submit: "Log in",
      noAccount: "Don't have an account?",
      signupLink: "Create account",
      forgot: "Forgot your password?",
      magicTab: "Magic link",
      passwordTab: "Password",
      magicHint: "We'll email you a link to sign in without a password.",
      magicSubmit: "Send me the link",
      magicSent: "Done! Check your email and open the link to sign in.",
      callbackError: "We couldn't complete the sign-in. Please try again.",
    },
    signup: {
      title: "Create your account",
      subtitle: "Your first event is minutes away.",
      submit: "Create account",
      hasAccount: "Already have an account?",
      loginLink: "Log in",
      confirmSent: "Almost there! We sent you an email to confirm your account.",
      terms: "By creating an account you accept our Terms and Privacy Policy.",
    },
    fields: {
      email: "Email",
      password: "Password",
      passwordNew: "New password",
      displayName: "Your name",
    },
    google: "Continue with Google",
    divider: "or",
    forgot: {
      title: "Reset password",
      subtitle: "We'll send you a link to reset it.",
      submit: "Send link",
      sent: "If that email exists, you'll receive a link within minutes.",
      back: "Back to log in",
    },
    reset: {
      title: "New password",
      subtitle: "Choose a secure password of at least 8 characters.",
      submit: "Save password",
      done: "Password updated. Redirecting…",
    },
    onboarding: {
      title: "Tell us about you",
      subtitle: "So we can personalize your experience.",
      nameLabel: "What's your name?",
      namePlaceholder: "Your name",
      submit: "Continue",
    },
    errors: {
      invalidCredentials: "Incorrect email or password.",
      emailTaken: "An account with this email already exists.",
      weakPassword: "Password must be at least 8 characters.",
      generic: "Something went wrong. Please try again.",
      rateLimited: "Too many attempts. Wait a moment and try again.",
    },
    signOut: "Sign out",
  },
  dashboard: {
    title: "Dashboard",
    welcome: "Hi",
    emptyTitle: "No events yet",
    emptySubtitle: "Create your first event and share it in minutes.",
    createEvent: "Create event",
    nav: {
      events: "Events",
      settings: "Settings",
      team: "Team",
    },
  },
  events: {
    listTitle: "Your events",
    newEvent: "New event",
    status: {
      draft: "Draft",
      checkout_pending: "Payment pending",
      paid: "Paid",
      published: "Published",
      completed: "Completed",
      cancelled: "Cancelled",
      deletion_pending: "Pending deletion",
    },
    wizard: {
      title: "Create your event",
      back: "Back",
      next: "Continue",
      create: "Create event",
      creating: "Creating…",
      steps: {
        type: {
          title: "What are you celebrating?",
          subtitle: "This helps us suggest the perfect design.",
        },
        name: {
          title: "Give your event a name",
          subtitle: "This is how it will appear on the invitation.",
          label: "Event name",
          placeholder: "Emma's birthday",
        },
        when: {
          title: "When is it?",
          subtitle: "Reminders are scheduled from this date and timezone.",
          dateLabel: "Date",
          timeLabel: "Time",
          timezoneLabel: "Timezone",
        },
        where: {
          title: "Where will it be?",
          subtitle: "You can change this or leave it empty for now.",
          venueLabel: "Venue name",
          venuePlaceholder: "The Rose Garden",
          addressLabel: "Address",
          addressPlaceholder: "Street, number, city",
        },
        how: {
          title: "Language and RSVPs",
          subtitle: "How your guests will see and respond.",
          localeLabel: "Invitation language",
          rsvpLabel: "How will guests confirm?",
          rsvpModes: {
            open: {
              name: "Open registration",
              description: "Anyone with the link can RSVP.",
            },
            guest_list: {
              name: "Guest list",
              description: "Only people on your list can RSVP.",
            },
            unique_token: {
              name: "Personal invitation",
              description: "Each guest gets a unique, non-transferable link.",
            },
          },
        },
        pkg: {
          title: "Choose your package",
          subtitle: "One payment per event. You can upgrade to Luxe later.",
        },
      },
      types: {
        birthday: "Birthday",
        wedding: "Wedding",
        baby_shower: "Baby shower",
        graduation: "Graduation",
        corporate: "Corporate",
        other: "Other",
      },
      errors: {
        generic: "We couldn't create the event. Please try again.",
        invalidDate: "The date must be in the future.",
      },
    },
    detail: {
      overview: "Overview",
      publicPage: "Public page",
      copyLink: "Copy link",
      guests: "Guests",
      when: "Date",
      where: "Venue",
      packageLabel: "Package",
      noPackage: "No package",
      draftNotice: "Your event is a draft. Complete it and publish when ready.",
      paymentPendingNotice: "Payment is pending. Prices will be enabled soon.",
    },
  },
  footer: {
    tagline: "Digital invitations for unforgettable moments.",
    product: "Product",
    company: "Company",
    legal: "Legal",
    links: {
      packages: "Packages",
      howItWorks: "How it works",
      login: "Log in",
      contact: "Contact",
      privacy: "Privacy",
      terms: "Terms",
      contentPolicy: "Content policy",
      refundPolicy: "Refunds",
    },
    rights: "All rights reserved.",
  },
};

export default en;
