import { apiRequest } from './client';
import type { User } from './me';

export interface DashboardNewsItem {
  id: number;
  title: string;
  description: string;
  published_date: string;
  created_date: string;
}

export interface DashboardTool {
  id: number;
  name: string;
  icon: string;
  link: string;
  created_by: string | null;
  created_date: string;
  updated_by: string | null;
  updated_date: string;
}

export interface DashboardResponse {
  user: User;
  news: DashboardNewsItem[];
  tools: DashboardTool[];
}

export function getDashboard(): Promise<DashboardResponse> {
  return apiRequest<DashboardResponse>('/api/dashboard');
}
