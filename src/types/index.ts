// src/types/index.ts

export interface AuthContextType {
    signIn: (token: string, user: User) => void;
    signOut: () => void;
    session?: string | null;
    user: User | null;
    isLoading: boolean;
    updateUser: (userData: any) => Promise<void>,
    [key: string]: unknown;
}

export type User = {
    id: number;
    firstname: string;
    lastname: string;
    fullname: string;
    phone: string;
    address: string;
    roles: string[];
    permissions: string[];
    email: string;
    avatar_url?: string;
    email_verified_at: string | null;
    is_active: boolean;
    two_factor_enabled?: boolean;
    site: Site;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export interface Site {
    id: number;
    name: string;
    phone: string;
    address: string;
    email: string;
    total_area: number;
    buildings: Building[];
    batches?: Batch[];
    buildings_count: number;
    owner: User;
    is_active: boolean;
    created_at: string;
    updated_at: string;
};

export interface Building {
    id: number;
    name: string;
    type: string;
    capacity: number;
    site?: Site;
    site_id: number;
    batches: Batch[];
    is_active: boolean;
    current_quantity: number;
    created_at: string;
    updated_at: string;
};

export interface Batch {
    id: number;
    initial_quantity: number;
    current_quantity: number;
    start_date: string;
    age: number;
    site: Site;
    building: Building;
    breed: Breed;
    weighingSessions: WeighingSession[];
    dailyRecords: DailyRecord[];
    current_average_weight: number;
    current_uniformity: number;
    current_cv: number;
    total_mortality: number;
    total_feed_consumed: number;
    total_water_consumed: number;
    status: 'active' | 'inactive';
    created_at: string;
    updated_at: string;
}

export interface WeighingSession {
    id: number;
    date: string;
    sample_size: number;
    age_in_days: number;
    average_weight: number;
    uniformity_score: number;
    cv: number;
    feed_conversion_ratio: number | null;
    standard_deviation: number;
    target_weight_ref: number;
    gap: number;
    batch: Batch;
    user?: User;
    weightSamples: WeightSample[];
    created_at: string;
    updated_at: string;
}

export interface WeightSample {
    id: number;
    weighing_session_id: number;
    weight_value: number;
    gender: string;
    weighingSession: WeighingSession;
    created_at: string;
    updated_at: string;
}

export interface Breed {
    id: number;
    name: string;
    species: string;
    batches: Batch[];
    breedStandards: BreedStandard[];
    created_at: string;
    updated_at: string;
}

export interface BreedStandard {
    id: number;
    day_number: number;
    breed: Breed;
    target_weight: number;
    min_weight: number;
    max_weight: number;
    daily_feed_intake: number;
    cumulative_feed_intake: number;
    fcr: number;
    water_intake: number;
    created_at: string;
    updated_at: string;
}

export interface DailyRecord {
    id: number;
    date: string;
    batch_id: number;
    user_id: number;
    age_in_days: number;
    feed_consumed: number;
    water_consumed: number;
    morning_temperature: number;
    evening_temperature: number;
    humidity_percentage: number;
    mortality: number;
    culling: number;
    observations: string;
    batch?: Batch;
    user?: User;
    created_at: string;
    updated_at: string;
}

export interface Contact {
    id: number;
    name: string;
    email: string;
    message: string;
    created_at: string;
    updated_at: string;
}

export interface Faq {
    id: number;
    question: string;
    answer: string;
    status?: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export interface PaginatedResponse<T> {
    data: T[];
    meta: PaginationMeta;
}
