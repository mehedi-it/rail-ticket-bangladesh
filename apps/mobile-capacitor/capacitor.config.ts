import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mehediit.railticket.demo',
  appName: 'Rail Ticket Bangladesh — Open-Source Demo',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: process.env.DEMO_MODE === 'true',
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
