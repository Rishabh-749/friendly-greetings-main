# 🌸 Sattva AI

<div align="center">

### AI-Powered Women's Wellness Platform

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-3178C6?style=for-the-badge&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/Backend-Flask-000000?style=for-the-badge&logo=flask&logoColor=white" />
  <img src="https://img.shields.io/badge/AI-TensorFlow%20%7C%20MoveNet-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white" />
  <img src="https://img.shields.io/badge/UI-TailwindCSS-38BDF8?style=for-the-badge&logo=tailwind-css&logoColor=white" />
</p>

*A modern AI-powered wellness platform designed to help women improve their physical and mental well-being through personalized yoga guidance, real-time pose detection, cycle tracking, nutrition planning, stress management, and holistic wellness insights.*

**React • TypeScript • Flask • TensorFlow • MoveNet • OpenCV**

</div>

---

## 📖 About the Project

**Sattva AI** is a modern full-stack wellness platform that combines Artificial Intelligence, Computer Vision, and personalized health tracking to create an interactive wellness experience for women.

The application integrates multiple wellness modules—including yoga, menstrual cycle tracking, nutrition planning, stress management, emergency guidance, and AI-assisted pose detection—into a single intuitive platform.

Using **Google MoveNet**, **TensorFlow**, and **OpenCV**, Sattva AI performs real-time yoga pose analysis through a local Flask service, providing instant posture validation and guided practice while maintaining a clean, responsive React interface.

Designed with a modular architecture, the platform demonstrates how AI can be applied to create practical, accessible, and user-centric healthcare experiences.

---

## 🌿 Why Sattva AI?

Women's wellness is multidimensional. Most applications focus on only one aspect—fitness, nutrition, meditation, or cycle tracking.

**Sattva AI** brings these essential wellness pillars together into one integrated platform, enabling users to monitor, improve, and maintain their overall well-being through intelligent guidance and personalized experiences.

The project showcases the integration of **Artificial Intelligence**, **Computer Vision**, and **Modern Web Technologies** to solve real-world wellness challenges with an intuitive user experience.

---

# ✨ Key Features

### 🤖 AI-Powered Yoga Assistance
- Real-time pose detection using Google MoveNet
- Live posture validation
- Voice-assisted workout guidance
- Hold-time tracking
- Pose accuracy monitoring
- Performance history

### 🌸 Women's Wellness
- Personalized onboarding
- Health profile management
- BMI-aware wellness recommendations
- Personalized dashboard

### 🥗 Nutrition Planner
- Daily meal logging
- Hydration tracking
- 30-day personalized meal plans
- Grocery & budget estimation
- Recipe suggestions

### 🌙 Cycle Tracker
- Menstrual cycle tracking
- Cycle phase estimation
- Symptom logging
- Wellness recommendations
- Acupressure guidance

### 🧠 Stress Management
- Guided breathing sessions
- Meditation exercises
- Body scan relaxation
- Voice-enabled mindfulness
- Visualization techniques

### 🚨 Emergency Support
- Country-specific emergency contacts
- Red-flag symptom awareness
- Emergency guidance resources

---

# 🏗️ Architecture Overview

```text
                   ┌──────────────────────────────┐
                   │     React + TypeScript       │
                   │         Frontend             │
                   └──────────────┬───────────────┘
                                  │
                           REST API Requests
                                  │
                   ┌──────────────▼───────────────┐
                   │        Flask Backend         │
                   │  Pose Detection Service      │
                   └──────────────┬───────────────┘
                                  │
          ┌───────────────────────┼────────────────────────┐
          │                       │                        │
          ▼                       ▼                        ▼
  Google MoveNet          TensorFlow Model          OpenCV Camera
```

---

# ⚡ Technology Stack

| Category | Technologies |
|-----------|--------------|
| Frontend | React 18, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui, Radix UI |
| Backend | Python, Flask |
| AI & ML | TensorFlow, TensorFlow Lite, MoveNet |
| Computer Vision | OpenCV |
| State Management | TanStack React Query, Context API |
| Data Storage | Browser LocalStorage |
| Routing | React Router DOM |
| Testing | Vitest *(configured)* |

---

# 🚀 Project Highlights

- ✅ AI-powered Yoga Pose Detection
- ✅ Personalized Women's Wellness Dashboard
- ✅ Modern Responsive User Interface
- ✅ Nutrition & Meal Planning
- ✅ Menstrual Cycle Tracking
- ✅ Guided Stress Management
- ✅ Computer Vision Integration
- ✅ Modular React Architecture
- ✅ Lightweight Local-First Data Storage
- ✅ Full-Stack React + Flask Application

---

> **Part 2** covers the project structure, folder explanations, setup instructions, environment configuration, and how to run the complete system locally.
> # 📂 Project Structure

```text
Sattva-AI/
│
├── 📁 src/                        # Frontend source code
│   ├── 📁 components/             # Reusable UI and wellness modules
│   ├── 📁 contexts/               # Global theme management
│   ├── 📁 hooks/                  # Custom React hooks
│   ├── 📁 lib/                    # User & local storage utilities
│   ├── 📁 pages/                  # Application pages
│   ├── 📁 assets/                 # Images and static assets
│   ├── App.tsx
│   └── main.tsx
│
├── 📁 classification model/       # Python AI backend
│   ├── app.py                     # Flask API server
│   ├── camera.py                  # Live webcam processing
│   ├── inference.py               # Pose classification
│   ├── movenet.py                 # MoveNet wrapper
│   ├── preprocessing.py           # Landmark normalization
│   ├── training.py                # Model training
│   ├── weights.best.hdf5          # Trained classifier
│   └── movenet_thunder.tflite     # MoveNet model
│
├── public/
├── package.json
├── vite.config.ts
└── README.md
```

---

# ⚙️ How It Works

Sattva AI combines a modern React frontend with a local AI inference backend to provide an interactive wellness experience.

### Step 1 — User Authentication

When the application starts, it checks the browser's local storage.

- Existing users are redirected to their dashboard.
- New users complete the onboarding process.
- Returning users can log in using their locally stored credentials.

---

### Step 2 — Personalized Wellness

After login, users receive access to:

- Yoga recommendations
- Nutrition planner
- Cycle tracker
- Stress management
- Emergency support
- Personal profile dashboard

All personal wellness records are stored locally for each user.

---

### Step 3 — AI Pose Detection

When the user opens **Yoga Camera** or **Pose Detection**:

1. React connects to the Flask backend.
2. Flask opens the webcam.
3. Google MoveNet detects body keypoints.
4. TensorFlow classifies the yoga pose.
5. Additional geometry validation checks posture accuracy.
6. Live feedback is displayed in real time.

Successful sessions are automatically recorded in the user's wellness history.

---

# 🚀 Getting Started

## Prerequisites

Before running the project, make sure you have installed:

- Node.js **18+**
- Python **3.10+**
- pip
- Webcam

---

# 💻 Frontend Setup

```bash
git clone https://github.com/your-username/Sattva-AI.git

cd Sattva-AI

npm install

npm run dev
```

The frontend will start at:

```text
http://localhost:5173
```

---

# 🤖 Backend Setup

Open a **second terminal**.

Navigate to the backend folder:

```bash
cd "classification model"
```

Since the repository does not include a `requirements.txt`, install the dependencies manually:

```bash
pip install flask flask-cors opencv-python numpy tensorflow pandas scikit-learn tensorflowjs
```

Start the Flask server:

```bash
python app.py
```

The backend runs at:

```text
http://127.0.0.1:5000
```

Keep the backend running while using:

- Yoga Camera
- Pose Detection

---

# ▶️ Running the Complete System

### Terminal 1

```bash
npm run dev
```

### Terminal 2

```bash
cd "classification model"

python app.py
```

Open:

```text
http://localhost:5173
```

The frontend will automatically communicate with the Flask backend for live pose detection.

---

# 🔄 Application Flow

```text
User Opens Application
          │
          ▼
Login / Onboarding
          │
          ▼
Health Dashboard
          │
 ┌────────┼─────────┐
 │        │         │
 ▼        ▼         ▼
Yoga   Nutrition  Cycle Tracker
 │
 ▼
Pose Detection
 │
 ▼
Flask Backend
 │
 ▼
MoveNet + TensorFlow
 │
 ▼
Real-Time Feedback
 │
 ▼
Store Results in Local Storage
```

---

# 📌 Notes

- The frontend and backend must be started separately.
- The Flask backend is required for all AI-powered pose detection features.
- Webcam access must be enabled in your browser.
- The backend currently expects requests on:

```text
http://127.0.0.1:5000
```
# 🧠 AI Pose Detection Pipeline

Sattva AI uses a hybrid **Computer Vision + Machine Learning** pipeline to evaluate yoga poses in real time. The frontend captures user interactions while the Flask backend performs pose estimation and posture classification.

```text
 Webcam
    │
    ▼
OpenCV Video Capture
    │
    ▼
Google MoveNet
(Body Keypoint Detection)
    │
    ▼
Landmark Normalization
    │
    ▼
TensorFlow Pose Classifier
    │
    ▼
Geometry Validation
    │
    ▼
Pose Accuracy Evaluation
    │
    ▼
Live Feedback to React
    │
    ▼
Store Session History
```

### Pipeline Overview

- **OpenCV** captures live webcam frames.
- **Google MoveNet** detects 17 body landmarks.
- Keypoints are normalized before inference.
- A TensorFlow classification model predicts the yoga pose.
- Additional geometric validation improves prediction reliability.
- Results are streamed back to the frontend for live visual feedback.
- Completed sessions are stored in the user's local wellness history.

---

# 💾 Data Storage Strategy

Sattva AI follows a lightweight **local-first architecture**.

Instead of relying on a remote database, the application stores user-specific information inside the browser using **localStorage**.

Stored data includes:

- User Profiles
- Login Sessions
- Wellness Goals
- Yoga Progress
- Pose History
- Nutrition Logs
- Cycle Records
- Stress Sessions
- Theme Preferences

This approach keeps the project easy to run locally while demonstrating state management and data persistence without backend infrastructure.

> **Note:** LocalStorage is intended for demonstration purposes and is **not suitable for production healthcare applications**.

---

# 🌐 Application Routes

| Route | Description |
|--------|-------------|
| `/` | Login, onboarding, or dashboard entry |
| `/yoga` | Personalized yoga recommendations |
| `/pose-detection` | Live pose detection interface |
| `/yoga-camera` | AI-powered yoga practice with voice guidance |
| `/nutrition` | Nutrition planner and hydration tracker |
| `/cycle-tracker` | Menstrual cycle management |
| `/stress-management` | Guided relaxation and mindfulness |
| `/emergency` | Emergency contacts and health guidance |
| `/profile` | User profile and wellness history |

---

# 🔗 Flask API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/video_feed` | Streams live webcam frames |
| GET | `/status` | Returns current pose detection status |
| POST | `/set_pose` | Updates the target yoga pose |

These endpoints enable communication between the React frontend and the local AI inference backend.

---

# 📦 Core Modules

## 🧘 Yoga Module

Provides personalized yoga recommendations based on user goals and estimated wellness profile. Users can transition directly into AI-assisted pose practice.

---

## 🤖 Pose Detection

The AI engine combines MoveNet body landmark detection with TensorFlow classification to provide real-time yoga pose recognition and performance feedback.

---

## 🥗 Nutrition Planner

Includes:

- Meal logging
- Hydration tracking
- Health-specific food recommendations
- 30-day personalized meal plans
- Grocery estimation
- Budget planning

---

## 🌙 Cycle Tracker

Supports:

- Period logging
- Cycle prediction
- Symptom tracking
- Cycle phase estimation
- Personalized wellness suggestions

---

## 🧠 Stress Management

Provides guided wellness sessions including:

- Breathing exercises
- Meditation
- Body scan relaxation
- Visualization techniques

---

## 🚨 Emergency Support

Displays static emergency guidance including:

- Country-specific emergency contacts
- Red-flag symptom awareness
- Immediate response guidance

---

# 🔒 Privacy & Security

Current implementation focuses on local usability and rapid prototyping.

Current architecture:

- Browser-based localStorage persistence
- Local multi-user support
- Local authentication
- Local AI inference backend
- No external data collection

### Current Limitations

- Passwords are stored in localStorage for demonstration purposes.
- Authentication is not backed by a production server.
- No encrypted database storage.
- No cloud synchronization.

These choices simplify local development while leaving room for future production-ready improvements.

---

# 🧪 Testing & Build Status

| Feature | Status |
|----------|--------|
| Production Build | ✅ Supported |
| Frontend Development | ✅ Supported |
| Flask Backend | ✅ Supported |
| Pose Detection | ✅ Working |
| Multi-user Local Profiles | ✅ Working |
| Automated Testing | ⚠ Minimal Coverage |

The project includes **Vitest** configuration.

Current automated testing is limited, and running the existing tests requires installing the **jsdom** development dependency.

```bash
npm install -D jsdom
```

Production builds complete successfully using:

```bash
npm run build
```
---

# ⚠️ Known Limitations

Sattva AI is currently designed as a locally runnable prototype that demonstrates AI-assisted wellness features. While the core functionality is operational, several production-grade capabilities are intentionally outside the current scope.

- Browser `localStorage` is used instead of a database.
- User passwords are stored locally for demonstration purposes and are **not encrypted**.
- The Flask backend runs only on the local machine (`127.0.0.1:5000`).
- Frontend and backend must be started separately.
- The AI assistant is rule-based and does not use an external LLM.
- Webcam detection accuracy depends on lighting, camera angle, and full-body visibility.
- Python dependencies must be installed manually because a `requirements.txt` file is not currently included.
- Automated test coverage is minimal.

These limitations are acknowledged and provide opportunities for future improvements.

---

# 🚀 Future Roadmap

The project is designed with extensibility in mind. Planned enhancements include:

### 🤖 AI & Machine Learning

- Large Language Model (LLM) wellness assistant
- Personalized AI wellness recommendations
- Advanced yoga pose evaluation
- Progress prediction using ML
- AI-generated health insights

### ☁️ Backend & Cloud

- Secure authentication backend
- PostgreSQL / MongoDB integration
- Password hashing with bcrypt
- Cloud synchronization
- REST API authentication
- User data backup

### 📱 User Experience

- Mobile application
- Push notifications
- Daily wellness reminders
- Dark/Light theme enhancements
- Multi-language support

### 🏥 Healthcare Features

- Wearable device integration
- Smart health reports
- Doctor consultation module
- Appointment scheduling
- PDF wellness reports
- Health analytics dashboard

---

# 🤝 Contributing

Contributions are welcome.

If you'd like to improve Sattva AI:

1. Fork the repository
2. Create a feature branch

```bash
git checkout -b feature/your-feature
```

3. Commit your changes

```bash
git commit -m "Add your feature"
```

4. Push your branch

```bash
git push origin feature/your-feature
```

5. Open a Pull Request

---

# 📄 License

This project is released for educational and portfolio purposes.

Feel free to explore, learn from, and extend the project while maintaining appropriate attribution.

---

# 👨‍💻 Author

<div align="center">

## **Rishabh Jagtap**

**Full Stack Developer | AI & Computer Vision Enthusiast**

Building modern web applications with a focus on scalable architecture, intuitive user experiences, and practical AI solutions.

### Connect With Me

🐙 GitHub  
https://github.com/Rishabh-749

💼 LinkedIn  
*(Add your LinkedIn profile here)*

🌐 Portfolio  
*(Coming Soon)*

</div>

---

# 🌟 Acknowledgements

This project was built using several outstanding open-source technologies.

Special thanks to the communities behind:

- React
- TypeScript
- Flask
- TensorFlow
- Google MoveNet
- OpenCV
- Tailwind CSS
- shadcn/ui
- Radix UI
- TanStack Query

Their tools and documentation made this project possible.

---

<div align="center">

## 🌸 Sattva AI

### *Empowering Women's Wellness Through Artificial Intelligence.*

If you found this project interesting, consider giving it a ⭐ on GitHub.

**Built with ❤️ by Rishabh Jagtap**

</div>
