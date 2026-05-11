const { execSync } = require('child_process');

// Get git commit hash (short version)
let gitHash = 'dev';
try {
  gitHash = execSync('git rev-parse --short HEAD').toString().trim();
} catch (e) {
  console.warn('Could not get git hash');
}

module.exports = {
  expo: {
    name: "Plant IT",
    slug: "PlantIT-AndroidFrontend",
    version: "1.0.0",
    orientation: "portrait",
    // icon: "./assets/images/icon.png",
    icon:"./assets/images/appicons/PlantIT_Home_page_app_icon(1024x1024px_transparent).png",
    scheme: "plantit",
    userInterfaceStyle: "automatic",
    splash: {
      image: "./assets/images/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.plantit.app"
    },
    android: {
      package: "com.plantit.app",
      googleServicesFile: "./google-services.json",
      adaptiveIcon: {
        backgroundColor: "#E6F4FE",
        foregroundImage: "./assets/images/android-icon-foreground.png",
        backgroundImage: "./assets/images/android-icon-background.png",
        monochromeImage: "./assets/images/android-icon-monochrome.png"
      },
      predictiveBackGestureEnabled: false,
      permissions: [
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION"
      ]
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/favicon.png"
    },
    plugins: [
      "expo-router",
      "expo-font",
      "expo-web-browser",
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission: "Plant IT needs your location to show local weather conditions for better plant care advice."
        }
      ],
      [
        "expo-build-properties",
        {
          android: {
            usesCleartextTraffic: true
          }
        }
      ]
    ],
    experiments: {
      typedRoutes: true
    },
    extra: {
      router: {},
      eas: {
        projectId: "ba3dc63f-b500-4762-bc25-e35176dcf854"
      },
      gitHash: gitHash
    }
  }
};