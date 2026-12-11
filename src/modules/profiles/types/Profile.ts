export interface ProfileResource { holderId: string; firstName: string | null; lastName: string | null; countryCode: string | null; roles: string[] }
export type Profile = ProfileResource
