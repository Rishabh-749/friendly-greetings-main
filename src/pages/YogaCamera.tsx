import { useEffect, useState, useRef, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, RotateCcw, Camera, AlertCircle, CheckCircle2, XCircle, Image, Volume2, VolumeX, Timer, Trophy, Repeat } from "lucide-react";
import { updatePoseRecord, getPoseBestTime, getTodayPoseReps, incrementTodayPoseReps } from "@/lib/userActivityStorage";

// Pose guide images
import yogaTreePose from "@/assets/yoga-tree-pose.jpg";
import yogaChairPose from "@/assets/yoga-chair-pose.jpg";
import yogaCobraPose from "@/assets/yoga-cobra-pose.jpg";
import yogaWarriorPose from "@/assets/yoga-warrior-pose.jpg";
import yogaDownwardDog from "@/assets/yoga-downward-dog.jpg";
import yogaTrianglePose from "@/assets/yoga-triangle-pose.jpg";
import yogaShoulderStand from "@/assets/yoga-shoulder-stand.jpg";

interface PoseData {
  pose: string;
  confidence: number;
  hold_time: number;
  best_time: number;
  correct: boolean;
}

// Poses matching the Python model's POSE_LABELS
// targetDuration = recommended hold time per round (seconds)
// targetReps = realistic number of rounds to do across the day
const POSE_MAP: Record<string, { name: string; image: string | null; targetDuration: number; targetReps: number }> = {
  any: { name: "Any Pose", image: null, targetDuration: 60, targetReps: 3 },
  chair: { name: "Chair Pose", image: yogaChairPose, targetDuration: 30, targetReps: 4 },
  cobra: { name: "Cobra Pose", image: yogaCobraPose, targetDuration: 20, targetReps: 5 },
  dog: { name: "Downward Dog", image: yogaDownwardDog, targetDuration: 45, targetReps: 3 },
  tree: { name: "Tree Pose", image: yogaTreePose, targetDuration: 30, targetReps: 4 },
  triangle: { name: "Triangle Pose", image: yogaTrianglePose, targetDuration: 25, targetReps: 4 },
  warrior: { name: "Warrior Pose", image: yogaWarriorPose, targetDuration: 40, targetReps: 4 },
  shoulder_stand: { name: "Shoulder Stand", image: yogaShoulderStand, targetDuration: 30, targetReps: 3 },
};

// Voice feedback helper
const speak = (text: string) => {
  if ('speechSynthesis' in window) {
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  }
};

const YogaCamera = () => {
  const [searchParams] = useSearchParams();
  const targetPose = searchParams.get("pose") || "any";
  const [poseData, setPoseData] = useState<PoseData>({
    pose: "unknown",
    confidence: 0,
    hold_time: 0,
    best_time: 0,
    correct: false,
  });
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [savedBestTime, setSavedBestTime] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  // === Timer state ===
  const targetDuration = POSE_MAP[targetPose]?.targetDuration ?? 30;
  const targetReps = POSE_MAP[targetPose]?.targetReps ?? 3;
  const [elapsed, setElapsed] = useState(0); // seconds spent in correct pose
  const [timerActive, setTimerActive] = useState(true); // user can pause
  const [completed, setCompleted] = useState(false);
  const completedAnnounced = useRef(false);

  // === Daily reps tracking ===
  const [todayReps, setTodayReps] = useState(0);

  const lastSavedTime = useRef(0);
  const lastVoiceFeedback = useRef<string>("");
  const lastFeedbackTime = useRef(0);

  // Load saved best time + today's reps on mount
  useEffect(() => {
    if (targetPose !== "any") {
      const saved = getPoseBestTime(targetPose);
      setSavedBestTime(saved);
    }
    setTodayReps(getTodayPoseReps(targetPose));
    // Reset timer when target pose changes
    setElapsed(0);
    setCompleted(false);
    completedAnnounced.current = false;
  }, [targetPose]);

  // Tick the pose timer while the user is in the correct pose
  useEffect(() => {
    if (!timerActive || completed) return;
    if (!poseData.correct) return;
    const id = setInterval(() => {
      setElapsed((e) => {
        const next = Math.min(targetDuration, e + 0.1);
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [timerActive, completed, poseData.correct, targetDuration]);

  // Mark completion + increment daily rep count
  useEffect(() => {
    if (!completed && elapsed >= targetDuration) {
      setCompleted(true);
      if (!completedAnnounced.current) {
        completedAnnounced.current = true;
        const newCount = incrementTodayPoseReps(targetPose);
        setTodayReps(newCount);
        if (voiceEnabled) {
          const remaining = Math.max(0, targetReps - newCount);
          const repsMsg = remaining > 0
            ? `${newCount} of ${targetReps} done today. ${remaining} more to go.`
            : `Daily goal complete! You finished all ${targetReps} rounds.`;
          speak(`Well done! Round complete. ${repsMsg}`);
        }
      }
    }
  }, [elapsed, targetDuration, completed, voiceEnabled, targetPose, targetReps]);

  // Voice feedback based on confidence and correctness
  useEffect(() => {
    if (!voiceEnabled || !isConnected) return;

    const now = Date.now();
    const timeSinceLastFeedback = now - lastFeedbackTime.current;
    
    // Only give feedback every 4 seconds minimum
    if (timeSinceLastFeedback < 4000) return;

    let feedback = "";
    const confidence = poseData.confidence;

    if (poseData.correct) {
      // Correct pose - give encouraging feedback
      if (confidence >= 90 && lastVoiceFeedback.current !== "excellent") {
        feedback = "Excellent! Perfect posture. Keep holding.";
        lastVoiceFeedback.current = "excellent";
      } else if (confidence >= 75 && confidence < 90 && lastVoiceFeedback.current !== "good") {
        feedback = `Good job! Confidence ${Math.round(confidence)} percent. You're doing great.`;
        lastVoiceFeedback.current = "good";
      } else if (confidence >= 60 && confidence < 75 && lastVoiceFeedback.current !== "nice") {
        feedback = `Nice! Confidence ${Math.round(confidence)} percent. Hold steady.`;
        lastVoiceFeedback.current = "nice";
      }
      
      // Celebrate milestones
      if (poseData.hold_time > 0 && Math.floor(poseData.hold_time) % 10 === 0 && poseData.hold_time > 1) {
        const seconds = Math.floor(poseData.hold_time);
        if (lastVoiceFeedback.current !== `milestone_${seconds}`) {
          feedback = `Amazing! ${seconds} seconds. Keep it up!`;
          lastVoiceFeedback.current = `milestone_${seconds}`;
        }
      }
    } else {
      // Incorrect pose - give corrective feedback
      if (confidence < 40 && lastVoiceFeedback.current !== "adjust_low") {
        feedback = `Confidence only ${Math.round(confidence)} percent. Please adjust your position. Check the pose guide.`;
        lastVoiceFeedback.current = "adjust_low";
      } else if (confidence >= 40 && confidence < 60 && lastVoiceFeedback.current !== "adjust_mid") {
        feedback = `Getting closer. Confidence ${Math.round(confidence)} percent. Make small adjustments.`;
        lastVoiceFeedback.current = "adjust_mid";
      }
    }

    if (feedback) {
      speak(feedback);
      lastFeedbackTime.current = now;
    }
  }, [poseData.confidence, poseData.correct, poseData.hold_time, voiceEnabled, isConnected]);

  // Save best time when it increases
  useEffect(() => {
    if (targetPose !== "any" && poseData.correct && poseData.hold_time > lastSavedTime.current) {
      lastSavedTime.current = poseData.hold_time;
      // Save every 2 seconds to avoid too many writes
      if (poseData.hold_time > savedBestTime && poseData.hold_time % 2 < 0.5) {
        updatePoseRecord(targetPose, poseData.hold_time);
        setSavedBestTime(poseData.hold_time);
      }
    }
  }, [targetPose, poseData.correct, poseData.hold_time, savedBestTime]);

  // Save final time when pose becomes incorrect
  const prevCorrect = useRef(false);
  useEffect(() => {
    if (prevCorrect.current && !poseData.correct && lastSavedTime.current > 0) {
      if (targetPose !== "any") {
        updatePoseRecord(targetPose, lastSavedTime.current);
        setSavedBestTime(Math.max(savedBestTime, lastSavedTime.current));
      }
      lastSavedTime.current = 0;
    }
    prevCorrect.current = poseData.correct;
  }, [poseData.correct, targetPose, savedBestTime]);

  // Fetch live status from Python backend (matches app.py /status endpoint)
  useEffect(() => {
    const interval = setInterval(() => {
      fetch("http://127.0.0.1:5000/status")
        .then((res) => {
          if (!res.ok) throw new Error("Connection failed");
          return res.json();
        })
        .then((data) => {
          setPoseData({
            pose: data.pose || "unknown",
            confidence: data.confidence || 0,
            hold_time: data.hold_time || 0,
            best_time: data.best_time || 0,
            correct: data.correct || false,
          });
          setIsConnected(true);
          setConnectionError(false);
        })
        .catch(() => {
          setIsConnected(false);
          setConnectionError(true);
        });
    }, 300);

    return () => clearInterval(interval);
  }, []);

  // Send target pose to Python backend on mount and when pose changes
  useEffect(() => {
    fetch("http://127.0.0.1:5000/set_pose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pose: targetPose }),
    }).catch(() => {});
  }, [targetPose]);

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return "text-green-600";
    if (confidence >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const getConfidenceBg = (confidence: number) => {
    if (confidence >= 80) return "bg-green-500";
    if (confidence >= 50) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getPoseDisplayName = (pose: string): string => {
    if (POSE_MAP[pose]) return POSE_MAP[pose].name;
    // Format snake_case to Title Case
    return pose
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const getPoseImage = (pose: string): string | null => {
    return POSE_MAP[pose]?.image || null;
  };

  return (
    <div className="min-h-screen bg-gradient-wellness">
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Link to="/">
            <Button variant="ghost" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              variant={voiceEnabled ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setVoiceEnabled(!voiceEnabled);
                if (!voiceEnabled) {
                  speak("Voice feedback enabled");
                } else {
                  window.speechSynthesis.cancel();
                }
              }}
              className="gap-2"
            >
              {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              {voiceEnabled ? "Voice On" : "Voice Off"}
            </Button>
            <Badge
              variant={isConnected ? "default" : "destructive"}
              className={isConnected ? "bg-green-600 text-white" : ""}
            >
              {isConnected ? "🟢 Connected to Python" : "🔴 Disconnected"}
            </Badge>
          </div>
        </div>

        {/* Connection Error Alert */}
        {connectionError && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Cannot connect to Python backend. Make sure the Flask server is running:
              <br />
              <code className="font-mono bg-destructive/20 px-2 py-1 rounded mt-2 inline-block">
                cd "classification model" && python app.py
              </code>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Video Stream */}
          <div className="lg:col-span-2">
            <Card className="shadow-gentle border-2 border-primary/20">
              <CardHeader className="pb-4">
                <CardTitle className="flex justify-between items-center flex-wrap gap-4">
                  <div className="flex items-center gap-2">
                    <Camera className="h-5 w-5 text-primary" />
                    <span>Live Pose Detection</span>
                  </div>

                  {/* Target Pose Badge */}
                  <Badge className="text-base px-4 py-2 bg-primary text-primary-foreground">
                    Target: {getPoseDisplayName(targetPose)}
                  </Badge>
                </CardTitle>
              </CardHeader>

              <CardContent>
                <div className="relative aspect-video bg-muted rounded-lg overflow-hidden border-4 border-primary/40">
                  {isConnected ? (
                    <>
                      <img
                        src="http://127.0.0.1:5000/video_feed"
                        alt="Live pose detection feed"
                        className="w-full h-full object-cover"
                      />

                      {/* Pose overlay badge */}
                      {poseData.pose !== "unknown" && poseData.pose !== "no_pose" && (
                        <div className="absolute top-4 left-4">
                          <Badge
                            className={`text-lg px-4 py-2 ${
                              poseData.correct
                                ? "bg-green-600 text-white"
                                : "bg-yellow-500 text-white"
                            }`}
                          >
                            {getPoseDisplayName(poseData.pose)}
                          </Badge>
                        </div>
                      )}

                      {/* Confidence overlay */}
                      <div className="absolute bottom-4 right-4 bg-background/90 rounded-lg px-4 py-2">
                        <span className={`font-bold text-lg ${getConfidenceColor(poseData.confidence)}`}>
                          {poseData.confidence.toFixed(0)}%
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-center text-muted-foreground">
                        <Camera className="h-16 w-16 mx-auto mb-4 opacity-50" />
                        <p className="text-lg font-medium">Waiting for camera feed...</p>
                        <p className="text-sm mt-2">Start the Python Flask server to begin</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Stats Panel */}
          <div className="space-y-6">
            {/* Confidence Card */}
            <Card className="shadow-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Detection Confidence</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center">
                    <span
                      className={`text-5xl font-bold ${getConfidenceColor(poseData.confidence)}`}
                    >
                      {poseData.confidence.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${getConfidenceBg(poseData.confidence)}`}
                      style={{ width: `${Math.min(100, poseData.confidence)}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Pose Timer Card */}
            <Card className={`shadow-card border-2 ${completed ? "border-green-500 bg-green-50" : "border-primary/30"}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  {completed ? <Trophy className="h-5 w-5 text-green-600" /> : <Timer className="h-5 w-5 text-primary" />}
                  Pose Timer
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-center">
                  <div className="text-sm text-muted-foreground">
                    Target: <span className="font-semibold text-foreground">{targetDuration}s</span>
                  </div>
                  <div className={`text-5xl font-bold mt-1 tabular-nums ${completed ? "text-green-600" : "text-primary"}`}>
                    {Math.max(0, targetDuration - elapsed).toFixed(1)}s
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {completed ? "Completed! 🎉" : poseData.correct ? "Counting…" : timerActive ? "Hold the correct pose to start" : "Paused"}
                  </div>
                </div>

                <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${completed ? "bg-green-500" : "bg-primary"}`}
                    style={{ width: `${Math.min(100, (elapsed / targetDuration) * 100)}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={timerActive ? "outline" : "default"}
                    size="sm"
                    onClick={() => setTimerActive((v) => !v)}
                    disabled={completed}
                  >
                    {timerActive ? "Pause" : "Resume"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={() => {
                      setElapsed(0);
                      setCompleted(false);
                      completedAnnounced.current = false;
                      setTimerActive(true);
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Daily Reps Tracker */}
            <Card className={`shadow-card border-2 ${todayReps >= targetReps ? "border-green-500 bg-green-50" : "border-primary/30"}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Repeat className={`h-5 w-5 ${todayReps >= targetReps ? "text-green-600" : "text-primary"}`} />
                  Daily Rounds
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-center">
                  <div className="text-sm text-muted-foreground">Today's progress</div>
                  <div className={`text-4xl font-bold mt-1 tabular-nums ${todayReps >= targetReps ? "text-green-600" : "text-primary"}`}>
                    {todayReps} <span className="text-2xl text-muted-foreground">/ {targetReps}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {todayReps >= targetReps
                      ? "Daily goal reached! 🎉"
                      : `${targetReps - todayReps} round${targetReps - todayReps === 1 ? "" : "s"} left today`}
                  </div>
                </div>

                <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${todayReps >= targetReps ? "bg-green-500" : "bg-primary"}`}
                    style={{ width: `${Math.min(100, (todayReps / targetReps) * 100)}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  {Array.from({ length: targetReps }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-3 w-3 rounded-full border ${
                        i < todayReps
                          ? "bg-green-500 border-green-600"
                          : "bg-muted border-border"
                      }`}
                    />
                  ))}
                </div>

                <p className="text-[11px] text-center text-muted-foreground">
                  Each completed timer = 1 round. Progress resets daily.
                </p>
              </CardContent>
            </Card>



            {/* Current Status Card */}
            <Card className="shadow-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Current Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center p-3 bg-muted rounded-lg">
                  <div className="text-sm text-muted-foreground">Hold Time</div>
                  <div className="text-2xl font-bold mt-1">{poseData.hold_time.toFixed(1)}s</div>
                </div>

                <div className="text-center p-3 bg-muted rounded-lg">
                  <div className="text-sm text-muted-foreground">Best Time (Saved)</div>
                  <div className="text-2xl font-bold mt-1 text-primary">
                    {Math.max(poseData.best_time, savedBestTime).toFixed(1)}s
                  </div>
                </div>

                <div
                  className={`flex items-center justify-center gap-2 p-4 rounded-lg ${
                    poseData.correct
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {poseData.correct ? (
                    <>
                      <CheckCircle2 className="h-5 w-5" />
                      <span className="font-semibold">Correct Pose!</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5" />
                      <span className="font-semibold">Adjust Your Pose</span>
                    </>
                  )}
                </div>

                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => window.location.reload()}
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Session
                </Button>
              </CardContent>
            </Card>

            {/* Tips Card */}
            <Card className="shadow-card bg-primary/5 border-primary/20">
              <CardContent className="pt-4">
                <p className="text-sm text-foreground">
                  💡 <strong>Tips for best results:</strong>
                </p>
                <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                  <li>• Stand back so your full body is visible</li>
                  <li>• Ensure good lighting</li>
                  <li>• Wear clothes that contrast with background</li>
                </ul>
              </CardContent>
            </Card>

            {/* Pose Guide Image */}
            {targetPose !== "any" && getPoseImage(targetPose) && (
              <Card className="shadow-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Image className="h-4 w-4" />
                    Pose Guide
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <img
                    src={getPoseImage(targetPose) || ""}
                    alt={`${getPoseDisplayName(targetPose)} guide`}
                    className="w-full rounded-lg object-cover aspect-square"
                  />
                  <p className="text-sm text-muted-foreground text-center mt-2">
                    Reference: {getPoseDisplayName(targetPose)}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default YogaCamera;
