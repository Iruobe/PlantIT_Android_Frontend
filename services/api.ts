import { auth } from "./firebase";

//TO DO : Update when deployed
//Dev and Production URLs
const DEV_API_URL = 'http://192.168.0.43:8000'; // Personal IP
const PROD_API_URL = 'https://nq6rajhu41.execute-api.eu-west-2.amazonaws.com';

//const API_BASE_URL = __DEV__ ? DEV_API_URL : PROD_API_URL;
const API_BASE_URL = PROD_API_URL; // Preping for productioon so Always use Lambda for now

// Types matching your FastAPI models
export interface Plant {
  plant_id: string;
  user_id: string;
  name: string;
  species?: string;
  goal: string;
  location?: string;
  health_status: string;
  health_score?: number;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface PlantCreate {
  name: string;
  species?: string;
  goal: string;
  location?: string;
}

export interface ScanResult {
  scan_id: string;
  plant_id: string;
  plant_type?: string;
  health_score: number;
  health_status: string;
  issues: string[];
  recommendations: string[];
  summary: string;
  scanned_at: string;
}

export interface ChatResponse {
  response: string;
  session_id: string;
}

export interface RecommendationResult {
  climate_summary: string;
  recommendations: PlantRecommendation[];
  general_advice: string;
  weather: {
    current_temp: number;
    humidity: number;
    temp_max: number;
    temp_min: number;
    precipitation: number;
    timezone: string;
  };
  climate_zone: string;
}

export interface PlantRecommendation {
  common_name: string;
  scientific_name: string;
  match_reason: string;
  difficulty: 'easy' | 'medium' | 'hard';
  care_tips: string[];
  time_to_harvest: string;
  goal_match: string[];
}

export interface CarePlanTask {
  task_id: string;
  plant_id: string;
  plant_name: string;
  task_type: string;
  title: string;
  description: string;
  frequency: string;
  times_per_week: number;
  priority: string;
  completed: boolean;
  completions_this_week: number;
  remaining_this_week?: number;
}

// Rate limit types
export interface UsageInfo {
  endpoint: string;
  used: number;
  limit: number;
  remaining: number;
  reset_at: string;
  friendly_name: string;
}

export interface RateLimitError {
  error: 'rate_limit_exceeded';
  message: string;
  used: number;
  limit: number;
  remaining: number;
  reset_at: string;
  friendly_name: string;
}

class ApiService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  private async getAuthToken(): Promise<string | null> {
    const user = auth.currentUser;
    if (!user) return null;
    return user.getIdToken();
  }

private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const token = await this.getAuthToken();
    
    const config: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      if (response.status === 401) {
        const errorData = await response.json().catch(() => ({
          detail: { error: 'auth_failed', message: 'Please sign in again' }
        }));
        
        const authError = new Error(errorData.detail?.message || 'Please sign in again') as Error & { 
          authErrorCode: string 
        };
        authError.authErrorCode = errorData.detail?.error || 'auth_failed';
        throw authError;
      }
      
      // Handle rate limiting with detailed info
      if (response.status === 429) {
        const errorData = await response.json().catch(() => ({
          detail: {
            error: 'rate_limit_exceeded',
            message: 'Too many requests. Please try again later.',
            used: 0,
            limit: 0,
            remaining: 0,
            reset_at: '',
            friendly_name: 'requests'
          }
        }));
        
        const rateLimitError = new Error(errorData.detail.message) as Error & { rateLimitInfo: RateLimitError };
        rateLimitError.rateLimitInfo = errorData.detail;
        throw rateLimitError;
      }
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || `HTTP ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  }

  // Health Check (no auth needed)
  async healthCheck(): Promise<{ status: string }> {
    return this.request('/health');
  }

  // Plants CRUD
  async getPlants(): Promise<Plant[]> {
    return this.request('/api/v1/plants/');
  }

  async getPlant(plantId: string): Promise<Plant> {
    return this.request(`/api/v1/plants/${plantId}`);
  }

  async createPlant(data: PlantCreate): Promise<Plant> {
    return this.request('/api/v1/plants/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deletePlant(plantId: string): Promise<void> {
    return this.request(`/api/v1/plants/${plantId}`, {
      method: 'DELETE',
    });
  }

  // Image Upload
  async getUploadUrl(plantId: string, filename: string = 'photo.jpg'): Promise<{ upload_url: string; key: string }> {
    return this.request(`/api/v1/plants/${plantId}/upload-url?filename=${filename}`, {
      method: 'POST',
    });
  }

  async uploadImageToS3(uploadUrl: string, imageUri: string): Promise<void> {
    const response = await fetch(imageUri);
    const blob = await response.blob();
    
    await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'image/jpeg',
      },
      body: blob,
    });
  }

  async confirmUpload(plantId: string, key: string): Promise<{ message: string; image_url: string }> {
    return this.request(`/api/v1/plants/${plantId}/confirm-upload?key=${encodeURIComponent(key)}`, {
      method: 'POST',
    });
  }

  // AI Scan
  async scanPlant(plantId: string): Promise<ScanResult> {
    return this.request('/api/v1/ai/scan', {
      method: 'POST',
      body: JSON.stringify({ plant_id: plantId }),
    });
  }

  // AI Chat
  async chat(message: string, sessionId: string = 'default', plantId?: string): Promise<ChatResponse> {
    return this.request('/api/v1/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        session_id: sessionId,
        plant_id: plantId,
      }),
    });
  }

  async clearChat(sessionId: string): Promise<void> {
    return this.request(`/api/v1/ai/chat/${sessionId}`, {
      method: 'DELETE',
    });
  }

  // Recommendations
  async getRecommendations(params: {
    goals: string[];
    latitude?: number;
    longitude?: number;
    space_type?: string;
    sunlight?: string;
    experience_level?: string;
  }): Promise<RecommendationResult> {
    return this.request('/api/v1/ai/recommendations', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  // Care Plans
  async getTodayTasks(): Promise<CarePlanTask[]> {
    return this.request('/api/v1/care-plans/today');
  }

  async generateCarePlan(plantId: string): Promise<{ message: string; tasks: CarePlanTask[] }> {
    return this.request(`/api/v1/care-plans/generate/${plantId}`, {
      method: 'POST',
    });
  }

  async completeTask(taskId: string, completedDate?: string): Promise<void> {
    return this.request(`/api/v1/care-plans/complete/${taskId}`, {
      method: 'POST',
      body: JSON.stringify({ completed_date: completedDate }),
    });
  }

  async uncompleteTask(taskId: string, completedDate?: string): Promise<void> {
    const params = completedDate ? `?completed_date=${completedDate}` : '';
    return this.request(`/api/v1/care-plans/complete/${taskId}${params}`, {
      method: 'DELETE',
    });
  }

  async getPlantCarePlan(plantId: string): Promise<CarePlanTask[]> {
    return this.request(`/api/v1/care-plans/plant/${plantId}`);
  }

  // Usage / Rate Limits
  async getUsage(): Promise<{ user_id: string; usage: Record<string, UsageInfo> }> {
    return this.request('/api/v1/usage/');
  }

  async getEndpointUsage(endpointKey: string): Promise<UsageInfo> {
    return this.request(`/api/v1/usage/${endpointKey}`);
  }
}

export const api = new ApiService();
