// Place any global data in this file.
// You can import this data from anywhere in your site by using the `import` keyword.

export const SITE_TITLE = "Community Services provided by Corespark";
export const SITE_DESCRIPTION =
  "A collection of free community services provided by Corespark to our neighbors and friends.";
export const BASE_URL = "https://community.corespark.io";


// Social Links
export const SOCIAL_LINKS = {
  x: "https://x.com/coresparkio",
  instagram: "https://www.instagram.com/coresparkio",
  linkedin: "https://www.linkedin.com/company/corespark-io",
  facebook: "https://www.facebook.com/corespark.io",
  google: "https://share.google/BoDBv0BwAdjVUq1pE",
};

/*
  MEMBERSHIP
*/

// Membership Levels Names
export const MEMBERSHIP_LEVEL_NAMES: Record<string, string> = {
  fp: "Food Pantry",
  vol: "Volunteer",
};

// Membership Level Descriptions
export const MEMBERSHIP_LEVEL_DESCRIPTIONS: Record<string, string> = {
  fp: "Provides a vital service to the community by offering free food to those in need.",
  vol: "Dedicated individuals who generously give their time and effort to support community initiatives.",
};

// Membership Prefixes (Makes searching easier)
export const MEMBERSHIP_PREFIXES: Record<string, string> = {
  fp: "pantry",
  vol: "volunteers",
};

// Membership statuses (Non-expired)
export const MEMBERSHIP_STATUSES: Record<string, string> = {
  ACTIVE: "Active",
  PENDING: "Pending",
  FLAGGED: "Flagged",
  BANNED: "Banned",
  SUSPENDED: "Suspended",
};

// Report statuses
export const REPORT_STATUSES: Record<string, string> = {
  OPEN: "Open", // Use when the report is first created
  IN_REVIEW: "In Review", // Use when the report is being investigated
  WIP: "Member is addressing", // Use when the reported member is addressing the issue
  RESOLVED: "Resolved", // Use when the report has been addressed
  WITHDRAWN: "Withdrawn", // Use when the reporter withdraws the report
  APPEAL_REVIEW: "In Appeal Review", // Use when the reported member has appealed and is under review
  APPEALED: "Appealed", // Use when the reported member has appealed the decision
};

// Report types
export const REPORT_TYPES: Record<string, string> = {
  POSITIVE: "+1",
  NEUTRAL: "0",
  NEGATIVE: "-1",
};

/*
  FOOD PANTRY
*/

// Service Types
export const SERVICE_TYPES: Record<string, string> = {
  WALK_IN: "Walk-in",
  DRIVE_THRU: "Drive-thru",
  APPOINTMENT_ONLY: "Appointment only",
  APPOINTMENT: "Appointment",
  DELIVERY: "Delivery",
};

// Services Offered
export const SERVICES_OFFERED: Record<string, string> = {
  PRE_PACKAGED_FOOD: "Pre-packaged food boxes / Meal Kits",
  CLIENT_CHOICE: "Client choice (grocery store style)",
  FRESH_PRODUCE: "Fresh produce",
  CANNED_BOXED_GOODS: "Canned / boxed goods",
  REFRIGERATED_PRODUCTS: "Refrigerated products",
  FROZEN_PRODUCTS: "Frozen products",
  HOT_MEALS: "Hot meals",
  HYGIENE_PRODUCTS: "Hygiene products",
  BABY_PRODUCTS: "Baby products",
  OTHER: "Other",
};

// Service Areas
export const SERVICE_AREAS: Record<string, string> = {
  // North Carolina
  NC_ALLEGHANY: "Alleghany County, NC",
  NC_ASHE: "Ashe County, NC",
  NC_STOKES: "Stokes County, NC",
  NC_SURRY: "Surry County, NC",
  NC_YADKIN: "Yadkin County, NC",
  NC_WILKES: "Wilkes County, NC",

  // Virginia
  VA_GRAYSON: "Grayson County, VA",
  VA_CARROLL: "Carroll County, VA",
  VA_WYTHE: "Wythe County, VA",
  VA_GALAX: "Galax, VA",
};

// Required Documentation
export const REQUIRED_DOCUMENTATION: Record<string, string> = {
  NO_DOCUMENTATION: "No documentation required",
  PHOTO_ID: "Photo ID",
  PROOF_OF_ADDRESS: "Proof of address",
  PROOF_OF_INCOME: "Proof of income",
  SOCIAL_SECURITY_FOR_HOUSEHOLD: "Social Security cards for household members",
  OTHER: "Other",
};

// Frequency of Service
export const FREQUENCY_OF_SERVICE: Record<string, string> = {
  DAY: "Day",
  WEEK: "Week",
  MONTH: "Month",
  OTHER: "Other",
  AS_NEEDED: "As needed",
};

/*
  RESOURCES
*/

// Counties a resource listing can belong to (same keys as SERVICE_AREAS)
export const RESOURCE_COUNTIES = SERVICE_AREAS;

export interface ResourceCategory {
  title: string;
  blurb: string;
  icon: string;
  related: string[];
}

// Resource directory categories, keyed by URL slug
export const RESOURCE_CATEGORIES: Record<string, ResourceCategory> = {
  "treatment-detox": {
    title: "Treatment & Detox",
    blurb: "Find substance use treatment, detox and recovery programs, including residential and outpatient options.",
    icon: "mdi:hospital-box-outline",
    related: ["bridge-programs", "recovery-meetings", "naloxone", "important-numbers"],
  },
  "bridge-programs": {
    title: "Bridge Programs",
    blurb: "Short-term programs that help people move from treatment or crisis into stable housing, work and recovery.",
    icon: "mdi:bridge",
    related: ["treatment-detox", "housing-shelters", "employment"],
  },
  "recovery-meetings": {
    title: "Recovery Meetings",
    blurb: "Peer support and recovery meetings, including 12-step and faith-based groups, near you.",
    icon: "mdi:account-group-outline",
    related: ["treatment-detox", "bridge-programs", "important-numbers"],
  },
  naloxone: {
    title: "Naloxone (Narcan)",
    blurb: "Where to get naloxone, the medicine that can reverse an opioid overdose, and how to use it.",
    icon: "mdi:medical-bag",
    related: ["treatment-detox", "important-numbers", "prescription-assistance"],
  },
  "utilities-energy": {
    title: "Utilities & Energy Assistance",
    blurb: "Help paying electric, heating, water and other utility bills.",
    icon: "mdi:flash-outline",
    related: ["weatherization-repair", "housing-shelters", "important-numbers"],
  },
  "weatherization-repair": {
    title: "Weatherization & Home Repair",
    blurb: "Programs that insulate, repair and make homes safer and cheaper to heat and cool.",
    icon: "mdi:home-roof",
    related: ["utilities-energy", "housing-shelters"],
  },
  "prescription-assistance": {
    title: "Prescription Assistance",
    blurb: "Programs that help cover the cost of prescriptions and medical supplies.",
    icon: "mdi:pill",
    related: ["naloxone", "treatment-detox", "important-numbers"],
  },
  "housing-shelters": {
    title: "Housing & Shelters",
    blurb: "Emergency shelter, transitional housing and help finding or keeping a home.",
    icon: "mdi:home-heart",
    related: ["bridge-programs", "utilities-energy", "clothing-household", "employment"],
  },
  "clothing-household": {
    title: "Clothing & Household Items",
    blurb: "Free and low-cost clothing, furniture and household goods.",
    icon: "mdi:tshirt-crew-outline",
    related: ["housing-shelters", "employment"],
  },
  employment: {
    title: "Employment & Job Help",
    blurb: "Job search help, training and employers that support people in recovery.",
    icon: "mdi:briefcase-outline",
    related: ["bridge-programs", "housing-shelters", "clothing-household"],
  },
  "free-meals": {
    title: "Free Meals",
    blurb: "Community meals, drive-through pickups and free lunches near you.",
    icon: "mdi:silverware-fork-knife",
    related: ["housing-shelters", "clothing-household", "utilities-energy"],
  },
  "community-programs": {
    title: "Family, Youth & Community Programs",
    blurb: "Youth and family counseling, senior services, recreation, arts and hospice support.",
    icon: "mdi:account-heart-outline",
    related: ["employment", "housing-shelters", "important-numbers"],
  },
  "important-numbers": {
    title: "Important Phone Numbers",
    blurb: "Crisis lines and key local phone numbers, including 988, 911 and Poison Control.",
    icon: "mdi:phone-in-talk-outline",
    related: ["treatment-detox", "naloxone", "recovery-meetings", "community-programs"],
  },
};
