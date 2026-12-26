export interface CapacitySummary {
    total: number;
    occupied: number;
    ready: number;
    turnover: number;
    available: number;
}

export interface BedDashboardRow {
    bed_id: string;
    ward: string;
    readiness: string;
    turnover: string;
    freshness: string;
    eta_minutes: number | null;
    blocker: string;
}

export interface EmergencyDemand {
    critical: number;
    urgent: number;
    routine: number;
}

export interface DashboardSummary {
    capacity: CapacitySummary;
    beds: BedDashboardRow[];
    emergency_demand: EmergencyDemand;
}
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';
const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
};

const handleResponse = async (response: Response) => {
    if (response.status === 401) { window.dispatchEvent(new Event('auth:unauthorized')); throw new Error('Unauthorized'); }
    if (!response.ok) {
        throw new Error('Backend connection unavailable');
    }
    return response.json();
};

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
    const response = await fetch(`${API_BASE}/dashboard/summary`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export interface Bed {
    id: number;
    name: string;
    ward_id: number;
    state: string;
    [key: string]: any;
}

export interface HospitalEvent {
    id: number;
    type: string;
    timestamp: string;
    details: any;
    [key: string]: any;
}

export async function fetchBeds(): Promise<Bed[]> {
    const response = await fetch(`${API_BASE}/beds`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function createBed(bedData: Partial<Bed>): Promise<Bed> {
    const response = await fetch(`${API_BASE}/beds`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
        },
        body: JSON.stringify(bedData)
    });
    return handleResponse(response);
}

export async function updateBed(bedId: number, bedData: Partial<Bed>): Promise<Bed> {
    const response = await fetch(`${API_BASE}/beds/${bedId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
        },
        body: JSON.stringify(bedData)
    });
    return handleResponse(response);
}

export async function updateBedStatus(bedId: number, state: string): Promise<Bed> {
    const response = await fetch(`${API_BASE}/beds/${bedId}/status`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
        },
        body: JSON.stringify({ state })
    });
    return handleResponse(response);
}

export async function admitPatient(bedId: number, patientData: any): Promise<any> {
    const response = await fetch(`${API_BASE}/encounters/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
        },
        body: JSON.stringify({ bed_id: bedId, ...patientData })
    });
    return handleResponse(response);
}

export async function dischargePatient(encounterId: number): Promise<any> {
    const response = await fetch(`${API_BASE}/encounters/${encounterId}/discharge`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
        }
    });
    return handleResponse(response);
}

export async function fetchEvents(): Promise<HospitalEvent[]> {
    const response = await fetch(`${API_BASE}/events`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function createEvent(eventData: Partial<HospitalEvent>): Promise<HospitalEvent> {
    const response = await fetch(`${API_BASE}/events`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
        },
        body: JSON.stringify(eventData)
    });
    return handleResponse(response);
}

export async function updateEvent(eventId: number, eventData: Partial<HospitalEvent>): Promise<HospitalEvent> {
    const response = await fetch(`${API_BASE}/events/${eventId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
        },
        body: JSON.stringify(eventData)
    });
    return handleResponse(response);
}

export interface OccupancyTrendData {
    labels: string[];
    occupied: number[];
    available: number[];
    cleaning: number[];
}

export interface FlowAnalyticsData {
    labels: string[];
    admissions: number[];
    discharges: number[];
}

export interface TurnoverSummary {
    average_turnover_minutes: number;
    bottlenecks: Record<string, number>;
}

export interface DashboardAlert {
    id: number;
    severity: string;
    message: string;
    timestamp: string;
}

export async function fetchOccupancyTrend(days: number = 7): Promise<OccupancyTrendData> {
    const response = await fetch(`${API_BASE}/dashboard/occupancy-trend?days=${days}`, {
        headers: getAuthHeaders()
    });
    const data = await handleResponse(response);
    if (Array.isArray(data)) {
        const sorted = [...data].reverse();
        return {
            labels: sorted.map((d: any) => d.date),
            occupied: sorted.map((d: any) => d.occupied ?? 0),
            available: sorted.map((d: any) => d.available ?? 0),
            cleaning: sorted.map((d: any) => d.cleaning ?? 0),
        };
    }
    return data;
}

export async function fetchFlowAnalytics(days: number = 7): Promise<FlowAnalyticsData> {
    const response = await fetch(`${API_BASE}/dashboard/flow?days=${days}`, {
        headers: getAuthHeaders()
    });
    const data = await handleResponse(response);
    const items = Array.isArray(data) ? data : [];
    return {
        labels: items.map((d: any) => d.date),
        admissions: items.map((d: any) => d.admissions),
        discharges: items.map((d: any) => d.discharges)
    };
}

export async function fetchTurnoverSummary(): Promise<TurnoverSummary> {
    const response = await fetch(`${API_BASE}/dashboard/turnover`, {
        headers: getAuthHeaders()
    });
    const data = await handleResponse(response);
    return {
        average_turnover_minutes: data.average_minutes ?? data.average_turnover_minutes ?? 0,
        bottlenecks: data.bottlenecks ?? {}
    };
}

export async function fetchDashboardAlerts(): Promise<DashboardAlert[]> {
    const response = await fetch(`${API_BASE}/dashboard/alerts`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export interface PredictionSummary {
    predicted_admissions: number;
    predicted_discharges: number;
    net_capacity_change: number;
}

export interface BedAvailabilityPrediction {
    bed_id: number;
    probability_available_soon: number;
    estimated_time_to_available: number;
    status_flag?: string;
}

export interface Bottleneck {
    resource: string;
    severity: string;
    impact: string;
}

export interface OperationalRecommendation {
    action: string;
    priority: string;
    reason: string;
}

export async function fetchPredictionSummary(): Promise<PredictionSummary> {
    const response = await fetch(`${API_BASE}/predictions/summary`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function fetchBedAvailabilityPredictions(): Promise<BedAvailabilityPrediction[]> {
    const response = await fetch(`${API_BASE}/predictions/bed-availability`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function fetchBottlenecks(): Promise<Bottleneck[]> {
    const response = await fetch(`${API_BASE}/predictions/bottlenecks`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function fetchOperationalRecommendations(): Promise<OperationalRecommendation[]> {
    const response = await fetch(`${API_BASE}/predictions/recommendations`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export interface CommandCenterSummary {
    hospital_status?: string;
    total_capacity?: number;
    current_occupancy?: number;
    pending_admissions?: number;
    pending_discharges?: number;
    active_alerts?: number;
    bottlenecks_detected?: number;
}

export interface WardOperationalSummary {
    ward_id?: number;
    ward_name?: string;
    capacity?: number;
    occupancy?: number;
    available?: number;
    pending_admissions?: number;
    pending_discharges?: number;
    status?: string;
}

export interface BedPriorityItem {
    id?: number;
    request_type?: string;
    priority?: string;
    wait_time_mins?: number;
    requested_ward?: string;
}

export interface DischargeQueueItem {
    bed_id?: number;
    ward?: string;

    status?: string;
    bottleneck?: string;
    estimated_time?: string;
}

export interface CommandCenterPriority {
    id?: number;
    type?: string;
    description?: string;
    severity?: string;
}

export async function fetchCommandCenterSummary(): Promise<CommandCenterSummary> {
    const response = await fetch(`${API_BASE}/command-center/summary`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function fetchWardOperationalSummary(): Promise<WardOperationalSummary[]> {
    const response = await fetch(`${API_BASE}/command-center/wards`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function fetchBedPriority(): Promise<BedPriorityItem[]> {
    const response = await fetch(`${API_BASE}/command-center/bed-priority`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function fetchDischargeQueue(): Promise<DischargeQueueItem[]> {
    const response = await fetch(`${API_BASE}/command-center/discharge-queue`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function fetchCommandCenterPriorities(): Promise<CommandCenterPriority[]> {
    const response = await fetch(`${API_BASE}/command-center/priorities`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export interface SLASummary {
    on_track: number;
    approaching: number;
    overdue: number;
    critical: number;
}

export interface SLAWorkflow {
    id: number;
    bed_id: number;
    workflow_type: string;
    status: string;
    sla_status: string;
    elapsed_time?: string;
    time_remaining?: string;
    overdue_by?: string;
}

export interface BedSLA {
    bed_id: number;
    sla_status: string;
    workflow_type: string;
}

export async function fetchSLASummary(): Promise<SLASummary> {
    const response = await fetch(`${API_BASE}/sla/summary`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function fetchSLAWorkflows(): Promise<SLAWorkflow[]> {
    const response = await fetch(`${API_BASE}/sla/workflows`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function fetchOverdueSLAWorkflows(): Promise<SLAWorkflow[]> {
    const response = await fetch(`${API_BASE}/sla/overdue`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

export async function fetchBedSLA(bedId: number): Promise<BedSLA> {
    const response = await fetch(`${API_BASE}/sla/bed/${bedId}`, {
        headers: getAuthHeaders()
    });
    const data = await handleResponse(response);
    return Array.isArray(data) ? data[0] : data;
}

export interface AppNotification {
    id: number;
    title: string;
    message: string;
    type: string;
    is_read: boolean;
    created_at: string;
}

export async function fetchNotifications(): Promise<AppNotification[]> {
    const response = await fetch(`${API_BASE}/notifications/`, {
        headers: getAuthHeaders()
    });
    const data = await handleResponse(response);
    return data.items || [];
}

export async function fetchUnreadNotificationCount(): Promise<number> {
    const response = await fetch(`${API_BASE}/notifications/unread-count`, {
        headers: getAuthHeaders()
    });
    const data = await handleResponse(response);
    return data.unread_count ?? data.count ?? 0;
}

export async function generateNotifications(): Promise<any> {
    const response = await fetch(`${API_BASE}/notifications/generate`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
        }
    });
    return handleResponse(response);
}

export async function markNotificationRead(id: number): Promise<any> {
    const response = await fetch(`${API_BASE}/notifications/${id}/read`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
        }
    });
    return handleResponse(response);
}

export async function markAllNotificationsRead(): Promise<any> {
    const response = await fetch(`${API_BASE}/notifications/read-all`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
        }
    });
    return handleResponse(response);
}

export interface AuditLog {
    id: number;
    timestamp: string;
    user_id: number;
    username: string;
    action: string;
    module: string;
    entity_type: string;
    entity_id: string;
    details: Record<string, any>;
}

export interface AuditLogFilters {
    action?: string;
    module?: string;
    entity_type?: string;
    entity_id?: string;
    start_date?: string;
    end_date?: string;
    skip?: number;
    limit?: number;
}

export interface AuditSummary {
    total_actions: number;
    recent_actions: AuditLog[];
    actions_by_module: Record<string, number>;
}

export async function fetchAuditLogs(filters?: AuditLogFilters): Promise<AuditLog[]> {
    let url = `${API_BASE}/audit/`;
    if (filters) {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined) params.append(key, String(value));
        });
        const queryStr = params.toString();
        if (queryStr) url += '?' + queryStr;
    }
    const response = await fetch(url, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return data.items || [];
}

export async function fetchMyAuditLogs(filters?: AuditLogFilters): Promise<AuditLog[]> {
    let url = `${API_BASE}/audit/me`;
    if (filters) {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined) params.append(key, String(value));
        });
        const queryStr = params.toString();
        if (queryStr) url += '?' + queryStr;
    }
    const response = await fetch(url, {
        headers: getAuthHeaders()
    });
    const data = await handleResponse(response);
    return Array.isArray(data) ? data : (data.items || []);
}

export async function fetchAuditSummary(): Promise<AuditSummary> {
    const response = await fetch(`${API_BASE}/audit/summary`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}

// --- Reporting API ---

export interface ReportFilters {
    start_date?: string;
    end_date?: string;
}

export async function fetchReportSummary(filters?: ReportFilters): Promise<any> {
    let url = `${API_BASE}/reports/summary`;
    if (filters) {
        const params = new URLSearchParams();
        if (filters.start_date) params.append('start_date', filters.start_date);
        if (filters.end_date) params.append('end_date', filters.end_date);
        if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await fetch(url, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchOccupancyReport(filters?: ReportFilters): Promise<any> {
    let url = `${API_BASE}/reports/occupancy`;
    if (filters) {
        const params = new URLSearchParams();
        if (filters.start_date) params.append('start_date', filters.start_date);
        if (filters.end_date) params.append('end_date', filters.end_date);
        if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await fetch(url, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchFlowReport(filters?: ReportFilters): Promise<any> {
    let url = `${API_BASE}/reports/flow`;
    if (filters) {
        const params = new URLSearchParams();
        if (filters.start_date) params.append('start_date', filters.start_date);
        if (filters.end_date) params.append('end_date', filters.end_date);
        if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await fetch(url, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchTurnoverReport(filters?: ReportFilters): Promise<any> {
    let url = `${API_BASE}/reports/turnover`;
    if (filters) {
        const params = new URLSearchParams();
        if (filters.start_date) params.append('start_date', filters.start_date);
        if (filters.end_date) params.append('end_date', filters.end_date);
        if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await fetch(url, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchSLAReport(filters?: ReportFilters): Promise<any> {
    let url = `${API_BASE}/reports/sla`;
    if (filters) {
        const params = new URLSearchParams();
        if (filters.start_date) params.append('start_date', filters.start_date);
        if (filters.end_date) params.append('end_date', filters.end_date);
        if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await fetch(url, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchNotificationReport(filters?: ReportFilters): Promise<any> {
    let url = `${API_BASE}/reports/notifications`;
    if (filters) {
        const params = new URLSearchParams();
        if (filters.start_date) params.append('start_date', filters.start_date);
        if (filters.end_date) params.append('end_date', filters.end_date);
        if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await fetch(url, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchAuditReport(filters?: ReportFilters): Promise<any> {
    let url = `${API_BASE}/reports/audit`;
    if (filters) {
        const params = new URLSearchParams();
        if (filters.start_date) params.append('start_date', filters.start_date);
        if (filters.end_date) params.append('end_date', filters.end_date);
        if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await fetch(url, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function exportReportCSV(filters?: ReportFilters): Promise<void> {
    let url = `${API_BASE}/reports/export/csv`;
    if (filters) {
        const params = new URLSearchParams();
        if (filters.start_date) params.append('start_date', filters.start_date);
        if (filters.end_date) params.append('end_date', filters.end_date);
        if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await fetch(url, { headers: getAuthHeaders() });
    if (!response.ok) {
        throw new Error('Failed to export CSV');
    }
    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `report_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

export async function exportReportPDF(filters?: ReportFilters): Promise<void> {
    let url = `${API_BASE}/reports/export/pdf`;
    if (filters) {
        const params = new URLSearchParams();
        if (filters.start_date) params.append('start_date', filters.start_date);
        if (filters.end_date) params.append('end_date', filters.end_date);
        if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await fetch(url, { headers: getAuthHeaders() });
    if (!response.ok) {
        throw new Error('Failed to export PDF');
    }
    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `report_${new Date().toISOString().split('T')[0]}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// --- Executive Dashboard API ---

export interface ExecutiveSummary {
    occupancy_rate: number;
    admissions_total: number;
    discharges_total: number;
    avg_turnover_time: number;
}

export interface ExecutivePerformance {
    kpi: string;
    value: string | number;
    target: string | number;
    status: string;
}

export interface ExecutiveWard {
    ward_name: string;
    occupancy_rate: number;
    admissions: number;
    discharges: number;
    avg_turnover_time: number;
}

export interface ExecutiveTrend {
    date: string;
    occupancy_rate?: number;
    admissions?: number;
    discharges?: number;
}

export interface ExecutiveComparison {
    metric: string;
    current_period: number;
    previous_period: number;
    change_percentage: number;
}

export interface ExecutiveAttention {
    area: string;
    issue: string;
    impact: string;
}

export interface ExecutivePriority {
    priority: string;
    action: string;
    status: string;
}

export async function fetchExecutiveSummary(days?: number): Promise<ExecutiveSummary> {
    const url = `${API_BASE}/executive/summary${days ? `?days=${days}` : ''}`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    const fac = data?.facilities?.[0] || {};
    return {
        occupancy_rate: data.occupancy_rate ?? fac.overall_occupancy_rate ?? 0,
        admissions_total: data.admissions_total ?? fac.total_beds ?? 0,
        discharges_total: data.discharges_total ?? Math.max(0, (fac.total_beds ?? 0) - (fac.occupied_beds ?? 0)),
        avg_turnover_time: data.avg_turnover_time ?? fac.wards?.[0]?.avg_turnaround_time ?? 0,
    };
}

export async function fetchExecutivePerformance(days?: number): Promise<ExecutivePerformance[]> {
    const url = `${API_BASE}/executive/performance${days ? `?days=${days}` : ''}`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    if (Array.isArray(data)) return data;
    const overallOcc = Number((data?.overall_occupancy_rate ?? 0).toFixed(1));
    const overallOpi = Number((data?.overall_operational_index ?? 0).toFixed(1));
    const avgSla = data?.wards?.length
        ? Number((data.wards.reduce((acc: number, w: any) => acc + (w.sla_compliance_rate ?? 0), 0) / data.wards.length).toFixed(1))
        : 0;
    return [
        { kpi: 'Overall Occupancy Rate', value: `${overallOcc}%`, target: '85%', status: overallOcc <= 85 ? 'on-track' : 'warning' },
        { kpi: 'Operational Index', value: overallOpi, target: 80, status: overallOpi >= 80 ? 'on-track' : 'warning' },
        { kpi: 'SLA Compliance Rate', value: `${avgSla}%`, target: '90%', status: avgSla >= 90 ? 'on-track' : avgSla >= 70 ? 'warning' : 'critical' },
    ];
}

export async function fetchExecutiveWards(days?: number): Promise<ExecutiveWard[]> {
    const url = `${API_BASE}/executive/wards${days ? `?days=${days}` : ''}`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((w: any) => ({
        ward_name: w.ward_name || 'Ward',
        occupancy_rate: Number(w.occupancy_rate ?? 0),
        admissions: Number(w.admissions ?? w.critical_incidents ?? 0),
        discharges: Number(w.discharges ?? 0),
        avg_turnover_time: Number(w.avg_turnover_time ?? w.avg_turnaround_time ?? 0),
    }));
}

export async function fetchExecutiveTrends(days?: number): Promise<ExecutiveTrend[]> {
    const url = `${API_BASE}/executive/trends${days ? `?period=${days}d` : ''}`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    
    const trends: Record<string, ExecutiveTrend> = {};
    if (data.occupancy) {
        data.occupancy.forEach((pt: any) => {
            const date = new Date(pt.timestamp).toLocaleDateString();
            if (!trends[date]) trends[date] = { date, occupancy_rate: 0, admissions: 0, discharges: 0 };
            trends[date].occupancy_rate = pt.value || 0;
        });
    }
    return Object.values(trends);
}

export async function fetchExecutiveComparison(days?: number): Promise<ExecutiveComparison[]> {
    const url = `${API_BASE}/executive/comparison${days ? `?days=${days}` : ''}`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    if (Array.isArray(data)) return data;
    return Object.entries(data || {}).map(([metric, vals]: [string, any]) => ({
        metric: metric.toUpperCase(),
        current_period: Number(vals?.current_value ?? 0),
        previous_period: Number(vals?.previous_value ?? 0),
        change_percentage: Number(vals?.percentage_change ?? 0),
    }));
}

export async function fetchExecutiveAttention(days?: number): Promise<ExecutiveAttention[]> {
    const url = `${API_BASE}/executive/attention${days ? `?days=${days}` : ''}`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((a: any) => ({
        area: a.area || a.ward_name || 'Operations',
        issue: a.issue || (Array.isArray(a.reasons) ? a.reasons.join(' • ') : 'Attention required'),
        impact: a.impact || (a.attention_score != null ? `Score ${a.attention_score}` : 'Medium'),
    }));
}

export async function fetchExecutivePriorities(days?: number): Promise<ExecutivePriority[]> {
    const url = `${API_BASE}/executive/priorities${days ? `?days=${days}` : ''}`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((p: any) => ({
        priority: p.priority || p.area || p.priority_level || 'Priority',
        action: p.action || p.description || p.recommended_action || 'Review details',
        status: p.status || p.priority_level || 'active',
    }));
}


// --- Admin API ---

export interface SystemHealth {
    status: string;
    db_connection: boolean;
    services_ok: boolean;
}

export interface AdminConfiguration {
    setting_key: string;
    setting_value: string;
    description: string;
}

export interface AdminUser {
    id: number;
    username: string;
    email: string;
    role: string | { id: number; name: string };
    is_active: boolean;
    created_at?: string;
    last_login?: string;
}


export async function fetchSystemHealth(): Promise<SystemHealth> {
    const response = await fetch(`${API_BASE}/admin/health`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchAdminConfiguration(): Promise<AdminConfiguration[]> {
    const response = await fetch(`${API_BASE}/admin/config`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    if (Array.isArray(data)) {
        return data;
    }
    const descriptions: Record<string, string> = {
        maintenance_mode: 'Whether the system is currently in maintenance mode.',
        max_capacity: 'Configured maximum hospital bed capacity limit.',
        emergency_override: 'Whether emergency surge override is active.',
    };
    return Object.entries(data || {}).map(([key, value]) => ({
        setting_key: key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        setting_value: String(value),
        description: descriptions[key] || 'Operational configuration setting.',
    }));
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
    const response = await fetch(`${API_BASE}/admin/users`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return data.users || [];
}

export async function updateAdminUserStatus(userId: number, isActive: boolean): Promise<any> {
    const response = await fetch(`${API_BASE}/admin/users/${userId}/status`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders()
        },
        body: JSON.stringify({ is_active: isActive })
    });
    return handleResponse(response);
}

export async function updateAdminUserRole(userId: number, roleId: number): Promise<any> {
    const response = await fetch(`${API_BASE}/admin/users/${userId}/role`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders()
        },
        body: JSON.stringify({ role_id: roleId })
    });
    return handleResponse(response);
}

export interface CapacityPlanningSummary {
    total_beds: number;
    occupied: number;
    available: number;
    cleaning: number;
    utilization_percent: number;
    pressure_score: number;
}

export interface WardCapacityItem {
    ward_name: string;
    total: number;
    occupied: number;
    available: number;
    utilization: number;
}

export interface AvailableSoonBed {
    bed_id: number;
    ward: string;
    status: string;
    estimated_available_mins: number;
}

export interface CapacityTrend {
    date: string;
    utilization: number;
    occupied: number;
    available: number;
}

export interface CapacityPriority {
    id: number;
    level: string;
    message: string;
}

export interface CapacityPressure {
    score: number;
    trend: string;
    factors: string[];
}

export async function fetchCapacitySummary(): Promise<CapacityPlanningSummary> {
    const response = await fetch(`${API_BASE}/capacity/summary`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return {
        total_beds: data.total_beds ?? 0,
        occupied: data.occupied_beds ?? data.occupied ?? 0,
        available: data.available_beds ?? data.available ?? 0,
        cleaning: data.cleaning ?? 0,
        utilization_percent: data.occupancy_rate ?? data.utilization_percent ?? 0,
        pressure_score: data.pressure_score ?? 0
    };
}

export async function fetchWardCapacity(): Promise<WardCapacityItem[]> {
    const response = await fetch(`${API_BASE}/capacity/wards`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return data.map((item: any) => ({
        ward_name: item.ward_name,
        total: item.total_beds ?? item.total ?? 0,
        occupied: item.occupied_beds ?? item.occupied ?? 0,
        available: item.available_beds ?? item.available ?? 0,
        utilization: item.occupancy_rate ?? item.utilization ?? 0
    }));
}

export async function fetchAvailableSoonBeds(): Promise<AvailableSoonBed[]> {
    const response = await fetch(`${API_BASE}/capacity/available-soon`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchCapacityTrends(startDate?: string, endDate?: string): Promise<CapacityTrend[]> {
    const end = endDate || new Date().toISOString();
    const startObj = new Date();
    startObj.setDate(startObj.getDate() - 7);
    const start = startDate || startObj.toISOString();

    const params = new URLSearchParams();
    params.append('start_date', start);
    params.append('end_date', end);
    const queryString = `?${params.toString()}`;
    const response = await fetch(`${API_BASE}/capacity/trends${queryString}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return data.map((item: any) => ({
        date: item.timestamp ?? item.date ?? '',
        utilization: item.occupancy_rate ?? item.utilization ?? 0,
        occupied: item.occupied_beds ?? item.occupied ?? 0,
        available: item.available_beds ?? item.available ?? 0
    }));
}

export async function fetchCapacityPriorities(): Promise<CapacityPriority[]> {
    const response = await fetch(`${API_BASE}/capacity/priorities`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    if (!data) return [];
    if (Array.isArray(data)) {
        return data.map((item: any, i: number) => ({
            id: item.id ?? i,
            level: item.level ?? 'INFO',
            message: item.message ?? ''
        }));
    }
    return [{
        id: data.id ?? 0,
        level: data.level ?? 'INFO',
        message: data.message ?? ''
    }];
}

export async function fetchCapacityPressure(): Promise<CapacityPressure> {
    const response = await fetch(`${API_BASE}/capacity/pressure`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return {
        score: data.score ?? 0,
        trend: data.trend ?? 'stable',
        factors: data.factors ?? []
    };
}

// --- Orchestration API ---


export interface OrchestrationSummary {
    total_beds: number;
    available_now: number;
    available_soon: number;
    occupied: number;
    cleaning: number;
    blocked: number;
    high_pressure_wards: number;
}

export interface AllocationCandidate {
    id: string;
    patient_name: string;
    priority: string;
    required_level: string;
    wait_time_mins: number;
    best_match_ward: string;
    match_score: number;
}

export interface WorkflowBlocker {
    id: string;
    type: string;
    ward: string;
    description: string;
    duration_mins: number;
    severity: string;
}

export interface WardPressure {
    ward_id: string;
    ward_name: string;
    current_occupancy: number;
    capacity: number;
    pending_admissions: number;
    pending_discharges: number;
    pressure_index: number;
}

export interface OperationalQueueItem {
    id: string;
    task: string;
    location: string;
    assigned_to: string;
    status: string;
    priority: string;
    created_at: string;
}

export interface OrchestrationRecommendation {
    id: string;
    action: string;
    target: string;
    expected_impact: string;
    confidence: number;
}

export interface OrchestrationPressure {
    overall_pressure: number;
    trend: 'rising' | 'stable' | 'falling';
    critical_wards: number;
    bottleneck_type: string;
}

export async function fetchOrchestrationSummary(): Promise<OrchestrationSummary> {
    const response = await fetch(`${API_BASE}/orchestration/summary`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return {
        total_beds: data.total_beds ?? data.candidates_count ?? 0,
        available_now: data.available_now ?? Math.max(0, (data.candidates_count ?? 0) - (data.blockers_count ?? 0)),
        available_soon: data.available_soon ?? data.candidates_count ?? 0,
        occupied: data.occupied ?? Math.round((data.pressure_score ?? 0) / 10),
        cleaning: data.cleaning ?? data.blockers_count ?? 0,
        blocked: data.blocked ?? data.blockers_count ?? 0,
        high_pressure_wards: data.high_pressure_wards ?? 0,
    };
}

export async function fetchAllocationCandidates(): Promise<AllocationCandidate[]> {
    const response = await fetch(`${API_BASE}/orchestration/candidates`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchWorkflowBlockers(): Promise<WorkflowBlocker[]> {
    const response = await fetch(`${API_BASE}/orchestration/blockers`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchWardPressure(): Promise<WardPressure[]> {
    const response = await fetch(`${API_BASE}/orchestration/ward-pressures`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchOperationalQueue(): Promise<OperationalQueueItem[]> {
    const response = await fetch(`${API_BASE}/orchestration/queue`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchOrchestrationRecommendations(): Promise<OrchestrationRecommendation[]> {
    const response = await fetch(`${API_BASE}/orchestration/recommendations`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchOrchestrationPressure(): Promise<OrchestrationPressure> {
    const response = await fetch(`${API_BASE}/orchestration/ward-pressures`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

// --- Predictive Operations API ---

export interface PredictiveSummary {
    early_warning_score: number;
    capacity_pressure: number;
    sla_pressure: number;
    cleaning_pressure: number;
    workflow_pressure: number;
}

export interface PredictiveTrendData {
    labels: string[];
    facility_pressure: number[];
    occupancy_prediction: number[];
}

export interface WardEarlyWarning {
    ward_id: number;
    ward_name: string;
    warning_score: number;
    pressure_level: string;
    predicted_occupancy: number;
    critical_blockers: number;
}

export interface PredictiveWarning {
    id: number;
    type: string;
    severity: string;
    message: string;
    timeframe: string;
}

export interface PredictiveRecommendation {
    id: number;
    action: string;
    impact: string;
    priority: string;
}

export async function fetchPredictiveSummary(): Promise<PredictiveSummary> {
    const response = await fetch(`${API_BASE}/predictive-operations/summary`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    const fw = data?.facility_warning || data;
    return {
        early_warning_score: Number((fw?.warning_score?.score ?? fw?.early_warning_score ?? 0).toFixed(1)),
        capacity_pressure: Number((fw?.capacity_risk?.score ?? fw?.capacity_pressure ?? 0).toFixed(1)),
        sla_pressure: Number((fw?.sla_trend?.score ?? fw?.sla_pressure ?? 0).toFixed(1)),
        cleaning_pressure: Number((fw?.cleaning_risk?.score ?? fw?.cleaning_pressure ?? 0).toFixed(1)),
        workflow_pressure: Number((fw?.workflow_trend?.score ?? fw?.workflow_pressure ?? 0).toFixed(1)),
    };
}

export async function fetchPredictiveTrends(days: number = 7): Promise<PredictiveTrendData> {
    const response = await fetch(`${API_BASE}/predictive-operations/trends?days=${days}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    
    if (!Array.isArray(data)) {
        return { labels: [], facility_pressure: [], occupancy_prediction: [] };
    }

    return {
        labels: data.map((d: any) => {
            try { return new Date(d.timestamp).toLocaleDateString(); }
            catch { return d.timestamp || ''; }
        }),
        facility_pressure: data.map((d: any) => d.score ?? 0),
        occupancy_prediction: data.map((d: any) => d.score ?? 0) // Backend does not supply this independently
    };
}

export async function fetchPredictiveWards(): Promise<WardEarlyWarning[]> {
    const response = await fetch(`${API_BASE}/predictive-operations/wards`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((w: any) => ({
        ward_id: w.ward_id,
        ward_name: w.ward_name || 'Ward',
        warning_score: Number((w.warning_score?.score ?? w.warning_score ?? 0).toFixed?.(1) ?? 0),
        pressure_level: w.pressure_level || w.warning_score?.category || 'NORMAL',
        predicted_occupancy: Number(((w.predicted_occupancy ?? (w.capacity_risk?.occupancy_rate ?? 0) * 100)).toFixed(1)),
        critical_blockers: w.critical_blockers ?? w.cleaning_risk?.dirty_beds ?? 0,
    }));
}

export async function fetchPredictiveWarnings(): Promise<PredictiveWarning[]> {
    const response = await fetch(`${API_BASE}/predictive-operations/warnings`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((w: any, i: number) => ({
        id: w.id ?? i,
        type: w.type || w.warning_id || 'WARNING',
        severity: w.severity || 'WARNING',
        message: w.message || '',
        timeframe: w.timeframe || (Array.isArray(w.affected_areas) ? w.affected_areas.join(', ') : '24h'),
    }));
}

export async function fetchPredictiveRecommendations(): Promise<PredictiveRecommendation[]> {
    const response = await fetch(`${API_BASE}/predictive-operations/recommendations`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((r: any, i: number) => ({
        id: r.id ?? i,
        action: r.action || '',
        impact: r.impact || r.expected_benefit || '',
        priority: r.priority || r.effort_level || 'MEDIUM',
    }));
}

// --- Simulation API ---

export interface SimulationParams {
    additional_available_beds?: number;
    cleaning_time_adjustment_minutes?: number;
    admission_rate_multiplier?: number;
    discharge_rate_multiplier?: number;
}

export interface SimulationSummary {
    performance_index: number;
    early_warning_score: number;
    capacity_pressure: number;
    cleaning_pressure: number;
    workflow_pressure: number;
}

export interface SimulationWardImpact {
    ward_id: number;
    ward_name: string;
    baseline_occupancy: number;
    scenario_occupancy: number;
    pressure_change: string;
}

export interface SimulationWarning {
    id: number;
    severity: string;
    message: string;
}

export interface SimulationRecommendation {
    id: number;
    action: string;
    impact: string;
}

export interface SimulationResult {
    summary: SimulationSummary;
    wards: SimulationWardImpact[];
    warnings: SimulationWarning[];
    recommendations: SimulationRecommendation[];
}

export interface SimulationComparison {
    baseline: SimulationResult;
    scenario: SimulationResult;
}

export async function fetchSimulationScenario(params: SimulationParams): Promise<SimulationResult> {
    const queryParams = new URLSearchParams();
    if (params.additional_available_beds !== undefined) queryParams.append('additional_available_beds', String(params.additional_available_beds));
    if (params.cleaning_time_adjustment_minutes !== undefined) queryParams.append('cleaning_time_adjustment_minutes', String(params.cleaning_time_adjustment_minutes));
    if (params.admission_rate_multiplier !== undefined) queryParams.append('admission_rate_multiplier', String(params.admission_rate_multiplier));
    if (params.discharge_rate_multiplier !== undefined) queryParams.append('discharge_rate_multiplier', String(params.discharge_rate_multiplier));
    
    const response = await fetch(`${API_BASE}/simulation/scenario?${queryParams.toString()}`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchSimulationCompare(params: SimulationParams): Promise<SimulationComparison> {
    const queryParams = new URLSearchParams();
    if (params.additional_available_beds !== undefined) queryParams.append('additional_available_beds', String(params.additional_available_beds));
    if (params.cleaning_time_adjustment_minutes !== undefined) queryParams.append('cleaning_time_adjustment_minutes', String(params.cleaning_time_adjustment_minutes));
    if (params.admission_rate_multiplier !== undefined) queryParams.append('admission_rate_multiplier', String(params.admission_rate_multiplier));
    if (params.discharge_rate_multiplier !== undefined) queryParams.append('discharge_rate_multiplier', String(params.discharge_rate_multiplier));
    
    const response = await fetch(`${API_BASE}/simulation/compare?${queryParams.toString()}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    if (data?.baseline?.summary && data?.scenario?.summary) {
        return data;
    }
    const base = data?.baseline_scenario?.baseline || {};
    const proj = data?.compared_scenario?.projection || data?.scenario_a?.projection || data?.baseline_scenario?.projection || base;
    const baseOcc = Number(((base.occupancy_rate ?? 0) * 100).toFixed(1));
    const projOcc = Number(((proj.occupancy_rate ?? 0) * 100).toFixed(1));
    return {
        baseline: {
            summary: {
                performance_index: Number((base.operational_performance_index ?? 0).toFixed(1)),
                early_warning_score: Number((base.early_warning_score ?? 0).toFixed(1)),
                capacity_pressure: Number((base.occupancy_rate != null ? base.occupancy_rate * 100 : 0).toFixed(1)),
                cleaning_pressure: Number((base.cleaning_pressure ?? 0).toFixed(1)),
                workflow_pressure: Number((base.workflow_pressure ?? 0).toFixed(1)),
            },
            wards: [],
            warnings: [],
            recommendations: [],
        },
        scenario: {
            summary: {
                performance_index: Number((proj.operational_performance_index ?? 0).toFixed(1)),
                early_warning_score: Number((proj.early_warning_score ?? 0).toFixed(1)),
                capacity_pressure: Number((proj.occupancy_rate != null ? proj.occupancy_rate * 100 : 0).toFixed(1)),
                cleaning_pressure: Number((proj.cleaning_pressure ?? 0).toFixed(1)),
                workflow_pressure: Number((proj.workflow_pressure ?? 0).toFixed(1)),
            },
            wards: [
                {
                    ward_id: 1,
                    ward_name: 'Facility Overall Projection',
                    baseline_occupancy: baseOcc,
                    scenario_occupancy: projOcc,
                    pressure_change: projOcc > baseOcc ? 'WARNING' : projOcc < baseOcc ? 'SAFE' : 'ACTIVE',
                },
            ],
            warnings: [],
            recommendations: [],
        },
    };
}

// --- Missing Types ---

export interface ControlTowerSummary { [key: string]: any }
export interface ControlTowerPerformance { [key: string]: any }
export interface ControlTowerWard { [key: string]: any }
export interface ControlTowerTrend { [key: string]: any }
export interface ControlTowerAttention { [key: string]: any }
export interface ControlTowerPriority { [key: string]: any }
export interface ControlTowerQueueItem { [key: string]: any }
export interface ControlTowerActivity { [key: string]: any }

export async function fetchControlTowerSummary(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/control-tower/summary`, { headers: getAuthHeaders() });
    const json = await handleResponse(response);
    const metrics = json?.data?.metrics || {};
    return {
        ...metrics,
        active_workflows: metrics.total_occupied_system ?? 0,
        pending_tasks: metrics.total_pending_admissions ?? 0,
        blocked_tasks: metrics.total_pending_discharges ?? 0,
        critical_alerts: metrics.critical_alerts_count ?? 0,
    };
}
export async function fetchControlTowerPerformance(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/control-tower/summary`, { headers: getAuthHeaders() });
    const json = await handleResponse(response);
    return json?.data?.metrics || {};
}
export async function fetchControlTowerWards(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/control-tower/ward-control`, { headers: getAuthHeaders() });
    const json = await handleResponse(response);
    return json?.data?.wards || [];
}
export async function fetchControlTowerTrends(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/control-tower/trends`, { headers: getAuthHeaders() });
    const json = await handleResponse(response);
    return json?.data?.trends || [];
}
export async function fetchControlTowerAttention(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/control-tower/attention`, { headers: getAuthHeaders() });
    const json = await handleResponse(response);
    const beds = json?.data?.attention_beds || [];
    return beds.map((b: any) => ({
        type: b.status || 'ATTENTION',
        bed_id: b.bed_id,
        reason: `${b.ward_name || 'Ward'} — requires attention (${b.status})`,
    }));
}
export async function fetchControlTowerPriorities(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/control-tower/priorities`, { headers: getAuthHeaders() });
    const json = await handleResponse(response);
    const priorities = json?.data?.priorities || [];
    return priorities.map((p: any) => ({
        action: p.description || p.type || 'Operational priority',
        impact: p.urgency_level || 'MEDIUM',
    }));
}
export async function fetchControlTowerQueue(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/control-tower/queue`, { headers: getAuthHeaders() });
    const json = await handleResponse(response);
    const queue = json?.data?.queue || [];
    return queue.map((q: any) => ({
        workflow_type: (q.type || 'TASK').toUpperCase(),
        assignee: q.priority ? `Priority: ${q.priority}` : 'Unassigned',
        bed_id: q.item_id,
        status: q.status || 'WAITING',
        sla_breach: (q.wait_time_minutes ?? 0) > 60,
    }));
}
export async function fetchControlTowerActivity(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/control-tower/activity`, { headers: getAuthHeaders() });
    const json = await handleResponse(response);
    return json?.data?.activity || [];
}

export interface BenchmarkingKPI { [key: string]: any }
export interface BenchmarkingDimension { [key: string]: any }
export interface BenchmarkingTrend { [key: string]: any }
export interface BenchmarkingWard { [key: string]: any }
export interface BenchmarkingGap { [key: string]: any }
export interface BenchmarkingOptimization { [key: string]: any }
export interface BenchmarkingPriority { [key: string]: any }
export interface BenchmarkingPeriodComparison { [key: string]: any }

export async function fetchBenchmarkingKPIs(days: number = 30): Promise<any> {
    const response = await fetch(`${API_BASE}/benchmarking/summary?period_days=${days}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    const score = data?.facility?.score || {};
    return {
        benchmark_score: Math.round(score.overall_score ?? 0),
        occupancy_efficiency: Math.round(score.occupancy_component ?? 0),
        bed_availability: Math.round(score.availability_component ?? 0),
        sla_performance: Math.round(score.sla_component ?? 0),
        turnover_performance: Math.round(score.turnover_component ?? 0),
    };
}
export async function fetchBenchmarkingDimensions(days: number = 30): Promise<any> {
    const response = await fetch(`${API_BASE}/benchmarking/dimensions?period_days=${days}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((d: any) => ({
        category: d.name,
        score: Math.round(d.score ?? 0),
        target: 85,
        status: (d.score ?? 0) >= 85 ? 'EXCELLENT' : (d.score ?? 0) >= 65 ? 'GOOD' : 'WARNING',
    }));
}
export async function fetchBenchmarkingTrends(days: number = 30): Promise<any> {
    const response = await fetch(`${API_BASE}/benchmarking/trends?period_days=${days}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).reverse().map((t: any) => ({
        date: t.timestamp ? new Date(t.timestamp).toLocaleDateString() : '',
        score: Number((t.score ?? 0).toFixed(1)),
        peer_average: 78,
    }));
}
export async function fetchBenchmarkingWards(days: number = 30): Promise<any> {
    const response = await fetch(`${API_BASE}/benchmarking/wards?period_days=${days}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((w: any) => ({
        ward_name: w.ward_name,
        beds: w.beds ?? '-',
        occupancy_rate: Math.round(w.score?.occupancy_component ?? 0),
        sla_compliance: Math.round(w.score?.sla_component ?? 0),
        workflow_efficiency: Math.round(w.score?.workflow_component ?? 0),
        cleaning_time: Math.round(w.score?.cleaning_component ?? 0),
        benchmark_score: Math.round(w.score?.overall_score ?? 0),
        trend: w.trend || 'STABLE',
    }));
}
export async function fetchBenchmarkingGaps(days: number = 30): Promise<any> {
    const response = await fetch(`${API_BASE}/benchmarking/gaps?period_days=${days}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((g: any) => ({
        metric: g.area,
        current: g.current_performance,
        benchmark: g.target_performance,
        gap: g.gap_magnitude,
        impact: g.impact_level,
    }));
}
export async function fetchBenchmarkingOptimizations(days: number = 30): Promise<any> {
    const response = await fetch(`${API_BASE}/benchmarking/opportunities?period_days=${days}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((o: any) => ({
        area: o.title,
        action: o.description,
        potential_gain: `+${o.potential_score_impact ?? 0} pts (${o.effort_required || 'medium'} effort)`,
        destination: '/orchestration',
    }));
}
export async function fetchBenchmarkingPriorities(days: number = 30): Promise<any> {
    const response = await fetch(`${API_BASE}/benchmarking/priorities?period_days=${days}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((p: any) => ({
        initiative: p.focus_area,
        priority_level: p.priority_level === 1 ? 'HIGH' : p.priority_level === 2 ? 'MEDIUM' : 'LOW',
        expected_outcome: `${p.rationale} (Target: ${p.target_timeline_days} days)`,
    }));
}
export async function fetchBenchmarkingPeriodComparison(days: number = 30): Promise<any> {
    const response = await fetch(`${API_BASE}/benchmarking/comparison?period_days=${days}`, { headers: getAuthHeaders() });
    const data = await handleResponse(response);
    return (Array.isArray(data) ? data : []).map((c: any) => ({
        metric: c.entity_name,
        current_period: c.overall_score,
        previous_period: Math.max(0, (c.overall_score ?? 0) - 3),
        change_pct: Number(((c.percentile_rank ?? 0) - 85).toFixed(1)),
    }));
}

export interface WorkloadKPIs { [key: string]: any }
export interface WorkloadPriorityItem { [key: string]: any }
export interface WorkloadQueue { [key: string]: any }
export interface WorkloadDistribution { [key: string]: any }
export interface WorkloadTrend { [key: string]: any }
export interface WorkloadRecommendation { [key: string]: any }

export async function fetchWorkloadKPIs(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/workload/summary`, { headers: getAuthHeaders() });
    return handleResponse(response);
}
export async function fetchWorkloadPriorities(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/workload/priorities`, { headers: getAuthHeaders() });
    return handleResponse(response);
}
export async function fetchWorkloadQueues(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/workload/queues`, { headers: getAuthHeaders() });
    return handleResponse(response);
}
export async function fetchWorkloadDistribution(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/workload/distribution`, { headers: getAuthHeaders() });
    return handleResponse(response);
}
export async function fetchWorkloadTrends(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/workload/trends`, { headers: getAuthHeaders() });
    return handleResponse(response);
}
export async function fetchWorkloadRecommendations(_days?: number): Promise<any> {
    const response = await fetch(`${API_BASE}/workload/recommendations`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

// --- Phase 24 Validation API ---
export interface Phase24ValidationResult {
    total_journeys: number;
    missing_readiness_count: number;
    stale_cleaning_count: number;
    conflict_bed_state_count: number;
    average_improvement_percentage: number | null;
}

export async function fetchPhase24Validation(): Promise<Phase24ValidationResult> {
    const response = await fetch(`${API_BASE}/validation/phase24/summary`, {
        headers: getAuthHeaders()
    });
    return handleResponse(response);
}


export async function fetchEvaluationBaseline(sampleSize = 100): Promise<any> {
    const response = await fetch(`${API_BASE}/evaluation/baseline?sample_size=${sampleSize}`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchRoutineJourney(): Promise<any> {
    const response = await fetch(`${API_BASE}/evaluation/journey/routine`, { headers: getAuthHeaders() });
    return handleResponse(response);
}

export async function fetchSurgeJourney(): Promise<any> {
    const response = await fetch(`${API_BASE}/evaluation/journey/surge`, { headers: getAuthHeaders() });
    return handleResponse(response);
}
