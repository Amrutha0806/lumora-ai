export interface UserPreferences {
  id: string;

  name: string;

  theme:
    | "sakura"
    | "cosmic"
    | "ocean"
    | "nature";

  interests: string[];

  learningStyle:
    | "classic"
    | "fun"
    | "deep"
    | "professional";

  language: string;

  location?: {
    country: string;
    region?: string;
  };

  notificationTime?: string;
}