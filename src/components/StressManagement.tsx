import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Heart,
  Brain,
  Wind,
  Timer,
  Target,
  TrendingUp,
  Volume2,
  VolumeX,
  CheckCircle
} from "lucide-react";
import { Link } from "react-router-dom";
import { saveUserData, getUserData } from "@/lib/userDataStorage";

import boxBreathingImg from "@/assets/stress-box-breathing.jpg";
import bodyScanImg from "@/assets/stress-body-scan.jpg";
import mindfulImg from "@/assets/stress-mindful-moment.jpg";
import visualizationImg from "@/assets/stress-visualization.jpg";

interface StepDetail {
  instruction: string;
  duration: number; // seconds per step
  guidance: string; // voice guidance text
}

interface MeditationSession {
  id: string;
  name: string;
  type: "breathing" | "mindfulness" | "body-scan" | "visualization";
  description: string;
  image: string;
  steps: StepDetail[];
}

interface StressData {
  dailyStress: number;
  completedSessions: number;
  totalMinutes: number;
  streak: number;
  lastSessionDate: string;
}

const meditationSessions: MeditationSession[] = [
  {
    id: "box-breathing",
    name: "Box Breathing",
    type: "breathing",
    description: "Simple 4-4-4-4 breathing pattern to calm your nervous system",
    image: boxBreathingImg,
    steps: [
      { instruction: "Sit comfortably with your back straight", duration: 15, guidance: "Sit comfortably. Keep your back straight and relax your shoulders." },
      { instruction: "Inhale slowly for 4 counts", duration: 20, guidance: "Now breathe in slowly. 1, 2, 3, 4." },
      { instruction: "Hold your breath for 4 counts", duration: 20, guidance: "Hold your breath. 1, 2, 3, 4." },
      { instruction: "Exhale slowly for 4 counts", duration: 20, guidance: "Exhale slowly. 1, 2, 3, 4." },
      { instruction: "Hold empty for 4 counts", duration: 20, guidance: "Hold empty. 1, 2, 3, 4." },
      { instruction: "Repeat the cycle — Inhale again", duration: 20, guidance: "Great! Let's repeat. Breathe in. 1, 2, 3, 4." },
      { instruction: "Hold your breath again", duration: 20, guidance: "Hold. 1, 2, 3, 4." },
      { instruction: "Exhale slowly once more", duration: 20, guidance: "Exhale. 1, 2, 3, 4." },
      { instruction: "Final hold — you're doing great!", duration: 20, guidance: "Final hold. 1, 2, 3, 4. Well done!" },
    ]
  },
  {
    id: "body-scan",
    name: "Body Scan Meditation",
    type: "body-scan",
    description: "Release tension by systematically relaxing each part of your body",
    image: bodyScanImg,
    steps: [
      { instruction: "Lie down or sit comfortably", duration: 20, guidance: "Find a comfortable position. Lie down or sit with support." },
      { instruction: "Close your eyes and breathe naturally", duration: 25, guidance: "Close your eyes gently. Breathe naturally and let go of tension." },
      { instruction: "Focus on the top of your head", duration: 30, guidance: "Bring your attention to the top of your head. Feel any sensations there." },
      { instruction: "Relax your face, jaw, and neck", duration: 30, guidance: "Now relax your face. Unclench your jaw. Let your neck soften." },
      { instruction: "Release tension in shoulders and arms", duration: 30, guidance: "Drop your shoulders down. Feel heaviness in your arms. Let them relax completely." },
      { instruction: "Soften your chest and abdomen", duration: 30, guidance: "Feel your chest rise and fall. Let your belly be soft and relaxed." },
      { instruction: "Relax your hips, legs, and feet", duration: 30, guidance: "Release tension from your hips down to your toes. Feel grounded and peaceful." },
      { instruction: "Feel your whole body at peace", duration: 25, guidance: "Your whole body is now relaxed. Feel the peace flowing through you. Well done." },
    ]
  },
  {
    id: "mindful-moment",
    name: "Mindful Moment",
    type: "mindfulness",
    description: "Quick mindfulness practice for busy moments",
    image: mindfulImg,
    steps: [
      { instruction: "Pause whatever you're doing", duration: 10, guidance: "Stop everything. Just be here right now." },
      { instruction: "Take three deep breaths", duration: 20, guidance: "Take a deep breath in. And out. Again. In. Out. One more. In. And out." },
      { instruction: "Notice 5 things you can see", duration: 25, guidance: "Look around. Name five things you can see. Take your time." },
      { instruction: "Notice 4 things you can hear", duration: 20, guidance: "Now listen carefully. What four sounds can you hear?" },
      { instruction: "Notice 3 things you can feel", duration: 20, guidance: "Feel three sensations. The ground beneath you. Air on your skin. Your heartbeat." },
      { instruction: "Return to the present moment", duration: 15, guidance: "You are fully present now. Carry this awareness with you. Great job." },
    ]
  },
  {
    id: "stress-relief",
    name: "Stress Relief Visualization",
    type: "visualization",
    description: "Guided imagery to release stress and find inner peace",
    image: visualizationImg,
    steps: [
      { instruction: "Find a quiet, comfortable space", duration: 20, guidance: "Find your quiet space. Make yourself comfortable." },
      { instruction: "Close your eyes and breathe deeply", duration: 25, guidance: "Close your eyes. Take slow, deep breaths. In through your nose. Out through your mouth." },
      { instruction: "Imagine a peaceful, safe place", duration: 40, guidance: "Picture a place where you feel completely safe and at peace. A beach. A forest. A mountain top." },
      { instruction: "Engage all your senses in this place", duration: 40, guidance: "What do you see? Hear? Smell? Feel the warmth. Hear the sounds. Be there fully." },
      { instruction: "Feel stress melting away like snow in sunshine", duration: 40, guidance: "With every breath, stress melts away. Feel lightness spreading through your body." },
      { instruction: "Slowly return, carrying the peace with you", duration: 25, guidance: "Gently bring your awareness back. Wiggle your fingers and toes. Open your eyes. You carry this peace with you. Beautiful work." },
    ]
  }
];

const StressManagement = () => {
  const [selectedSession, setSelectedSession] = useState<MeditationSession | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [stepTimeRemaining, setStepTimeRemaining] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [stressData, setStressData] = useState<StressData>({
    dailyStress: 5,
    completedSessions: 0,
    totalMinutes: 0,
    streak: 0,
    lastSessionDate: ""
  });

  const spokenStepRef = useRef(-1);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load stored data
  useEffect(() => {
    const stored = getUserData('stress', {
      dailyStress: 5,
      completedSessions: 0,
      totalMinutes: 0,
      streak: 0,
      lastSessionDate: ""
    });
    // Check streak continuity
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (stored.lastSessionDate !== today && stored.lastSessionDate !== yesterday) {
      stored.streak = 0;
    }
    setStressData(stored);
  }, []);

  // Persist data
  useEffect(() => {
    if (stressData.lastSessionDate) {
      saveUserData('stress', stressData);
    }
  }, [stressData]);

  const speak = useCallback((text: string) => {
    if (!voiceEnabled || typeof window === 'undefined') return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.85;
    utterance.pitch = 1;
    utterance.volume = 0.9;
    window.speechSynthesis.speak(utterance);
  }, [voiceEnabled]);

  // Step timer
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (isActive && selectedSession && !sessionComplete) {
      const step = selectedSession.steps[currentStep];
      if (!step) return;

      // Speak guidance for new step
      if (spokenStepRef.current !== currentStep) {
        spokenStepRef.current = currentStep;
        speak(step.guidance);
      }

      intervalRef.current = setInterval(() => {
        setStepTimeRemaining(prev => {
          if (prev <= 1) {
            // Auto advance
            if (currentStep < selectedSession.steps.length - 1) {
              setCurrentStep(c => c + 1);
              return selectedSession.steps[currentStep + 1]?.duration || 0;
            } else {
              // Session done
              completeSession();
              return 0;
            }
          }
          // Voice countdown at 3 seconds
          if (prev === 4) {
            speak("3, 2, 1");
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive, currentStep, selectedSession, sessionComplete, speak]);

  const getTotalDuration = (session: MeditationSession) => {
    return session.steps.reduce((sum, s) => sum + s.duration, 0);
  };

  const getElapsedTime = () => {
    if (!selectedSession) return 0;
    let elapsed = 0;
    for (let i = 0; i < currentStep; i++) {
      elapsed += selectedSession.steps[i].duration;
    }
    elapsed += (selectedSession.steps[currentStep]?.duration || 0) - stepTimeRemaining;
    return elapsed;
  };

  const startMeditation = (session: MeditationSession) => {
    setSelectedSession(session);
    setCurrentStep(0);
    setStepTimeRemaining(session.steps[0].duration);
    setSessionComplete(false);
    spokenStepRef.current = -1;
    setIsActive(true);
    speak(`Starting ${session.name}. Let's begin.`);
  };

  const toggleMeditation = () => {
    if (!isActive) {
      // Resuming
      speak("Resuming session.");
    } else {
      speak("Paused.");
      window.speechSynthesis.cancel();
    }
    setIsActive(!isActive);
  };

  const resetMeditation = () => {
    if (selectedSession) {
      setCurrentStep(0);
      setStepTimeRemaining(selectedSession.steps[0].duration);
      setIsActive(false);
      setSessionComplete(false);
      spokenStepRef.current = -1;
      window.speechSynthesis.cancel();
    }
  };

  const completeSession = () => {
    if (!selectedSession) return;
    setIsActive(false);
    setSessionComplete(true);
    const totalMins = Math.round(getTotalDuration(selectedSession) / 60);
    const today = new Date().toDateString();

    setStressData(prev => {
      const isNewDay = prev.lastSessionDate !== today;
      return {
        ...prev,
        completedSessions: prev.completedSessions + 1,
        totalMinutes: prev.totalMinutes + totalMins,
        streak: isNewDay ? prev.streak + 1 : prev.streak,
        lastSessionDate: today
      };
    });
    speak("Session complete. Great job! You did amazing.");
  };

  const exitSession = () => {
    setSelectedSession(null);
    setIsActive(false);
    setSessionComplete(false);
    setCurrentStep(0);
    spokenStepRef.current = -1;
    window.speechSynthesis.cancel();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      breathing: "bg-blue-100 text-blue-800",
      mindfulness: "bg-green-100 text-green-800",
      "body-scan": "bg-purple-100 text-purple-800",
      visualization: "bg-amber-100 text-amber-800"
    };
    return colors[type] || "bg-muted text-muted-foreground";
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, React.ReactNode> = {
      breathing: <Wind className="h-4 w-4" />,
      mindfulness: <Brain className="h-4 w-4" />,
      "body-scan": <Heart className="h-4 w-4" />,
      visualization: <Target className="h-4 w-4" />
    };
    return icons[type] || <Heart className="h-4 w-4" />;
  };

  const updateStressLevel = (level: number) => {
    setStressData(prev => ({ ...prev, dailyStress: level }));
  };

  // ====== ACTIVE SESSION VIEW ======
  if (selectedSession) {
    const totalDuration = getTotalDuration(selectedSession);
    const elapsed = getElapsedTime();
    const progressPercent = (elapsed / totalDuration) * 100;
    const currentStepData = selectedSession.steps[currentStep];

    return (
      <div className="min-h-screen bg-gradient-wellness">
        <div className="container mx-auto px-4 py-6">
          <div className="max-w-3xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <Button variant="ghost" onClick={exitSession}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setVoiceEnabled(!voiceEnabled)}
              >
                {voiceEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
              </Button>
            </div>

            {sessionComplete ? (
              <Card className="bg-gradient-card shadow-gentle border-border/50 text-center">
                <CardContent className="py-12 space-y-6">
                  <CheckCircle className="h-16 w-16 text-primary mx-auto" />
                  <h2 className="text-2xl font-bold">Session Complete!</h2>
                  <p className="text-muted-foreground">
                    You completed {selectedSession.name}. Keep up the great work!
                  </p>
                  <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{stressData.streak}</div>
                      <div className="text-xs text-muted-foreground">Day Streak</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{stressData.completedSessions}</div>
                      <div className="text-xs text-muted-foreground">Sessions</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{stressData.totalMinutes}</div>
                      <div className="text-xs text-muted-foreground">Minutes</div>
                    </div>
                  </div>
                  <Button variant="hero" onClick={exitSession}>Back to Sessions</Button>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-gradient-card shadow-gentle border-border/50 overflow-hidden">
                {/* Session image */}
                <div className="relative h-48 md:h-56">
                  <img
                    src={selectedSession.image}
                    alt={selectedSession.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <h2 className="text-xl font-bold">{selectedSession.name}</h2>
                    <Badge className={getTypeColor(selectedSession.type)}>
                      {getTypeIcon(selectedSession.type)}
                      <span className="ml-1">{selectedSession.type}</span>
                    </Badge>
                  </div>
                </div>

                <CardContent className="p-6 space-y-6">
                  {/* Overall progress */}
                  <div>
                    <div className="flex justify-between text-sm text-muted-foreground mb-1">
                      <span>Overall Progress</span>
                      <span>{formatTime(elapsed)} / {formatTime(totalDuration)}</span>
                    </div>
                    <Progress value={progressPercent} className="h-2" />
                  </div>

                  {/* Step indicator */}
                  <div className="flex gap-1">
                    {selectedSession.steps.map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          i < currentStep ? "bg-primary" : i === currentStep ? "bg-primary/60" : "bg-muted"
                        }`}
                      />
                    ))}
                  </div>

                  {/* Current step */}
                  <div className="bg-primary-soft/30 p-6 rounded-xl text-center space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Step {currentStep + 1} of {selectedSession.steps.length}
                    </p>
                    <p className="text-xl font-semibold">{currentStepData?.instruction}</p>
                    <div className="text-4xl font-bold text-primary">
                      {formatTime(stepTimeRemaining)}
                    </div>
                    <Progress 
                      value={currentStepData ? ((currentStepData.duration - stepTimeRemaining) / currentStepData.duration) * 100 : 0} 
                      className="h-1.5 max-w-xs mx-auto" 
                    />
                  </div>

                  {/* Controls */}
                  <div className="flex justify-center gap-4">
                    <Button
                      variant={isActive ? "secondary" : "hero"}
                      size="lg"
                      onClick={toggleMeditation}
                    >
                      {isActive ? <Pause className="mr-2 h-5 w-5" /> : <Play className="mr-2 h-5 w-5" />}
                      {isActive ? "Pause" : "Resume"}
                    </Button>
                    <Button variant="outline" size="lg" onClick={resetMeditation}>
                      <RotateCcw className="mr-2 h-5 w-5" />
                      Reset
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ====== SESSION LIST VIEW ======
  return (
    <div className="min-h-screen bg-gradient-wellness">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <Link to="/">
            <Button variant="ghost">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Stress & Wellness</h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Stress Check-in */}
            <Card className="bg-gradient-card shadow-gentle border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-primary" />
                  How are you feeling today?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">
                  Rate your stress level (1 = very calm, 10 = very stressed)
                </p>
                <div className="flex justify-center gap-2 mb-4 flex-wrap">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(level => (
                    <Button
                      key={level}
                      variant={stressData.dailyStress === level ? "soft" : "outline"}
                      size="sm"
                      onClick={() => updateStressLevel(level)}
                    >
                      {level}
                    </Button>
                  ))}
                </div>
                <div className="text-lg font-semibold text-center">
                  Current level: {stressData.dailyStress}/10
                </div>
                {stressData.dailyStress >= 7 && (
                  <div className="mt-3 bg-destructive/10 border border-destructive/20 p-3 rounded-lg text-sm text-destructive">
                    Your stress is high. Try a breathing or meditation session below.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sessions */}
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-primary" />
                  Guided Sessions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 gap-4">
                  {meditationSessions.map(session => {
                    const totalSecs = getTotalDuration(session);
                    const mins = Math.ceil(totalSecs / 60);
                    return (
                      <div key={session.id} className="border rounded-xl overflow-hidden hover:shadow-gentle transition-all group cursor-pointer" onClick={() => startMeditation(session)}>
                        <div className="relative h-32">
                          <img src={session.image} alt={session.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                          <div className="absolute bottom-2 left-2">
                            <Badge className={getTypeColor(session.type)}>
                              {getTypeIcon(session.type)}
                              <span className="ml-1">{mins} min</span>
                            </Badge>
                          </div>
                        </div>
                        <div className="p-3">
                          <h4 className="font-semibold mb-1">{session.name}</h4>
                          <p className="text-xs text-muted-foreground mb-2">{session.description}</p>
                          <p className="text-xs text-muted-foreground">{session.steps.length} guided steps</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Progress */}
          <div className="space-y-6">
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Your Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-4xl font-bold text-primary">{stressData.streak}</div>
                  <div className="text-sm text-muted-foreground">Day Streak 🔥</div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-primary-soft/20 rounded-lg">
                    <div className="text-2xl font-bold">{stressData.completedSessions}</div>
                    <div className="text-xs text-muted-foreground">Sessions</div>
                  </div>
                  <div className="text-center p-3 bg-primary-soft/20 rounded-lg">
                    <div className="text-2xl font-bold">{stressData.totalMinutes}</div>
                    <div className="text-xs text-muted-foreground">Minutes</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Timer className="h-5 w-5 text-primary" />
                  Quick Relief
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" size="sm" className="w-full" onClick={() => startMeditation(meditationSessions[2])}>
                  3-Min Mindful Moment
                </Button>
                <Button variant="outline" size="sm" className="w-full" onClick={() => startMeditation(meditationSessions[0])}>
                  5-Min Box Breathing
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StressManagement;
