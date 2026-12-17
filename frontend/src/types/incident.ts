export type SeverityLevel = 'P1' | 'P2' | 'P3' | 'P4';
export type IncidentStatus =
  | 'Detected'
  | 'Investigating'
  | 'Awaiting Verification'
  | 'Resolved'
  | 'Closed';

export interface TimelineEvent {
  id: number;
  incident_id: string;
  event_type: string;
  description: string;
  actor: string;
  is_failed_attempt: boolean;
  timestamp: string;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  affected_service: string;
  environment: string;
  severity: SeverityLevel;
  status: IncidentStatus;
  error_message?: string | null;
  logs?: string | null;
  detected_at: string;
  investigated_at?: string | null;
  resolved_at?: string | null;
  suspected_root_cause?: string | null;
  verified_root_cause?: string | null;
  resolution_steps?: string | null;
  failed_attempts?: string | null;
  engineer_feedback?: string | null;
  lessons_learned?: string | null;
  tags?: string | null;
  is_synthetic: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  timeline_events: TimelineEvent[];
}

export interface PaginatedIncidents {
  items: Incident[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ServiceNode {
  id: string;
  name: string;
  tier: string;
  status: 'healthy' | 'warning' | 'critical';
  depends_on?: string | null;
  description?: string | null;
  is_simulated: boolean;
  active_incident_count: number;
}

export interface DashboardStats {
  total_incidents: number;
  active_incidents: number;
  critical_incidents: number;
  resolved_incidents: number;
  resolution_rate: number;
  avg_resolution_minutes: number;
  recurring_incidents: number;
  synthetic_count: number;
  severity_distribution: { severity: string; count: number }[];
  frequently_affected_services: { service: string; count: number }[];
  incident_trends: { date: string; count: number }[];
  integration_status: Record<string, string>;
}
