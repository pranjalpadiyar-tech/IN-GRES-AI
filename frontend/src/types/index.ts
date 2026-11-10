export type UserRole = 'GUEST' | 'USER' | 'RESEARCHER' | 'ADMIN' | 'SUPER_ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED' | 'PENDING_VERIFICATION';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  preferred_language: string;
  organization?: string;
  created_at: string;
  last_login?: string;
}

export interface SourceCitation {
  title: string;
  organization: string;
  page?: number;
  url?: string;
  excerpt: string;
  category?: string;
  reliability?: string;
  source_type?: string;
  published_date?: string;
}

export interface TrustedSource {
  id: string;
  name: string;
  organization: string;
  category: string;
  credibility_tier: string;
  domain: string;
  base_url: string;
  description: string;
  topics: string[];
  published_year?: number;
  citation_format?: string;
  is_active: boolean;
  verification_status?: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations: SourceCitation[];
  language: string;
  created_at: string;
  feedback?: number;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  pinned: boolean;
  message_count: number;
  created_at: string;
  updated_at: string;
  last_message_preview?: string;
}

export interface GroundwaterObservation {
  id: string;
  station_code: string;
  station_name: string;
  state: string;
  district: string;
  latitude: number;
  longitude: number;
  basin: string;
  pre_monsoon_mbgl: number;
  post_monsoon_mbgl: number;
  fluctuation_mbgl: number;
  stage_of_extraction_pct: number;
  category: 'SAFE' | 'SEMI_CRITICAL' | 'CRITICAL' | 'OVER_EXPLOITED' | 'SALINE';
  year: number;
  recharge_mcm?: number;
  extraction_mcm?: number;
}

export interface GroundwaterSummary {
  total_assessment_units: number;
  national_stage_of_extraction_pct: number;
  safe_pct: number;
  semi_critical_pct: number;
  critical_pct: number;
  over_exploited_pct: number;
  saline_pct: number;
  total_annual_recharge_bcm: number;
  annual_extractable_resource_bcm: number;
  total_extraction_bcm: number;
  reporting_year: number;
}

export interface StateMetric {
  state: string;
  total_recharge_bcm: number;
  total_extraction_bcm: number;
  stage_of_extraction_pct: number;
  safe_units: number;
  semi_critical_units: number;
  critical_units: number;
  over_exploited_units: number;
  saline_units: number;
  dominant_category: string;
}

export interface DocumentItem {
  id: string;
  user_id: string;
  title: string;
  original_filename: string;
  file_size_bytes: number;
  mime_type: string;
  chunk_count: number;
  status: 'PENDING' | 'PROCESSING' | 'INDEXED' | 'FAILED';
  summary?: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id?: string;
  user_email?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  details: Record<string, any>;
  ip_address?: string;
  timestamp: string;
}
