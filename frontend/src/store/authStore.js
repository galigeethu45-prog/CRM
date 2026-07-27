import { create } from 'zustand';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1/';

export const useAuthStore = create((set) => ({
  isAuthenticated: !!localStorage.getItem('access_token'),
  user: null,
  token: localStorage.getItem('access_token') || null,
  refreshToken: localStorage.getItem('refresh_token') || null,
  isLoading: false,
  error: null,

  setTokens: (access, refresh) => {
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
    set({ token: access, refreshToken: refresh });
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    
    try {
        // Use the custom login endpoint instead of default token endpoint
        const response = await axios.post(`${API_BASE_URL}login/`, {
            username: email,
            email: email,
            password: password
        });

        const { access, refresh } = response.data;
        
        // Save tokens
        localStorage.setItem('access_token', access);
        localStorage.setItem('refresh_token', refresh);

        set({
            isAuthenticated: true,
            token: access,
            refreshToken: refresh,
            isLoading: false
        });

        // Fetch the real user profile (with role) from the backend
        await useAuthStore.getState().fetchUser();
        
        return { success: true };
    } catch (error) {
        const errorMessage = error.response?.data?.error || 
                            error.response?.data?.detail || 
                            'Invalid credentials';
        set({ 
            isLoading: false, 
            error: errorMessage
        });
        return { success: false, error: errorMessage };
    }
  },

  register: async (formData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await axios.post(`${API_BASE_URL}register/`, formData);
      set({ isLoading: false });
      return { success: true, data: response.data };
    } catch (error) {
      const errData = error.response?.data;
      let errorMessage;
      if (errData) {
        if (typeof errData === 'string') {
          errorMessage = errData;
        } else if (errData.detail) {
          errorMessage = errData.detail;
        } else if (typeof errData === 'object') {
          // Flatten DRF field errors: { field: ["msg1", "msg2"] }
          errorMessage = Object.entries(errData)
            .map(([field, msgs]) => {
              const text = Array.isArray(msgs) ? msgs.join(' ') : String(msgs);
              return `${field}: ${text}`;
            })
            .join('\n');
        }
      }
      if (!errorMessage) {
        // No response body -> network/server error
        errorMessage = error.message === 'Network Error'
          ? 'Cannot reach the server. Please ensure the backend is running.'
          : (error.message || 'Registration failed. Please try again.');
      }
      set({ isLoading: false, error: errorMessage });
      return { success: false, error: errorMessage };
    }
  },

  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    set({ isAuthenticated: false, user: null, token: null, refreshToken: null });
  },

  updateUser: (userData) => {
    set((state) => ({
      user: { ...state.user, ...userData }
    }));
  },

  fetchUser: async () => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) return;

      const response = await axios.get(`${API_BASE_URL}profile/`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      set({
        user: {
          id: response.data.id,
          name: `${response.data.first_name} ${response.data.last_name}`,
          email: response.data.email,
          role: response.data.role,
          avatar_url: response.data.avatar_url,
          first_name: response.data.first_name,
          last_name: response.data.last_name,
        }
      });
    } catch (error) {
      console.error('Failed to fetch user:', error);
    }
  },
}));
