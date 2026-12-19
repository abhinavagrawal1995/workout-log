# Workout Logger

A modern web-based fitness tracking application that helps you log and analyze your workout progress over time. Track your routine performance, monitor exercise progression, and share your fitness journey with others.

## 🏋️ What It Does

**Workout Logger** transforms your raw workout data into beautiful, organized progress tracking:

- **Parse Workout Logs**: Paste workout data from fitness apps (like Hevy) and automatically extract exercises, sets, reps, and weights
- **Track Routine Progress**: Organize workouts by routine (Full Body, Upper Body, etc.) and see your progression over time
- **Exercise Analysis**: View detailed history for each exercise with separate tracking for warmup vs working sets
- **Smart Data Handling**: Automatically handles both weight-based exercises (bench press, squats) and time-based exercises (planks, cardio)
- **Share Your Progress**: Generate public links to share your workout history with trainers, friends, or social media

## 🚀 Key Features

### Intelligent Workout Parsing

- Copy/paste workout logs from fitness apps
- Automatically detects routine type, date, exercises, and performance data
- Handles complex workout formats with sets, reps, weights, and durations

### Routine-Based Organization

- **Routines**: Your workout templates (e.g., "Full Body 1", "Push Day")
- **Workouts**: Specific instances of routines performed on dates
- **Progress Tracking**: See how you improve within each routine over time

### Advanced Exercise Tracking

- **Warmup vs Working Sets**: Clearly distinguishes and separately tracks warmup and working sets
- **Volume Calculations**: Automatically calculates working volume (excludes warmup sets)
- **Time-Based Exercises**: Special handling for exercises measured in time (planks, cardio)
- **Visual Progression**: Beautiful tables showing your improvement over time

### Modern UI/UX

- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Bootstrap Integration**: Clean, professional interface with smooth animations
- **Tab Navigation**: Easy switching between different routines
- **Visual Indicators**: Color-coded warmup sets and clear data presentation

### Sharing & Collaboration

- **Public Links**: Share your workout history with anyone
- **Privacy Control**: Your data is private by default, share only what you want
- **Trainer Friendly**: Perfect for sharing progress with personal trainers or workout partners
- **Browser Caching**: Public views are cached for 24 hours for faster loading
- **Dev Mode**: Add `?dev=true` to bypass cache and access debugging tools

## 📱 How to Use

### 1. **Sign Up & Login**

- Create an account or log in with your email
- Your workout data is securely stored and synced across devices

### 2. **Log Your Workouts**

- Paste your workout log from fitness apps (supports Hevy format)
- The app automatically parses exercises, sets, reps, weights, and times
- Example format:

  ```
  Full body 1
  December 14, 2024 at 6:30 AM

  Bench Press
  Set 1: 135 lbs x 8 [Warm-up]
  Set 2: 185 lbs x 5
  Set 3: 205 lbs x 3

  Plank
  Set 1: 1:30
  Set 2: 1:45
  ```

### 3. **Track Your Progress**

- View your workout history organized by routine
- See exercise progression with detailed tables
- Monitor volume increases and performance improvements
- Distinguish between warmup and working sets

### 4. **Share Your Journey**

- Generate shareable links to your workout history
- Perfect for sharing with trainers, workout partners, or social media
- Control what you share - your data stays private unless you choose to share
- **Cache Parameters**: 
  - Add `?dev=true` to shared links for debugging and cache bypass
  - Add `?cache` to show cache status information
  - Cached data refreshes automatically every 24 hours

## 🛠️ Setup & Development

### Prerequisites

- Modern web browser with JavaScript ES6 module support
- Firebase project (for authentication and data storage)

### Quick Start

1. **Clone the repository**

   ```bash
   git clone <your-repo-url>
   cd workout-logger
   ```

2. **Set up Firebase credentials**

   ```bash
   cp firebase-config.template.js firebase-config.js
   # Edit firebase-config.js with your Firebase project credentials
   ```

3. **Start local development**

   ```bash
   firebase emulators:start
   ```

   This starts the Firebase Auth, Firestore, and Hosting emulators (ports configured in `firebase.json`).

4. **Open in browser**
   - App: `http://localhost:5050`
   - Emulator UI: `http://localhost:4000`
   - Login: sign up with any email/password in the app — the Auth emulator stores it locally
   - Dev mode: add `?dev=true` to bypass cache

### Firebase Setup

1. Create a new Firebase project at [Firebase Console](https://console.firebase.google.com)
2. Enable Authentication (Email/Password)
3. Create a Firestore database
4. Copy your config from Project Settings → General → Your apps
5. Paste the config into `firebase-config.js`

### Deployment

```bash
# Deploy to Firebase Hosting
firebase deploy --only hosting
```

## 🏗️ Technology Stack

- **Frontend**: Vanilla JavaScript (ES6 modules), HTML5, CSS3, Bootstrap 5
- **Backend**: Firebase (Authentication, Firestore, Hosting)
- **Architecture**: Single-page application with domain-driven design
- **Styling**: Bootstrap 5 with custom CSS and gradient themes

## 🚀 Performance & Caching

### Browser Caching for Public Views

- **Automatic Caching**: Public workout views are cached in browser localStorage for 24 hours
- **Faster Loading**: Subsequent visits load instantly from cache
- **Smart Refresh**: Cache automatically expires and refreshes after 24 hours

### Developer Tools

- **Dev Mode**: Add `?dev=true` to any public link to:
  - Bypass all caching
  - Show cache status information
  - Access cache control buttons (Clear Cache, Refresh Data)
  - Display dev mode indicator

- **Cache Status**: Add `?cache` to show cache information without dev mode

### URL Parameters

- `?uid=USER_ID` - View public workout history
- `?dev=true` - Enable developer mode (bypasses cache, shows debug info)
- `?cache` - Show cache status information

## 📊 Supported Workout Formats

Currently supports workout logs from:

- **Hevy** (primary format)
- Any text format following the pattern: Routine Name → Date → Exercises → Sets

The parser is flexible and can be extended to support additional fitness app formats.
