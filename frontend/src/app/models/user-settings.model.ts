export type ThemeMode = 'light' | 'dark';
export type DefaultView = 'list' | 'board';

export interface UserSettings {
  id: number;
  theme: ThemeMode;
  defaultView: DefaultView;
}

export interface UpdateUserSettingsRequest {
  theme?: ThemeMode;
  defaultView?: DefaultView;
}
