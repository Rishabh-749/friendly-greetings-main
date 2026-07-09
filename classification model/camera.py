import cv2
import numpy as np
import time
from movenet import Movenet
from inference import classify_pose

# =========================
# INIT
# =========================
movenet = Movenet("movenet_thunder.tflite")
cap = cv2.VideoCapture(0)

# =========================
# SHARED STATE (Flask uses this)
# =========================
current_pose = "unknown"
current_confidence = 0.0
target_pose = "any"

hold_time = 0.0
best_time = 0.0
correct = False
_last_correct_time = None

# =========================
# MoveNet skeleton edges
# =========================
EDGES = [
    (5, 7), (7, 9),
    (6, 8), (8, 10),
    (5, 6),
    (5, 11), (6, 12),
    (11, 12),
    (11, 13), (13, 15),
    (12, 14), (14, 16)
]

# =========================
# ANGLE CALCULATION
# =========================
def calculate_angle(a, b, c):
    """
    Calculate angle ABC where B is the vertex
    Points are [x, y] coordinates
    Returns angle in degrees
    """
    a = np.array(a)
    b = np.array(b)
    c = np.array(c)
    
    ba = a - b
    bc = c - b
    
    dot_product = np.dot(ba, bc)
    magnitude_ba = np.linalg.norm(ba)
    magnitude_bc = np.linalg.norm(bc)
    
    if magnitude_ba == 0 or magnitude_bc == 0:
        return 0
    
    cosine = dot_product / (magnitude_ba * magnitude_bc)
    cosine = np.clip(cosine, -1.0, 1.0)
    angle = np.degrees(np.arccos(cosine))
    
    return angle


def get_keypoint_coords(person, idx):
    """Get [x, y] coordinates for a keypoint"""
    kp = person.keypoints[idx]
    return [kp.coordinate.x, kp.coordinate.y]


def get_keypoint_score(person, idx):
    """Get confidence score for a keypoint"""
    return person.keypoints[idx].score


def check_visibility(person, indices, min_score=0.3):
    """Check if all keypoints in indices are visible"""
    for idx in indices:
        if get_keypoint_score(person, idx) < min_score:
            return False
    return True


# =========================
# POSE-SPECIFIC VALIDATION
# =========================

def validate_cobra_pose(person):
    """
    Cobra pose validation:
    - Arms should be somewhat extended (elbows bent ~90-150 degrees)
    - Upper body lifted (shoulders above hips)
    - Legs should be flat/extended
    """
    required = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
    if not check_visibility(person, required, 0.25):
        return False, 0.0
    
    left_shoulder = get_keypoint_coords(person, 5)
    right_shoulder = get_keypoint_coords(person, 6)
    left_elbow = get_keypoint_coords(person, 7)
    right_elbow = get_keypoint_coords(person, 8)
    left_wrist = get_keypoint_coords(person, 9)
    right_wrist = get_keypoint_coords(person, 10)
    left_hip = get_keypoint_coords(person, 11)
    right_hip = get_keypoint_coords(person, 12)
    left_knee = get_keypoint_coords(person, 13)
    right_knee = get_keypoint_coords(person, 14)
    
    # Calculate arm angles
    left_arm_angle = calculate_angle(left_shoulder, left_elbow, left_wrist)
    right_arm_angle = calculate_angle(right_shoulder, right_elbow, right_wrist)
    
    # Calculate torso angle (shoulder-hip-knee)
    left_torso_angle = calculate_angle(left_shoulder, left_hip, left_knee)
    right_torso_angle = calculate_angle(right_shoulder, right_hip, right_knee)
    
    avg_arm_angle = (left_arm_angle + right_arm_angle) / 2
    avg_torso_angle = (left_torso_angle + right_torso_angle) / 2
    
    # Shoulders should be above or at same level as hips (in screen coords, lower Y = higher)
    shoulder_y = (left_shoulder[1] + right_shoulder[1]) / 2
    hip_y = (left_hip[1] + right_hip[1]) / 2
    
    is_lifted = shoulder_y < hip_y + 50
    arms_valid = 80 <= avg_arm_angle <= 180
    torso_valid = avg_torso_angle > 130
    
    is_valid = is_lifted and arms_valid and torso_valid
    
    if is_valid:
        lift_score = min(1.0, max(0, (hip_y - shoulder_y)) / 100) * 0.4
        arm_score = (min(avg_arm_angle, 180) / 180) * 0.3
        torso_score = (min(avg_torso_angle, 180) / 180) * 0.3
        accuracy = lift_score + arm_score + torso_score
        return True, max(0.5, accuracy)
    
    return False, 0.2


def validate_tree_pose(person):
    """
    Tree pose validation:
    - One leg straight (standing leg)
    - Other leg bent with foot on inner thigh/calf
    """
    required = [11, 12, 13, 14, 15, 16]
    if not check_visibility(person, required, 0.25):
        return False, 0.0
    
    left_hip = get_keypoint_coords(person, 11)
    right_hip = get_keypoint_coords(person, 12)
    left_knee = get_keypoint_coords(person, 13)
    right_knee = get_keypoint_coords(person, 14)
    left_ankle = get_keypoint_coords(person, 15)
    right_ankle = get_keypoint_coords(person, 16)
    
    left_leg_angle = calculate_angle(left_hip, left_knee, left_ankle)
    right_leg_angle = calculate_angle(right_hip, right_knee, right_ankle)
    
    # One leg should be straight (>155), other bent (<145)
    left_straight = left_leg_angle > 155
    right_straight = right_leg_angle > 155
    left_bent = left_leg_angle < 145
    right_bent = right_leg_angle < 145
    
    is_valid = (left_straight and right_bent) or (right_straight and left_bent)
    
    if is_valid:
        bent_angle = min(left_leg_angle, right_leg_angle)
        straight_angle = max(left_leg_angle, right_leg_angle)
        bent_score = (145 - bent_angle) / 100 * 0.5
        straight_score = (straight_angle - 150) / 30 * 0.5
        accuracy = max(0.5, min(1.0, bent_score + straight_score))
        return True, accuracy
    
    return False, 0.2


def validate_warrior_pose(person):
    """
    Warrior II pose validation:
    - Front leg bent at ~90 degrees
    - Back leg straight
    - Arms extended horizontally
    """
    required = [5, 6, 7, 8, 11, 12, 13, 14, 15, 16]
    if not check_visibility(person, required, 0.2):
        return False, 0.0
    
    left_hip = get_keypoint_coords(person, 11)
    right_hip = get_keypoint_coords(person, 12)
    left_knee = get_keypoint_coords(person, 13)
    right_knee = get_keypoint_coords(person, 14)
    left_ankle = get_keypoint_coords(person, 15)
    right_ankle = get_keypoint_coords(person, 16)
    left_shoulder = get_keypoint_coords(person, 5)
    right_shoulder = get_keypoint_coords(person, 6)
    
    left_leg_angle = calculate_angle(left_hip, left_knee, left_ankle)
    right_leg_angle = calculate_angle(right_hip, right_knee, right_ankle)
    
    # One leg bent (70-130), one straight (>145)
    left_bent = 70 <= left_leg_angle <= 135
    right_bent = 70 <= right_leg_angle <= 135
    left_straight = left_leg_angle > 145
    right_straight = right_leg_angle > 145
    
    legs_valid = (left_bent and right_straight) or (right_bent and left_straight)
    
    # Check arm spread
    shoulder_width = abs(left_shoulder[0] - right_shoulder[0])
    hip_width = abs(left_hip[0] - right_hip[0])
    arms_spread = shoulder_width > hip_width * 0.7
    
    is_valid = legs_valid and arms_spread
    
    if is_valid:
        bent_angle = min(left_leg_angle, right_leg_angle)
        bent_accuracy = 1.0 - abs(90 - bent_angle) / 90
        accuracy = max(0.5, bent_accuracy)
        return True, accuracy
    
    return False, 0.2


def validate_dog_pose(person):
    """
    Downward Dog validation:
    - Body forms inverted V shape
    - Arms and legs relatively straight
    - Hips elevated above shoulders and ankles
    """
    required = [5, 6, 9, 10, 11, 12, 13, 14, 15, 16]
    if not check_visibility(person, required, 0.2):
        return False, 0.0
    
    left_shoulder = get_keypoint_coords(person, 5)
    right_shoulder = get_keypoint_coords(person, 6)
    left_hip = get_keypoint_coords(person, 11)
    right_hip = get_keypoint_coords(person, 12)
    left_knee = get_keypoint_coords(person, 13)
    right_knee = get_keypoint_coords(person, 14)
    left_ankle = get_keypoint_coords(person, 15)
    right_ankle = get_keypoint_coords(person, 16)
    
    hip_y = (left_hip[1] + right_hip[1]) / 2
    shoulder_y = (left_shoulder[1] + right_shoulder[1]) / 2
    ankle_y = (left_ankle[1] + right_ankle[1]) / 2
    
    # Hips should be highest point (lowest Y value in screen coords)
    hips_elevated = hip_y < shoulder_y and hip_y < ankle_y
    
    # Legs should be relatively straight
    left_leg_angle = calculate_angle(left_hip, left_knee, left_ankle)
    right_leg_angle = calculate_angle(right_hip, right_knee, right_ankle)
    legs_straight = left_leg_angle > 140 and right_leg_angle > 140
    
    is_valid = hips_elevated and legs_straight
    
    if is_valid:
        elevation_score = min(1.0, (shoulder_y - hip_y) / 100) * 0.5
        leg_score = ((left_leg_angle + right_leg_angle) / 2 - 140) / 40 * 0.5
        accuracy = max(0.5, min(1.0, elevation_score + leg_score))
        return True, accuracy
    
    return False, 0.2


def validate_chair_pose(person):
    """
    Chair pose validation:
    - Knees bent like sitting in a chair
    - Arms raised overhead or in front
    """
    required = [5, 6, 11, 12, 13, 14, 15, 16]
    if not check_visibility(person, required, 0.25):
        return False, 0.0
    
    left_hip = get_keypoint_coords(person, 11)
    right_hip = get_keypoint_coords(person, 12)
    left_knee = get_keypoint_coords(person, 13)
    right_knee = get_keypoint_coords(person, 14)
    left_ankle = get_keypoint_coords(person, 15)
    right_ankle = get_keypoint_coords(person, 16)
    left_shoulder = get_keypoint_coords(person, 5)
    right_shoulder = get_keypoint_coords(person, 6)
    
    left_leg_angle = calculate_angle(left_hip, left_knee, left_ankle)
    right_leg_angle = calculate_angle(right_hip, right_knee, right_ankle)
    
    # Knees should be bent (85-155 degrees)
    legs_bent = 80 <= left_leg_angle <= 160 and 80 <= right_leg_angle <= 160
    
    # Hips should be lower than shoulders (sitting position)
    hip_y = (left_hip[1] + right_hip[1]) / 2
    shoulder_y = (left_shoulder[1] + right_shoulder[1]) / 2
    sitting_position = hip_y > shoulder_y - 30
    
    is_valid = legs_bent and sitting_position
    
    if is_valid:
        avg_leg_angle = (left_leg_angle + right_leg_angle) / 2
        if 90 <= avg_leg_angle <= 130:
            accuracy = 0.85
        else:
            accuracy = 0.6
        return True, accuracy
    
    return False, 0.2


def validate_triangle_pose(person):
    """
    Triangle pose validation:
    - Legs spread wide
    - Torso bent sideways
    - One arm reaching down, other up
    """
    required = [5, 6, 9, 10, 11, 12, 15, 16]
    if not check_visibility(person, required, 0.2):
        return False, 0.0
    
    left_wrist = get_keypoint_coords(person, 9)
    right_wrist = get_keypoint_coords(person, 10)
    left_hip = get_keypoint_coords(person, 11)
    right_hip = get_keypoint_coords(person, 12)
    left_ankle = get_keypoint_coords(person, 15)
    right_ankle = get_keypoint_coords(person, 16)
    
    # Legs should be spread wide
    ankle_spread = abs(left_ankle[0] - right_ankle[0])
    hip_spread = abs(left_hip[0] - right_hip[0])
    legs_spread = ankle_spread > hip_spread * 1.3
    
    # One arm should be much lower than the other
    wrist_height_diff = abs(left_wrist[1] - right_wrist[1])
    arms_asymmetric = wrist_height_diff > 80
    
    is_valid = legs_spread and arms_asymmetric
    
    if is_valid:
        spread_score = min(1.0, ankle_spread / 300) * 0.5
        arm_score = min(1.0, wrist_height_diff / 200) * 0.5
        accuracy = max(0.5, spread_score + arm_score)
        return True, accuracy
    
    return False, 0.2


def validate_shoulder_stand(person):
    """
    Shoulder stand validation:
    - Body inverted
    - Legs pointing upward
    """
    required = [5, 6, 11, 12, 15, 16]
    if not check_visibility(person, required, 0.2):
        return False, 0.0
    
    left_shoulder = get_keypoint_coords(person, 5)
    right_shoulder = get_keypoint_coords(person, 6)
    left_hip = get_keypoint_coords(person, 11)
    right_hip = get_keypoint_coords(person, 12)
    left_ankle = get_keypoint_coords(person, 15)
    right_ankle = get_keypoint_coords(person, 16)
    
    # In shoulder stand, ankles should be highest (lowest Y), shoulders lowest
    ankle_y = (left_ankle[1] + right_ankle[1]) / 2
    hip_y = (left_hip[1] + right_hip[1]) / 2
    shoulder_y = (left_shoulder[1] + right_shoulder[1]) / 2
    
    inverted = ankle_y < hip_y < shoulder_y
    
    if inverted:
        ankle_x = (left_ankle[0] + right_ankle[0]) / 2
        shoulder_x = (left_shoulder[0] + right_shoulder[0]) / 2
        verticality = 1.0 - min(1.0, abs(ankle_x - shoulder_x) / 100)
        accuracy = max(0.5, verticality)
        return True, accuracy
    
    return False, 0.2


# Pose validator mapping
POSE_VALIDATORS = {
    "cobra": validate_cobra_pose,
    "tree": validate_tree_pose,
    "warrior": validate_warrior_pose,
    "dog": validate_dog_pose,
    "chair": validate_chair_pose,
    "triangle": validate_triangle_pose,
    "shoulder_stand": validate_shoulder_stand,
}


# =========================
# VIDEO STREAM
# =========================
def gen_frames():
    global current_pose, current_confidence
    global hold_time, best_time, correct, _last_correct_time, target_pose

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        person = movenet.detect(rgb)

        keypoints = []

        # Draw keypoints
        for kp in person.keypoints:
            keypoints.extend([kp.coordinate.x, kp.coordinate.y])
            if kp.score > 0.3:
                cv2.circle(
                    frame,
                    (int(kp.coordinate.x), int(kp.coordinate.y)),
                    4,
                    (0, 255, 0),
                    -1
                )

        # Draw skeleton
        for a, b in EDGES:
            pa, pb = person.keypoints[a], person.keypoints[b]
            if pa.score > 0.3 and pb.score > 0.3:
                cv2.line(
                    frame,
                    (int(pa.coordinate.x), int(pa.coordinate.y)),
                    (int(pb.coordinate.x), int(pb.coordinate.y)),
                    (0, 255, 0),
                    2
                )

        # =========================
        # CLASSIFICATION + VALIDATION
        # =========================
        if len(keypoints) == 34:
            kp_np = np.array(keypoints).reshape(1, -1)
            
            # Get model prediction
            predicted_pose, model_conf = classify_pose(kp_np)
            current_pose = predicted_pose
            
            # Validate the pose using geometric rules
            is_correct_pose = False
            
            if target_pose == "any":
                # Any pose mode - validate whatever pose is detected
                if predicted_pose in POSE_VALIDATORS and predicted_pose != "no_pose":
                    is_valid, accuracy = POSE_VALIDATORS[predicted_pose](person)
                    if is_valid and model_conf > 0.5:
                        current_confidence = round(model_conf * accuracy * 100, 1)
                        is_correct_pose = True
                    else:
                        current_confidence = round(model_conf * 30, 1)
                else:
                    current_confidence = round(model_conf * 20, 1)
            else:
                # Specific target pose mode
                if predicted_pose == target_pose:
                    # Detected pose matches target - validate it
                    if target_pose in POSE_VALIDATORS:
                        is_valid, accuracy = POSE_VALIDATORS[target_pose](person)
                        if is_valid:
                            current_confidence = round(model_conf * accuracy * 100, 1)
                            is_correct_pose = True
                        else:
                            # Detected but form is wrong
                            current_confidence = round(model_conf * 40, 1)
                    else:
                        current_confidence = round(model_conf * 60, 1)
                        is_correct_pose = model_conf > 0.6
                else:
                    # Wrong pose detected - low confidence
                    current_confidence = round(model_conf * 25, 1)

            correct = is_correct_pose
            now = time.time()

            if is_correct_pose:
                if _last_correct_time is None:
                    _last_correct_time = now
                hold_time = round(now - _last_correct_time, 1)
                best_time = max(best_time, hold_time)
            else:
                _last_correct_time = None
                hold_time = 0.0

            # Draw text on frame
            color = (0, 255, 0) if correct else (0, 0, 255)
            status_text = "CORRECT!" if correct else "Adjust pose"
            
            cv2.putText(
                frame,
                f"{predicted_pose}: {current_confidence:.0f}%",
                (20, 40),
                cv2.FONT_HERSHEY_SIMPLEX,
                1,
                color,
                2
            )
            
            cv2.putText(
                frame,
                status_text,
                (20, 80),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                color,
                2
            )
            
            if target_pose != "any":
                cv2.putText(
                    frame,
                    f"Target: {target_pose}",
                    (20, 120),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (255, 255, 0),
                    2
                )

        _, buffer = cv2.imencode(".jpg", frame)
        yield (
            b"--frame\r\n"
            b"Content-Type: image/jpeg\r\n\r\n"
            + buffer.tobytes()
            + b"\r\n"
        )
