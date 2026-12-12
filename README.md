# 🏀 Basketball AI

<div align="center">

**AI-powered basketball shooting form analysis in your browser**

Record or upload a jump shot. Detect your form. Improve every shot.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://netlify.com/)

</div>

<br>

<div align="center">

|    🎥 Capture    |    🧠 Analyze    |     📊 Improve      |        🏆 Track        |
| :--------------: | :--------------: | :-----------------: | :--------------------: |
| Record or upload | Detect body pose | Receive form scores | Review career progress |

</div>

---

## Overview

Basketball AI uses computer vision to evaluate basketball shooting form directly in the browser. The app detects body landmarks throughout a recorded or uploaded video, then calculates scores for:

- Feet distance
- Elbow alignment
- Knee bend
- Knee distance and flare
- Knee direction
- Similarity to a Stephen Curry reference shot

Users can continue as a guest or sign in to save analysis history. The Career page tracks progress over time and uses MongoDB for signed-in profiles.

<div style="border-left: 4px solid #f59e0b; background-color: rgba(245, 158, 11, 0.1); padding: 12px 16px; border-radius: 4px; margin: 16px 0;">
  <strong style="color: #f59e0b;">⚠️ IMPORTANT:</strong>
  <p style="margin: 4px 0 0 0; color: inherit;">
    Basketball AI is an educational training tool, not a medical or professional coaching system.
  </p>
</div>

## ✨ What You Can Do

- Record a shot with your camera
- Upload or drag-and-drop an MP4, MOV, WebM, M4V, AVI, or MKV video
- Preview and replace a selected video
- Analyze the shot with an AI-generated pose overlay
- View overall and individual form scores
- Pause and inspect the video at any point
- Learn about each form metric through linked educational pages
- Analyze a live camera feed
- Save, review, delete, or clear career analysis history

## 🔄 How It Works

1. **Select or record a shot** in the Shot Workspace.
2. **Choose shooting hand**: left or right.
3. **Detect the pose**:
   - Recorded videos use YOLO26s-Pose with ONNX Runtime Web.
   - Live analysis uses MediaPipe Pose Landmarker.
4. **Measure the form** using distances and angles from the detected joints.
5. **Calculate scores** for the different shooting mechanics.
6. **Compare** elbow flare and knee angle with a Stephen Curry reference shot.
7. **Display feedback** and save completed analyses for signed-in users.

The analysis uses median and averaged frame measurements to reduce the impact of an incorrectly detected landmark.
The browser caches the YOLO pose model locally after its first download, so later visits in the same browser can reuse it. Clearing site data or browser storage eviction may remove the cache; each new video still needs to be analyzed.

## 🗺️ Main Pages

| Page           | Route           | Description                          |
| -------------- | --------------- | ------------------------------------ |
| Sign in        | `/`             | Auth0 sign-in or guest access        |
| Home           | `/home`         | App introduction and navigation      |
| Shot Workspace | `/form-home`    | Record or upload a shot              |
| Shot Analysis  | `/form`         | Pose overlay and detailed feedback   |
| Live Analysis  | `/form-live`    | Real-time camera-based form analysis |
| Career         | `/career`       | Saved progress and session history   |
| Instructions   | `/demo`         | App overview and metric sources      |
| Metric Guides  | `/sections/:id` | Details about one form metric        |

## 📊 Form Metrics

| Metric           | What is checked                                    |
| ---------------- | -------------------------------------------------- |
| Feet Distance    | Foot spacing and stance balance                    |
| Elbow Alignment  | Whether the shooting elbow stays near the body     |
| Knee Bend        | Hip-knee-ankle angle                               |
| Knee Distance    | Knee spacing and alignment                         |
| Knee Flare       | Whether the knees move away from a stable position |
| Knee Direction   | Whether the knees face the target                  |
| Curry Comparison | Elbow flare and knee angle similarity              |

<br>

<div align="center">

|   Excellent   | Above Average |   Mediocre   |    Poor     |
| :-----------: | :-----------: | :----------: | :---------: |
| 🟢 **85-100** | 🟡 **65-84**  | 🟠 **41-64** | 🔴 **0-40** |

</div>

<br>

## 🛠️ Technology

- React 19 and TypeScript
- Vite
- React Router
- Tailwind CSS
- YOLO26s-Pose and ONNX Runtime Web
- MediaPipe Pose Landmarker
- Netlify Functions
- Auth0
- MongoDB
- Browser Camera and MediaRecorder APIs

## 🏀 Using the App

1. Sign in or continue as a guest.
2. Open **Get Started**.
3. Record or upload a jump-shot video.
4. Preview the video and select **Use This Video**.
5. Choose the shooting hand.
6. Wait for pose analysis to finish.
7. Review the scores and feedback.
8. Use the linked metric guides to learn how to improve.

### 🎯 For the best results

- Use a full-body, front-facing view
- Keep the shoulders, elbows, wrists, hips, knees, and ankles visible
- Use bright, even lighting
- Keep the camera stable
- Use an uninterrupted setup-to-release recording

## 🔒 Privacy

- Videos are processed locally for the default recorded-video analysis.
- Auth0 manages account authentication.
- MongoDB stores signed-in career history.
- Auth secrets and database credentials stay on the server.
- Guest mode does not save career data.

## ⚠️ Limitations

Pose measurements can be affected by camera angle, clothing, lighting, motion blur, and video quality. Professional comparisons are educational estimates, not validated medical or coaching diagnoses.

All third-party coaching media remains the property of its respective creators and publishers.
