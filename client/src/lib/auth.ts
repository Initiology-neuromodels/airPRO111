import { apiRequest } from "@/lib/queryClient";
import type { LoginData, RegisterData, User } from "@shared/schema";

class AuthAPI {
  async login(data: LoginData): Promise<{ user: User; token: string }> {
    return apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async register(data: RegisterData): Promise<{ user: User; token: string }> {
    return apiRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async logout(): Promise<void> {
    const token = localStorage.getItem('authToken');
    if (token) {
      try {
        await apiRequest("/api/auth/logout", {
          method: "POST",
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
      } catch (error) {
        console.error('Logout error:', error);
      }
      localStorage.removeItem('authToken');
    }
  }

  async getCurrentUser(): Promise<User> {
    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('No auth token');
    }
    
    return apiRequest("/api/auth/me", {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
  }

  setToken(token: string): void {
    localStorage.setItem('authToken', token);
  }

  getToken(): string | null {
    // First check for OAuth token in cookies (from OAuth callback)
    const cookieToken = this.getCookieToken();
    if (cookieToken) {
      // Move OAuth token from cookie to localStorage
      this.setToken(cookieToken);
      this.clearCookieToken();
      return cookieToken;
    }
    
    // Fall back to localStorage
    return localStorage.getItem('authToken');
  }

  private getCookieToken(): string | null {
    const cookies = document.cookie.split(';');
    for (const cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'auth_token') {
        return decodeURIComponent(value);
      }
    }
    return null;
  }

  private clearCookieToken(): void {
    document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  }

  clearToken(): void {
    localStorage.removeItem('authToken');
  }
}

export const authAPI = new AuthAPI();