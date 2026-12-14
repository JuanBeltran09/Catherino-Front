import type {
  AdminLoginResponse,
  AdminSessionResponse,
  AdminUser,
  MfaEnrollmentResponse,
} from '../types';
import {
  apiRequest,
  clearInMemoryToken,
  setInMemoryToken,
} from './apiClient';

export const authService = {
  async login(
    identifier: string,
    password: string,
  ): Promise<AdminLoginResponse> {
    return apiRequest<AdminLoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
      skipAuthRefresh: true,
    });
  },

  async verify2fa(
    tempToken: string,
    code: string,
  ): Promise<AdminSessionResponse> {
    const data = await apiRequest<AdminSessionResponse>('/auth/2fa/verify', {
      method: 'POST',
      body: JSON.stringify({ tempToken, code }),
      skipAuthRefresh: true,
    });
    if (data?.accessToken) {
      setInMemoryToken(data.accessToken);
    }
    return data;
  },

  async startOnboarding(
    identifier: string,
    activationCode: string,
    password: string,
  ): Promise<MfaEnrollmentResponse> {
    return apiRequest<MfaEnrollmentResponse>('/auth/onboarding/start', {
      method: 'POST',
      body: JSON.stringify({ identifier, activationCode, password }),
      skipAuthRefresh: true,
    });
  },

  async verifyOnboarding(
    enrollmentToken: string,
    code: string,
  ): Promise<
    | (AdminSessionResponse & { activated: boolean })
    | { activated: boolean; message: string }
  > {
    const data = await apiRequest<
      | (AdminSessionResponse & { activated: boolean })
      | { activated: boolean; message: string }
    >('/auth/onboarding/verify', {
      method: 'POST',
      body: JSON.stringify({ enrollmentToken, code }),
      skipAuthRefresh: true,
    });
    if ('accessToken' in data && data.accessToken) {
      setInMemoryToken(data.accessToken);
    }
    return data;
  },

  async refresh(): Promise<AdminSessionResponse> {
    const data = await apiRequest<AdminSessionResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({}),
      skipAuthRefresh: true,
    });
    if (data?.accessToken) {
      setInMemoryToken(data.accessToken);
    }
    return data;
  },

  async getMe(): Promise<AdminUser> {
    return apiRequest<AdminUser>('/auth/me');
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({}),
        skipAuthRefresh: true,
      });
    } catch {
      // Limpiamos sesión en cliente aunque el servidor ya la haya invalidado
    } finally {
      clearInMemoryToken();
    }
  },
};
