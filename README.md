# 🏀 Basketball AI

**A basketball shooting-form analyzer that runs in your browser.**

Basketball AI lets you record or upload a video of your jump shot and take a closer look at your shooting mechanics. It uses pose detection to track body landmarks, measure different parts of your form, and give you feedback on what could be improved.

<div align="center">

|       🎥 Capture        |      🧠 Analyze       |          📊 Review           |         🏆 Track          |
| :---------------------: | :-------------------: | :--------------------------: | :-----------------------: |
| Record or upload a shot | Detect body landmarks | Get form scores and feedback | Follow progress over time |

</div>

---

## What is Basketball AI?

Getting a consistent jump shot takes practice, but it can be difficult to spot small problems in your own form. Basketball AI is designed to make those details easier to see.

The app analyzes body landmarks throughout a video and uses their positions to evaluate several parts of a player's shooting form:

- Foot spacing
- Elbow alignment
- Knee bend
- Knee distance and flare
- Knee direction
- Similarity to a Stephen Curry reference shot

You can use the app without an account, or sign in to save your analyses. Signed-in users also get access to the **Career** page, where they can look back at previous sessions and track their progress using MongoDB.

> **Note:** Basketball AI is an educational training tool. Its measurements are estimates and should not be treated as professional coaching advice or medical evaluations.

## Features

Here's what you can actually do with the app:

- Record a shot directly with your camera.
- Upload or drag and drop videos in MP4, MOV, WebM, M4V, AVI, or MKV format.
- Preview a video before starting an analysis, or replace it with another one.
- View an AI-generated skeleton overlay showing the detected body landmarks.
- Check your overall form score and individual metric scores.
- Pause the video and inspect specific moments.
- Open educational guides to understand what each metric measures.
- Analyze your form using a live camera feed.
- Save, revisit, delete, or clear previous analyses from your Career page.

## How the analysis works

The analysis goes through a few steps:

1. **Choose a video.** Record a new shot or upload an existing one in the Shot Workspace.
2. **Choose your shooting hand.** Select left or right so the measurements can be evaluated accordingly.
3. **Detect your body position.** The app uses different pose-detection models depending on the analysis:
   - Uploaded and recorded videos use **YOLO26s-Pose** with ONNX Runtime Web.
   - Live camera analysis uses **MediaPipe Pose Landmarker**.
4. **Measure your mechanics.** The detected joints are used to calculate distances and angles related to your shooting form.
5. **Calculate scores.** Measurements are converted into individual scores and an overall form score.
6. **Compare with a reference.** Elbow flare and knee angle are compared against a Stephen Curry reference shot.
7. **Review your results.** Feedback is displayed alongside the video. Signed-in users can also save the completed analysis.

A single incorrectly detected joint can throw off a measurement, so the app uses median and averaged frame measurements to reduce the effect of detection errors.

The YOLO pose model is cached in your browser after its first download. This means later visits in the same browser can reuse the downloaded model. Clearing browser data or storage eviction can remove the cache. Each new video still needs its own analysis.

## Pages and navigation

| Page           | Route           | What it's for                                           |
| -------------- | --------------- | ------------------------------------------------------- |
| Sign in        | `/`             | Log in with Auth0 or continue as a guest                |
| Home           | `/home`         | Introduction to the app and navigation                  |
| Shot Workspace | `/form-home`    | Record or upload a shot                                 |
| Shot Analysis  | `/form`         | Watch the pose overlay and review feedback              |
| Live Analysis  | `/form-live`    | Analyze shooting form through a live camera feed        |
| Career         | `/career`       | View saved analyses and progress over time              |
| Instructions   | `/demo`         | Learn how the app works and where its metrics come from |
| Metric Guides  | `/sections/:id` | Get a closer explanation of an individual metric        |

## What gets measured?

Each metric looks at a different part of the shooting motion.

| Metric           | What it looks at                                               |
| ---------------- | -------------------------------------------------------------- |
| Feet Distance    | Spacing between the feet and stance balance                    |
| Elbow Alignment  | Whether the shooting elbow stays near the body                 |
| Knee Bend        | The hip-knee-ankle angle                                       |
| Knee Distance    | Spacing and alignment between the knees                        |
| Knee Flare       | Whether the knees move away from a stable position             |
| Knee Direction   | Whether the knees face toward the target                       |
| Curry Comparison | Similarity in elbow flare and knee angle to the reference shot |

### Understanding the scores

Scores are grouped into four ranges:

<div align="center">

|   Excellent   | Above Average |   Mediocre   |    Poor     |
| :-----------: | :-----------: | :----------: | :---------: |
| 🟢 **85–100** | 🟡 **65–84**  | 🟠 **41–64** | 🔴 **0–40** |

</div>

## Technology

The project uses a mix of frontend tools, computer vision models, and backend services.

- **React 19** and **TypeScript** – Main application and UI
- **Vite** – Development and build tooling
- **React Router** – Page navigation
- **Tailwind CSS** – Styling
- **YOLO26s-Pose** and **ONNX Runtime Web** – Pose detection for uploaded videos
- **MediaPipe Pose Landmarker** – Live pose detection
- **Netlify Functions** – Server-side functions
- **Auth0** – User authentication
- **MongoDB** – Saved career and analysis history
- **Camera and MediaRecorder APIs** – Recording video directly in the browser

## Getting started

Using the app is pretty straightforward:

1. Sign in or select **Continue as a guest**.
2. Open **Get Started**.
3. Record a jump shot or upload a video.
4. Preview it and select **Use This Video**.
5. Choose your shooting hand.
6. Let the pose analysis finish.
7. Review your scores, skeleton overlay, and feedback.
8. Use the metric guides to learn more about your results.

### Getting better analysis results

Pose detection depends heavily on video quality and how much of the player is visible. For more reliable results:

- Record from a full-body, front-facing view.
- Keep your shoulders, elbows, wrists, hips, knees, and ankles visible.
- Use bright, even lighting.
- Keep the camera steady.
- Record continuously from the setup through the release of the shot.

## Privacy

A few things worth knowing about how your data is handled:

- Uploaded-video analysis runs locally in your browser by default.
- Auth0 handles account authentication.
- MongoDB stores career history for signed-in users.
- Authentication secrets and database credentials are kept on the server.
- Guest sessions do not save career data.

## Limitations

Pose detection isn't perfect. Camera angle, loose clothing, poor lighting, motion blur, and video quality can all affect where a model detects joints. This can lead to inaccurate measurements or scores, even when the player's actual form hasn't changed.

The Curry comparison and other form scores are estimates for educational purposes. They are not medically validated measurements or a replacement for feedback from a qualified basketball coach.

Any third-party coaching videos or other media used for comparison remain the property of their respective creators and publishers.
