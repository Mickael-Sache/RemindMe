export interface User {
  id?: number;
  name: string;
  avatar: string;
  theme: 'light' | 'dark';
  notificationsEnabled: boolean;
  /** Préférence d'accessibilité ; absent = false. `prefers-reduced-motion` du système reste prioritaire. */
  reduceMotion?: boolean;
}
