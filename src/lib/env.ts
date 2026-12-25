import { Platform } from 'react-native';

export const APP_NAME = 'Stub';

/** The installable web app (home-screen build) starts empty; the demo build has sample films. */
export const WEB_APP = Platform.OS === 'web' && process.env.EXPO_PUBLIC_DEMO === '0';
export const DEMO = Platform.OS === 'web' && process.env.EXPO_PUBLIC_DEMO !== '0';
