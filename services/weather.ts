import * as Location from 'expo-location';

export interface WeatherData {
  temperature: number;
  humidity: number;
  condition: 'sunny' | 'cloudy' | 'rainy' | 'partly-cloudy' | 'night';
  location?: string;
}

export async function getWeather(): Promise<WeatherData | null> {
  try {
    // Request permission
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.log('Location permission denied');
      return null;
    }

    // Get current location
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Low, // Faster, sufficient for weather
    });

    const { latitude, longitude } = location.coords;

    // Fetch weather from Open-Meteo (free, no API key)
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,is_day&timezone=auto`
    );

    if (!response.ok) {
      throw new Error('Weather fetch failed');
    }

    const data = await response.json();
    const current = data.current;

    return {
      temperature: Math.round(current.temperature_2m),
      humidity: current.relative_humidity_2m,
      condition: getCondition(current.weather_code, current.is_day),
    };
  } catch (error) {
    console.error('Weather error:', error);
    return null;
  }
}

function getCondition(code: number, isDay: number): WeatherData['condition'] {
  // WMO Weather interpretation codes
  // https://open-meteo.com/en/docs
  
  if (!isDay) return 'night';
  
  if (code === 0) return 'sunny'; // Clear sky
  if (code <= 3) return 'partly-cloudy'; // Partly cloudy
  if (code <= 48) return 'cloudy'; // Fog, depositing rime fog
  if (code <= 67) return 'rainy'; // Drizzle, rain
  if (code <= 77) return 'cloudy'; // Snow
  if (code <= 99) return 'rainy'; // Rain showers, thunderstorm
  
  return 'sunny';
}