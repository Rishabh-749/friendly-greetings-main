import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  Activity, 
  Calendar, 
  Trophy, 
  Clock,
  Target,
  Heart,
  Flame,
  Pencil,
  Droplets
} from "lucide-react";
import { getCurrentUser, clearCurrentUser } from "@/lib/userStorage";
import { getUserActivity, getAllPoseRecords, type PoseRecord } from "@/lib/userActivityStorage";
import { getUserData } from "@/lib/userDataStorage";
import AvatarSelector, { UserAvatar } from "@/components/AvatarSelector";

// Pose name mapping for display
const POSE_DISPLAY_NAMES: Record<string, string> = {
  tree: "Tree Pose",
  chair: "Chair Pose",
  cobra: "Cobra Pose",
  warrior: "Warrior Pose",
  dog: "Downward Dog",
  triangle: "Triangle Pose",
  shoulder_stand: "Shoulder Stand",
};

const CycleProfileCard = ({ cycleLength }: { cycleLength?: string }) => {
  const cycleData = getUserData('cycle', { lastPeriodStart: null, periodDates: [], cycleLength: parseInt(cycleLength || "28") || 28, periodLength: 5, symptoms: [] });
  
  const lastStart = cycleData.lastPeriodStart ? new Date(cycleData.lastPeriodStart) : null;
  const cLen = cycleData.cycleLength || 28;
  
  let nextPeriod: Date | null = null;
  let currentPhase = "Not tracked";
  let dayInCycle = 0;
  
  if (lastStart) {
    const today = new Date();
    const daysSince = Math.floor((today.getTime() - lastStart.getTime()) / (1000*60*60*24));
    dayInCycle = (daysSince % cLen) + 1;
    
    if (dayInCycle <= (cycleData.periodLength || 5)) currentPhase = "Menstrual";
    else if (dayInCycle <= cLen - 14 - 3) currentPhase = "Follicular";
    else if (dayInCycle <= cLen - 14 + 1) currentPhase = "Ovulation";
    else currentPhase = "Luteal";
    
    nextPeriod = new Date(lastStart);
    const cyclesAhead = Math.ceil(daysSince / cLen) || 1;
    nextPeriod.setDate(nextPeriod.getDate() + cyclesAhead * cLen);
  }

  return (
    <Card className="shadow-gentle">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          Cycle Tracking
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-4 gap-4 text-center">
          <div className="p-4 bg-primary/10 rounded-lg">
            <div className="text-2xl font-bold text-primary">{cLen}</div>
            <div className="text-sm text-muted-foreground">Cycle Length</div>
          </div>
          <div className="p-4 bg-primary/10 rounded-lg">
            <div className="text-2xl font-bold text-primary">{cycleData.periodLength || 5}</div>
            <div className="text-sm text-muted-foreground">Period Length</div>
          </div>
          <div className="p-4 bg-primary/10 rounded-lg">
            <div className="text-lg font-bold text-primary">{currentPhase}</div>
            <div className="text-sm text-muted-foreground">{dayInCycle > 0 ? `Day ${dayInCycle}` : "—"}</div>
          </div>
          <div className="p-4 bg-primary/10 rounded-lg">
            {nextPeriod ? (
              <>
                <div className="text-lg font-bold text-primary">{nextPeriod.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                <div className="text-sm text-muted-foreground">Next Period</div>
              </>
            ) : (
              <Link to="/cycle-tracker">
                <Button variant="soft" size="sm" className="w-full">
                  <Droplets className="h-4 w-4 mr-1" />
                  Start Tracking
                </Button>
              </Link>
            )}
          </div>
        </div>
        {lastStart && (
          <div className="mt-4 text-center">
            <Link to="/cycle-tracker">
              <Button variant="soft" size="sm">View Full Tracker</Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<ReturnType<typeof getCurrentUser>>(null);
  const [poseRecords, setPoseRecords] = useState<PoseRecord[]>([]);
  const [editingAvatar, setEditingAvatar] = useState(false);
  const [activitySummary, setActivitySummary] = useState({
    totalSessions: 0,
    totalPoses: 0,
    bestOverallTime: 0,
    recentActivity: "",
  });

  useEffect(() => {
    const currentUser = getCurrentUser();
    if (!currentUser) {
      navigate("/");
      return;
    }
    setUser(currentUser);

    // Load pose records
    const records = getAllPoseRecords();
    setPoseRecords(records);

    // Calculate summary
    const activity = getUserActivity();
    const totalSessions = records.reduce((sum, r) => sum + r.totalSessions, 0);
    const bestTime = records.reduce((max, r) => Math.max(max, r.bestTime), 0);
    
    setActivitySummary({
      totalSessions,
      totalPoses: records.length,
      bestOverallTime: bestTime,
      recentActivity: activity.lastUpdated,
    });
  }, [navigate]);

  const handleLogout = () => {
    clearCurrentUser();
    navigate("/");
    window.location.reload();
  };

  if (!user) return null;

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "N/A";
    }
  };

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs.toFixed(0)}s`;
  };

  return (
    <div className="min-h-screen bg-gradient-wellness">
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Link to="/">
            <Button variant="ghost" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          </Link>
          <Button variant="destructive" onClick={handleLogout}>
            Logout
          </Button>
        </div>

        {/* Profile Header Card */}
        <Card className="mb-6 shadow-gentle">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative">
                <UserAvatar size="xl" />
                <button
                  onClick={() => setEditingAvatar(!editingAvatar)}
                  className="absolute -bottom-1 -right-1 w-8 h-8 bg-primary rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                >
                  <Pencil className="h-4 w-4 text-primary-foreground" />
                </button>
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h1 className="text-2xl font-bold">{user.name}</h1>
                <p className="text-muted-foreground">
                  Member since {formatDate(user.createdAt)}
                </p>
                <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
                  {user.healthGoals?.map((goal) => (
                    <Badge key={goal} variant="secondary" className="text-xs">
                      {goal}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Avatar Selection */}
            {editingAvatar && (
              <div className="mt-6 pt-6 border-t border-border">
                <h3 className="text-sm font-medium mb-4 text-center">Choose Your Avatar</h3>
                <AvatarSelector 
                  size="lg" 
                  onSelect={() => setEditingAvatar(false)} 
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="shadow-card">
            <CardContent className="pt-4 text-center">
              <Activity className="h-6 w-6 mx-auto text-primary mb-2" />
              <div className="text-2xl font-bold">{activitySummary.totalSessions}</div>
              <div className="text-xs text-muted-foreground">Total Sessions</div>
            </CardContent>
          </Card>
          
          <Card className="shadow-card">
            <CardContent className="pt-4 text-center">
              <Target className="h-6 w-6 mx-auto text-green-600 mb-2" />
              <div className="text-2xl font-bold">{activitySummary.totalPoses}</div>
              <div className="text-xs text-muted-foreground">Poses Practiced</div>
            </CardContent>
          </Card>
          
          <Card className="shadow-card">
            <CardContent className="pt-4 text-center">
              <Trophy className="h-6 w-6 mx-auto text-yellow-600 mb-2" />
              <div className="text-2xl font-bold">{formatTime(activitySummary.bestOverallTime)}</div>
              <div className="text-xs text-muted-foreground">Best Hold Time</div>
            </CardContent>
          </Card>
          
          <Card className="shadow-card">
            <CardContent className="pt-4 text-center">
              <Flame className="h-6 w-6 mx-auto text-orange-600 mb-2" />
              <div className="text-2xl font-bold">{user.lifestyle || "Active"}</div>
              <div className="text-xs text-muted-foreground">Lifestyle</div>
            </CardContent>
          </Card>
        </div>

        {/* Personal Info */}
        <Card className="mb-6 shadow-gentle">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-primary" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Age</span>
                  <span className="font-medium">{user.age || "Not set"} years</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Height</span>
                  <span className="font-medium">{(user as any).height || "Not set"} cm</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Weight</span>
                  <span className="font-medium">{user.weight || "Not set"} kg</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Cycle Length</span>
                  <span className="font-medium">{user.cycleLength || "28"} days</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Lifestyle</span>
                  <span className="font-medium">{user.lifestyle || "Not set"}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Yoga Progress */}
        <Card className="mb-6 shadow-gentle">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-600" />
              Yoga Practice History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {poseRecords.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No yoga sessions recorded yet.</p>
                <Link to="/yoga">
                  <Button variant="soft" className="mt-4">
                    Start Practicing
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {poseRecords
                  .sort((a, b) => b.bestTime - a.bestTime)
                  .map((record) => (
                    <div
                      key={record.poseName}
                      className="flex items-center justify-between p-4 bg-muted rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <Target className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium">
                            {POSE_DISPLAY_NAMES[record.poseName] || record.poseName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {record.totalSessions} sessions • Last: {formatDate(record.lastPracticed)}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-1 text-yellow-600">
                          <Clock className="h-4 w-4" />
                          <span className="font-bold">{formatTime(record.bestTime)}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">Best Time</div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cycle Tracking Summary */}
        <CycleProfileCard cycleLength={user.cycleLength} />
      </div>
    </div>
  );
};

export default Profile;
