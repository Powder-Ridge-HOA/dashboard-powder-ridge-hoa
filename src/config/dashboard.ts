import type { DashboardConfig } from '@/types/dashboard';

const config: DashboardConfig = {
  "clientId": "649fb03c86891944eda946bc971b8377",
  "clientName": "Powder Ridge HOA",
  "clientDomain": "powderridgegrandmesa.com",
  "clientEmail": "powderridgesecretary@gmail.com",
  "enabledWidgets": [
    "quickActions",
    "helpfulLinks",
    "contentEditors"
  ],
  "quickActions": [
    {
      "label": "View Live Site",
      "url": "https://powderridgegrandmesa.com",
      "icon": "Globe"
    },
    {
      "label": "Open Studio",
      "url": "https://studio.powderridgegrandmesa.com",
      "icon": "PencilLine"
    },
    {
      "label": "Resident Directory",
      "url": "https://powderridgegrandmesa.com/directory",
      "icon": "ExternalLink"
    }
  ],
  "tutorialVideos": [],
  "helpfulLinks": [
    {
      "label": "Live Site",
      "url": "https://powderridgegrandmesa.com",
      "description": "View your published website"
    },
    {
      "label": "Sanity Studio",
      "url": "https://studio.powderridgehoa.com",
      "description": "Edit your content"
    }
  ],
  "contentEditors": [
    {
      "label": "Site Settings",
      "documentType": "siteSettings"
    }
  ],
  "billing": {
    "stripeCustomerId": "cus_ULx8o91GWuZSPL",
    "showPendingCharges": true,
    "showOfflineInvoices": true
  },
  "analytics": {
    "provider": "simple-analytics",
    "simpleAnalyticsId": "powderridgegrandmesa.com",
    "internalRoutes": [
      "/analytics",
      "/billing",
      "/content-kit",
      "/support"
    ],
    "conversionPage": "/contact"
  },
  "contentKit": {
    "enabled": true,
    "sections": [
      {
        "id": "your_business",
        "label": "Your Business",
        "description": "Business name, tagline, industry, location, years in business",
        "enabled": true,
        "required": true
      },
      {
        "id": "brand_style",
        "label": "Brand & Style",
        "description": "Logo upload, brand personality, inspiration photos",
        "enabled": true,
        "required": true
      },
      {
        "id": "practical_details",
        "label": "Practical Details",
        "description": "Phone, email, address, hours, social links",
        "enabled": true,
        "required": true
      },
      {
        "id": "your_goals",
        "label": "Your Goals",
        "description": "Primary website goal, secondary goals, target audience",
        "enabled": true,
        "required": true
      }
    ],
    "maxPersonalityPicks": 4,
    "welcomeMessage": "",
    "completionEmailNotify": true
  }
};

export default config;
