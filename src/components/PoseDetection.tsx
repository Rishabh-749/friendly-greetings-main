import { useEffect, useState, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, RotateCcw, CheckCircle2, XCircle, Play, Square, AlertCircle, Volume2, VolumeX } from "lucide-react";
import { Link } from "react-router-dom";

interface PoseData {
  pose: string;
  confidence: number;
  hold_time: number;
  best_time: number;
  correct: boolean;
}

const POSE_OPTIONS = [
  { value: "any", label: "Any Pose", modelName: "any" },
  { value: "chair", label: "Chair Pose", modelName: "chair" },
  { value: "cobra", label: "Cobra Pose", modelName: "cobra" },
  { value: "dog", label: "Downward Dog", modelName: "dog" },
  { value: "tree", label: "Tree Pose", modelName: "tree" },
  { value: "triangle", label: "Triangle Pose", modelName: "triangle" },
  { value: "warrior", label: "Warrior Pose", modelName: "warrior" },
  { value: "shoulder_stand", label: "Shoulder Stand", modelName: "shoulder_stand" },
];

const BACKEND_URL = "http://127.0.0.1:5000";

const speak = (text: string) => {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.volume = 1;
  window.speechSynthesis.speak(utterance);
};

const PoseDetection = () => {
  const [selectedPose, setSelectedPose] = useState("any");
  const [poseData, setPoseData] = useState<PoseData>({
    pose: "unknown", confidence: 0, hold_time: 0, best_time: 0, correct: false,
  });
  const [isConnected, setIsConnected] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [connectionError, setConnectionError] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const lastVoiceTime = useRef(0);
  const lastVoiceType = useRef("");

  // Voice feedback based on confidence
  useEffect(() => {
    if (!voiceEnabled || !isCameraActive || !isConnected) return;
    if (poseData.pose === "unknown" || poseData.pose === "no_pose") return;

    const now = Date.now();
    if (now - lastVoiceTime.current < 5000) return;

    const conf = poseData.confidence;
    let message = "";
    let type = "";

    if (conf >= 80 && poseData.correct) {
      type = "good";
      if (lastVoiceType.current !== "good") {
        message = `Great job! Your posture is excellent at ${Math.round(conf)} percent. Keep holding!`;
      }
    } else if (conf >= 50) {
      type = "adjust";
      if (lastVoiceType.current !== "adjust") {
        message = `Almost there. Confidence is ${Math.round(conf)} percent. Adjust your pose slightly.`;
      }
    } else if (conf > 0) {
      type = "low";
      if (lastVoiceType.current !== "low") {
        message = `Your accuracy is low at ${Math.round(conf)} percent. Please adjust your pose.`;
      }
    }

    if (message) {
      speak(message);
      lastVoiceTime.current = now;
      lastVoiceType.current = type;
    }
  }, [poseData.confidence, poseData.correct, poseData.pose, voiceEnabled, isCameraActive, isConnected]);

  // Fetch live status
  useEffect(() => {
    if (!isCameraActive) return;
    const interval = setInterval(() => {
      fetch(`${BACKEND_URL}/status`)
        .then((res) => { if (!res.ok) throw new Error("Failed"); return res.json(); })
        .then((data) => {
          setPoseData({
            pose: data.pose || "unknown", confidence: data.confidence || 0,
            hold_time: data.hold_time || 0, best_time: data.best_time || 0, correct: data.correct || false,
          });
          setIsConnected(true);
          setConnectionError(false);
        })
        .catch(() => { setIsConnected(false); setConnectionError(true); });
    }, 300);
    return () => clearInterval(interval);
  }, [isCameraActive]);

  // Send selected pose
  useEffect(() => {
    if (!isCameraActive) return;
    fetch(`${BACKEND_URL}/set_pose`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pose: selectedPose }),
    }).catch(() => {});
  }, [selectedPose, isCameraActive]);

  const getPoseDisplayName = (pose: string) => {
    const option = POSE_OPTIONS.find((p) => p.value === pose || p.modelName === pose);
    if (option) return option.label;
    if (pose === "no_pose") return "No Pose Detected";
    return pose.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  };

  const getConfidenceColor = (c: number) => c >= 80 ? "text-green-600" : c >= 50 ? "text-yellow-600" : "text-red-600";
  const getProgressColor = (c: number) => c >= 80 ? "bg-green-500" : c >= 50 ? "bg-yellow-500" : "bg-red-500";
  const getAccuracyLabel = (c: number) => c >= 80 ? "Excellent" : c >= 60 ? "Good" : c >= 40 ? "Fair" : c > 0 ? "Needs Adjustment" : "Waiting...";

  const handleToggleCamera = useCallback(() => {
    setIsCameraActive((prev) => !prev);
    if (isCameraActive) {
      window.speechSynthesis?.cancel();
      setPoseData({ pose: "unknown", confidence: 0, hold_time: 0, best_time: poseData.best_time, correct: false });
    }
  }, [isCameraActive, poseData.best_time]);

  const handleReset = useCallback(() => {
    window.speechSynthesis?.cancel();
    lastVoiceType.current = "";
    setPoseData({ pose: "unknown", confidence: 0, hold_time: 0, best_time: 0, correct: false });
  }, []);

  return (
    <div className="min-h-screen bg-gradient-wellness">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <Link to="/yoga">
            <Button variant="ghost"><ArrowLeft className="mr-2 h-4 w-4" />Back to Yoga</Button>
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => { setVoiceEnabled((v) => !v); if (voiceEnabled) window.speechSynthesis?.cancel(); }}
              title={voiceEnabled ? "Mute voice" : "Enable voice"}>
              {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </Button>
            <Badge className={isConnected ? "bg-green-600 text-white" : "bg-red-600 text-white"}>
              {isConnected ? "🟢 Connected" : "🔴 Disconnected"}
            </Badge>
          </div>
        </div>

        {connectionError && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Cannot connect to Python backend. Make sure the Flask server is running:<br />
              <code className="font-mono bg-destructive/20 px-2 py-1 rounded mt-2 inline-block">cd "classification model" && python app.py</code>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="shadow-gentle">
              <CardHeader>
                <CardTitle className="flex justify-between items-center flex-wrap gap-4">
                  <span>Webcam Pose Detection</span>
                  <div className="flex items-center gap-3">
                    <select value={selectedPose} onChange={(e) => setSelectedPose(e.target.value)}
                      className="px-3 py-2 rounded border text-sm bg-background" disabled={!isCameraActive}>
                      {POSE_OPTIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                    <Button variant={isCameraActive ? "destructive" : "default"} onClick={handleToggleCamera} className="gap-2">
                      {isCameraActive ? <><Square className="h-4 w-4" />Stop</> : <><Play className="h-4 w-4" />Start</>}
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                  {isCameraActive && isConnected ? (
                    <>
                      <img src={`${BACKEND_URL}/video_feed`} alt="Pose detection feed" className="w-full h-full object-cover" />
                      {selectedPose !== "any" && (
                        <div className="absolute top-4 right-4 bg-background/90 px-3 py-1 rounded-full">
                          <span className="text-sm font-medium">Target: {getPoseDisplayName(selectedPose)}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <div className="text-center">
                        {!isCameraActive ? (
                          <><Square className="h-12 w-12 mx-auto mb-4 opacity-50" /><p className="text-lg font-medium">Camera Stopped</p><p className="text-sm mt-2">Click "Start" to begin</p></>
                        ) : (
                          <><div className="animate-pulse"><div className="h-12 w-12 mx-auto mb-4 rounded-full bg-muted-foreground/20" /></div><p className="text-lg font-medium">Waiting for Python backend...</p><p className="text-sm mt-2">Start the Flask server to connect</p></>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="shadow-card">
              <CardHeader><CardTitle className="text-lg">Detection Confidence</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className={`text-5xl font-bold ${getConfidenceColor(poseData.confidence)}`}>{poseData.confidence.toFixed(1)}%</div>
                  <div className="w-full h-3 bg-muted-foreground/20 rounded-full overflow-hidden mt-3">
                    <div className={`h-full rounded-full transition-all duration-300 ${getProgressColor(poseData.confidence)}`} style={{ width: `${poseData.confidence}%` }} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader><CardTitle className="text-lg">Current Status</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center p-3 bg-muted rounded-lg">
                  <div className="text-sm text-muted-foreground">Hold Time</div>
                  <div className="text-2xl font-bold">{poseData.hold_time.toFixed(1)}s</div>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <div className="text-sm text-muted-foreground">Best Time (Saved)</div>
                  <div className="text-2xl font-bold text-primary">{poseData.best_time.toFixed(1)}s</div>
                </div>

                <div className={`flex items-center justify-center gap-2 p-4 rounded-lg ${poseData.correct ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                  {poseData.correct ? <><CheckCircle2 className="h-5 w-5" /><span className="font-semibold">Well Done! 🎉</span></> : <><XCircle className="h-5 w-5" /><span className="font-semibold">Adjust Your Pose</span></>}
                </div>

                <Button variant="outline" className="w-full" onClick={handleReset}>
                  <RotateCcw className="mr-2 h-4 w-4" />Reset Session
                </Button>
              </CardContent>
            </Card>

            <div className="text-xs text-muted-foreground text-center p-4 bg-muted rounded-lg">
              <p className="font-medium mb-2">💡 Tips for best results:</p>
              <ul className="space-y-1 text-left">
                <li>• Stand back so your full body is visible</li>
                <li>• Ensure good lighting</li>
                <li>• Select a specific pose from the dropdown</li>
                <li>• Hold the pose steady for accurate detection</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PoseDetection;