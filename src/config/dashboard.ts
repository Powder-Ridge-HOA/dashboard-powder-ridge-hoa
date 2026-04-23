import type { DashboardConfig } from '@/types/dashboard';

const config: DashboardConfig = {
  "clientId": "649fb03c86891944eda946bc971b8377",
  "clientName": "Powder Ridge HOA",
  "clientDomain": "powderridgegrandmesa.com",
  "clientEmail": "powderridgesecretary@gmail.com",
  "enabledWidgets": [
    "quickActions",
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
      "/support"
    ],
    "conversionPage": "/contact"
  }
};

export default config;
