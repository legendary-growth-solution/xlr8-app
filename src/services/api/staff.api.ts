import { isAxiosError } from 'axios';
import { apiClient } from './api-client';

export type StaffRole = string;

export interface RoleInfo {
  key: string;
  name: string;
  builtin: boolean;
  permissions: string[];
}

export interface PermissionInfo {
  key: string;
  label: string;
}

export interface RoleFields {
  name: string;
  permissions: string[];
}

export interface StaffAccount {
  id: string;
  username: string;
  email: string;
  system_email: boolean;
  role: StaffRole;
  permissions: string[];
  must_change_password: boolean;
}

export interface StaffFields {
  username: string;
  email: string;
  role: StaffRole;
  password?: string;
}

export function requestError(error: unknown, fallback: string) {
  return isAxiosError<{ error?: string }>(error) ? error.response?.data?.error || fallback : fallback;
}

export const staffApi = {
  async login(identifier: string, password: string) {
    const { data } = await apiClient.post<{ access_token: string; user: StaffAccount }>(
      '/api/auth/login',
      { identifier, password }
    );
    return data;
  },
  async changePassword(current_password: string, new_password: string) {
    const { data } = await apiClient.post<{ access_token: string; user: StaffAccount }>(
      '/api/auth/password',
      { current_password, new_password }
    );
    return data;
  },
  async me(signal?: AbortSignal) {
    const { data } = await apiClient.get<{ user: StaffAccount }>('/api/auth/me', { signal });
    return data.user;
  },
  async list(signal?: AbortSignal) {
    const { data } = await apiClient.get<{ users: StaffAccount[]; assignable_roles: StaffRole[]; roles: RoleInfo[] }>(
      '/api/staff',
      { signal }
    );
    return data;
  },
  async save(fields: StaffFields, id?: string) {
    const { data } = id
      ? await apiClient.put<{ user: StaffAccount }>(`/api/staff/${id}`, fields)
      : await apiClient.post<{ user: StaffAccount }>('/api/staff', fields);
    return data.user;
  },
  async remove(id: string) {
    await apiClient.delete(`/api/staff/${id}`);
  },
};

export const rolesApi = {
  async list(signal?: AbortSignal) {
    const { data } = await apiClient.get<{ roles: RoleInfo[]; permissions: PermissionInfo[] }>(
      '/api/roles',
      { signal }
    );
    return data;
  },
  async save(fields: RoleFields, key?: string) {
    const { data } = key
      ? await apiClient.put<{ role: RoleInfo }>(`/api/roles/${key}`, fields)
      : await apiClient.post<{ role: RoleInfo }>('/api/roles', fields);
    return data.role;
  },
  async remove(key: string) {
    await apiClient.delete(`/api/roles/${key}`);
  },
};
