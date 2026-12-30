# Chapter 2: Kinematics -- How Robots Move

> Kinematics is the study of motion without regard to the forces that cause it.
> For a robot manipulator, kinematics answers two fundamental questions: "Given
> the joint angles, where is the end-effector?" (forward kinematics) and "Given a
> desired end-effector pose, what joint angles achieve it?" (inverse kinematics).

---

## 1. Forward Kinematics (FK)

### 1.1 The Problem Statement

Given a vector of joint variables q = (q1, q2, ..., qn), compute the position
and orientation of the end-effector in the base frame:

```
T_0n = f(q1, q2, ..., qn)
```

where T_0n is the 4x4 homogeneous transformation from the end-effector frame
(frame n) to the base frame (frame 0).

### 1.2 A 2-DOF Planar Arm: The Simplest Example

```
                 (x, y)
                  *
                 /
           L2  /  q2
              /
    ---------*
        L1    \  q1
               \
    ============O======  base
```

Two revolute joints, two links of length L1 and L2.

Forward kinematics:

```
x = L1 * cos(q1) + L2 * cos(q1 + q2)
y = L1 * sin(q1) + L2 * sin(q1 + q2)
```

```python
import numpy as np

def fk_2dof(q1: float, q2: float, L1: float, L2: float) -> tuple[float, float]:
    """Forward kinematics of a 2-DOF planar arm."""
    x = L1 * np.cos(q1) + L2 * np.cos(q1 + q2)
    y = L1 * np.sin(q1) + L2 * np.sin(q1 + q2)
    return x, y

# Example: both joints at 45°, unit links
x, y = fk_2dof(np.radians(45), np.radians(45), 1.0, 1.0)
print(f"End-effector at ({x:.3f}, {y:.3f})")
```

---

## 2. Denavit-Hartenberg (DH) Parameters

### 2.1 Why a Systematic Convention?

For arms with many joints, deriving FK by hand is error-prone. The
**Denavit-Hartenberg convention** provides a systematic recipe: attach frames to
each link following specific rules, then describe each frame-to-frame transform
with exactly **four parameters**.

### 2.2 The Four DH Parameters

For each joint i:

| Parameter   | Symbol  | Meaning                                    |
| ----------- | ------- | ------------------------------------------ |
| Link length | a_i     | Distance along x*{i} from z*{i-1} to z_i   |
| Link twist  | alpha_i | Angle about x*{i} from z*{i-1} to z_i      |
| Link offset | d_i     | Distance along z*{i-1} from x*{i-1} to x_i |
| Joint angle | theta_i | Angle about z*{i-1} from x*{i-1} to x_i    |

For a **revolute** joint, theta_i is the variable. For a **prismatic** joint,
d_i is the variable. The other three parameters are fixed by the robot geometry.

### 2.3 The DH Transformation Matrix

Each joint contributes a transformation:

```
T_{i-1,i} = Rz(θi) * Tz(di) * Tx(ai) * Rx(αi)
```

In matrix form:

```
         [ cos(θ)  -sin(θ)cos(α)   sin(θ)sin(α)   a*cos(θ) ]
T(i-1,i)=[ sin(θ)   cos(θ)cos(α)  -cos(θ)sin(α)   a*sin(θ) ]
         [   0        sin(α)          cos(α)           d     ]
         [   0          0               0              1     ]
```

### 2.4 Building the Full FK

Chain all joint transforms:

```
T_0n = T_01 * T_12 * T_23 * ... * T_{n-1,n}
```

### 2.5 Python: DH-Based Forward Kinematics

```python
import numpy as np

def dh_transform(theta: float, d: float, a: float, alpha: float) -> np.ndarray:
    """Compute the 4x4 DH transformation matrix for one joint."""
    ct, st = np.cos(theta), np.sin(theta)
    ca, sa = np.cos(alpha), np.sin(alpha)
    return np.array([
        [ct, -st*ca,  st*sa, a*ct],
        [st,  ct*ca, -ct*sa, a*st],
        [ 0,    sa,     ca,    d ],
        [ 0,     0,      0,    1 ],
    ])

def forward_kinematics(dh_params: list[dict], joint_values: list[float]) -> np.ndarray:
    """
    Compute FK for an n-DOF serial manipulator.

    dh_params: list of dicts with keys 'a', 'alpha', 'd', 'theta', 'joint_type'
               joint_type is 'revolute' or 'prismatic'
    joint_values: list of joint variable values
    """
    T = np.eye(4)
    for i, (param, q) in enumerate(zip(dh_params, joint_values)):
        theta = q if param['joint_type'] == 'revolute' else param['theta']
        d = q if param['joint_type'] == 'prismatic' else param['d']
        T_i = dh_transform(theta, d, param['a'], param['alpha'])
        T = T @ T_i
    return T
```

### 2.6 Example: DH Table for a PUMA 560-Style 6R Arm

```
Joint | θ_i (var) | d_i   | a_i   | α_i
------+-----------+-------+-------+--------
  1   |   θ1      |  d1   |   0   |  -π/2
  2   |   θ2      |   0   |  a2   |    0
  3   |   θ3      |   0   |  a3   |  -π/2
  4   |   θ4      |  d4   |   0   |   π/2
  5   |   θ5      |   0   |   0   |  -π/2
  6   |   θ6      |  d6   |   0   |    0
```

```
     Joint 1 (base)
         |
         |  d1
         |
    -----+-----  Joint 2
         |
    ============  a2 (shoulder to elbow)
         |
    -----+-----  Joint 3
         |
         | d4
         |
    -----+-----  Joint 4 (wrist center)
         |
    -----+-----  Joint 5
         |
    -----+-----  Joint 6
         |
       [tool]
```

The first three joints (shoulder, elbow, wrist offset) control the **position**
of the wrist center. The last three joints (wrist roll-pitch-roll) form a
**spherical wrist** that controls **orientation** independently.

---

## 3. Inverse Kinematics (IK)

### 3.1 The Problem Statement

Given a desired end-effector pose T_desired (position + orientation), find joint
values q such that:

```
FK(q) = T_desired
```

This is fundamentally harder than FK because:

- The mapping is nonlinear.
- Multiple solutions may exist (or none).
- The solution space can be infinite (redundant robots).

### 3.2 Analytical (Closed-Form) IK

For robots with special geometric structure (e.g., spherical wrist, planar
mechanisms), closed-form solutions exist and are strongly preferred for real-time
control.

**2-DOF Planar Arm IK:**

```
        (x, y)
         *
        / \
   L2 /    \ virtual line r
     /      \
    * q2     \
   / q1       O (base)
  /
 L1
```

Using the law of cosines:

```
r^2 = x^2 + y^2

cos(q2) = (r^2 - L1^2 - L2^2) / (2 * L1 * L2)

q2 = atan2(±sqrt(1 - cos^2(q2)), cos(q2))     # two solutions: elbow up/down

q1 = atan2(y, x) - atan2(L2*sin(q2), L1 + L2*cos(q2))
```

```python
def ik_2dof(
    x: float, y: float, L1: float, L2: float, elbow_up: bool = True
) -> tuple[float, float]:
    """
    Inverse kinematics of a 2-DOF planar arm.
    Returns (q1, q2) in radians.
    Raises ValueError if target is unreachable.
    """
    r_sq = x**2 + y**2
    cos_q2 = (r_sq - L1**2 - L2**2) / (2 * L1 * L2)

    if abs(cos_q2) > 1.0:
        raise ValueError(f"Target ({x}, {y}) is unreachable")

    sin_q2 = np.sqrt(1 - cos_q2**2)
    if not elbow_up:
        sin_q2 = -sin_q2

    q2 = np.arctan2(sin_q2, cos_q2)
    q1 = np.arctan2(y, x) - np.arctan2(L2 * sin_q2, L1 + L2 * cos_q2)
    return q1, q2
```

### 3.3 The 6R Spherical Wrist Decomposition

For a 6-DOF arm with a spherical wrist (joints 4, 5, 6 intersect at a point):

1. **Compute the wrist center position** from the desired tool pose:

   ```
   p_wrist = p_desired - d6 * R_desired * [0, 0, 1]^T
   ```

2. **Solve for joints 1-3** using the wrist center position (geometric/algebraic
   methods -- depends on the specific arm geometry).

3. **Solve for joints 4-6** using the remaining orientation:
   ```
   R_36 = R_03^T * R_desired
   ```
   Extract ZYZ Euler angles from R_36 to get theta_4, theta_5, theta_6.

This decomposition yields up to **8 solutions** (2 for shoulder x 2 for elbow x
2 for wrist flip).

### 3.4 Numerical IK: Newton-Raphson

When no closed-form solution exists (e.g., redundant or non-standard geometry),
use iterative numerical methods.

The core idea: linearize FK around the current guess and solve iteratively.

```
e = x_desired - FK(q_current)          # task-space error
J = Jacobian(q_current)                # see Section 4
Δq = J^{-1} * e                        # or J^† for non-square J
q_current = q_current + α * Δq         # step with damping α
```

Repeat until ||e|| < tolerance.

```python
def numerical_ik(
    target_pos: np.ndarray,
    dh_params: list[dict],
    q_init: np.ndarray,
    max_iter: int = 100,
    tol: float = 1e-6,
    alpha: float = 0.5,
) -> np.ndarray:
    """
    Numerical IK using damped least-squares (Levenberg-Marquardt style).
    Solves for position only (3 DOF task space).
    """
    q = q_init.copy()

    for iteration in range(max_iter):
        T = forward_kinematics(dh_params, q.tolist())
        current_pos = T[:3, 3]
        error = target_pos - current_pos

        if np.linalg.norm(error) < tol:
            return q

        J = compute_jacobian(dh_params, q)  # See Section 4
        J_pos = J[:3, :]  # Position rows only

        # Damped least-squares (avoids singularity explosion)
        lam = 0.01
        Jt = J_pos.T
        q_delta = Jt @ np.linalg.solve(J_pos @ Jt + lam * np.eye(3), error)
        q = q + alpha * q_delta

    raise RuntimeError(f"IK did not converge after {max_iter} iterations")
```

### 3.5 Comparison: Analytical vs. Numerical IK

| Property             | Analytical         | Numerical                      |
| -------------------- | ------------------ | ------------------------------ |
| Speed                | Very fast (direct) | Slower (iterative)             |
| Completeness         | All solutions      | One solution (depends on init) |
| Generality           | Specific geometry  | Any robot                      |
| Singularity handling | Explicit           | Must be damped                 |
| Redundancy           | Not applicable     | Handles naturally              |
| Real-time capable    | Always             | Usually (with good init)       |

---

## 4. The Jacobian Matrix

### 4.1 What Is the Jacobian?

The Jacobian is the matrix of partial derivatives that relates joint velocities
to end-effector (task-space) velocities:

```
ẋ = J(q) * q̇

where:
  ẋ = [v_x, v_y, v_z, ω_x, ω_y, ω_z]^T   (6x1 task-space velocity)
  q̇ = [q̇1, q̇2, ..., q̇n]^T              (nx1 joint velocities)
  J = 6 x n matrix
```

### 4.2 Geometric Jacobian Construction

For a serial chain of revolute joints, each column of J is:

```
         [ z_{i-1} x (p_n - p_{i-1}) ]    (linear velocity contribution)
J_i   =  [                            ]
         [        z_{i-1}              ]    (angular velocity contribution)
```

where:

- z*{i-1} is the unit vector along joint i's axis (third column of R*{0,i-1}).
- p*{i-1} is the origin of frame i-1 (from T*{0,i-1}).
- p_n is the end-effector position.

For a prismatic joint:

```
         [ z_{i-1} ]    (linear velocity along joint axis)
J_i   =  [         ]
         [    0    ]    (no angular velocity contribution)
```

### 4.3 Python: Computing the Geometric Jacobian

```python
def compute_jacobian(dh_params: list[dict], q: np.ndarray) -> np.ndarray:
    """
    Compute the 6xN geometric Jacobian for a serial manipulator.
    """
    n = len(dh_params)
    J = np.zeros((6, n))

    # Compute all frame transforms
    transforms = [np.eye(4)]
    T = np.eye(4)
    for i, (param, qi) in enumerate(zip(dh_params, q)):
        theta = qi if param['joint_type'] == 'revolute' else param['theta']
        d = qi if param['joint_type'] == 'prismatic' else param['d']
        T_i = dh_transform(theta, d, param['a'], param['alpha'])
        T = T @ T_i
        transforms.append(T.copy())

    p_n = transforms[-1][:3, 3]  # End-effector position

    for i in range(n):
        z = transforms[i][:3, 2]  # z-axis of frame i
        p = transforms[i][:3, 3]  # origin of frame i

        if dh_params[i]['joint_type'] == 'revolute':
            J[:3, i] = np.cross(z, p_n - p)  # linear part
            J[3:, i] = z                       # angular part
        else:  # prismatic
            J[:3, i] = z
            J[3:, i] = 0

    return J
```

### 4.4 The Jacobian in Force/Torque Analysis

The Jacobian also maps task-space forces/torques to joint torques (via the
principle of virtual work):

```
τ = J^T * F

where:
  τ = joint torques (nx1)
  F = task-space wrench (6x1): [f_x, f_y, f_z, τ_x, τ_y, τ_z]^T
```

This is the **static force duality** of the Jacobian.

---

## 5. Singularities

### 5.1 What Is a Singularity?

A configuration q is **singular** when the Jacobian loses rank:

```
rank(J(q)) < min(6, n)
```

At a singularity:

- Some task-space directions become unachievable (zero velocity in that direction
  regardless of joint speeds).
- The inverse/pseudoinverse of J blows up.
- The robot loses one or more degrees of freedom in task space.

### 5.2 Types of Singularities

```
  Workspace boundary:           Internal singularity:
  (arm fully extended)          (two joint axes align)

       *----->                      *
      /                            /|
     /                            / |
    *                            *  |
   /                             |  |
  O                              O  v
  (can't move further out)      (axes 4 & 6 align = wrist lock)
```

1. **Boundary singularities**: the arm is at the edge of its workspace (fully
   extended or fully folded).

2. **Internal singularities**: two or more joint axes align, creating redundancy
   in the joint space for that direction.

### 5.3 Detecting and Handling Singularities

**Detection**: compute the **manipulability index**:

```
w = sqrt(det(J * J^T))
```

When w approaches zero, you are near a singularity.

**Handling**: Use **damped least-squares** (DLS) instead of the raw pseudoinverse:

```
Δq = J^T * (J * J^T + λ^2 * I)^{-1} * e
```

The damping factor lambda trades off accuracy for numerical stability. Larger
lambda means smoother but less accurate motion near singularities.

```python
def damped_pseudoinverse(J: np.ndarray, lam: float = 0.01) -> np.ndarray:
    """Damped least-squares pseudoinverse of J."""
    m = J.shape[0]
    return J.T @ np.linalg.inv(J @ J.T + lam**2 * np.eye(m))
```

---

## 6. Workspace Analysis

### 6.1 Reachable vs. Dexterous Workspace

```
  Dexterous workspace          Reachable workspace
  (can reach with ANY          (can reach with SOME
   orientation)                 orientation)

       +-------+                  +-----------+
       |       |                  |           |
       |  D.W. |                  |   R.W.    |
       |       |                  |           |
       +-------+                  +-----------+
       (smaller)                   (larger)
```

- **Reachable workspace**: the set of all positions the end-effector can reach
  (with at least one orientation).
- **Dexterous workspace**: the set of all positions the end-effector can reach
  with _any_ arbitrary orientation.

For a 6-DOF arm, the dexterous workspace is typically a subset of the reachable
workspace. For arms with fewer than 6 DOF, the dexterous workspace may be empty.

### 6.2 Computing Workspace (Monte Carlo Method)

```python
def compute_workspace(
    dh_params: list[dict],
    joint_limits: list[tuple[float, float]],
    num_samples: int = 50000,
) -> np.ndarray:
    """
    Estimate the reachable workspace via random sampling.
    Returns an (N, 3) array of reachable end-effector positions.
    """
    positions = []
    for _ in range(num_samples):
        q = np.array([
            np.random.uniform(lo, hi) for lo, hi in joint_limits
        ])
        T = forward_kinematics(dh_params, q.tolist())
        positions.append(T[:3, 3])
    return np.array(positions)
```

### 6.3 2-DOF Workspace Visualization (ASCII)

For a 2-DOF planar arm with L1 = L2 = 1:

```
                    y
                    ^
               . . .|. . .
            .       |       .
          .    reachable      .
         .    workspace  |     .
        .         |      |      .
   -----.---------|------+-------.-------> x
        .         |   (origin)  .
         .        |            .
          .       |           .
            .     |        .
               . .|. . .

   Inner radius: |L1 - L2| = 0  (can fold back on itself)
   Outer radius:  L1 + L2  = 2
```

---

## 7. Redundancy and Null-Space Motion

### 7.1 Redundant Robots

A robot is **kinematically redundant** when it has more joints than task-space
DOF (n > 6 for a 3D task, n > 3 for a planar task).

Example: a 7-DOF arm performing a 6-DOF task has 1 degree of redundancy.

### 7.2 The Null Space

The pseudoinverse gives the minimum-norm joint velocity:

```
q̇ = J^† * ẋ
```

But any vector in the **null space** of J can be added without affecting the
end-effector:

```
q̇ = J^† * ẋ + (I - J^† * J) * q̇_0
```

where q_0_dot is an arbitrary joint velocity. The projection (I - J^dagger J)
maps it into J's null space.

Applications of null-space motion:

- Joint limit avoidance
- Obstacle avoidance
- Minimizing joint torques
- Maintaining manipulability

```python
def redundancy_resolution(
    J: np.ndarray,
    x_dot: np.ndarray,
    q0_dot: np.ndarray,
    lam: float = 0.01,
) -> np.ndarray:
    """
    Compute joint velocities with null-space optimization.
    J: 6xn Jacobian (n > 6 for redundancy)
    x_dot: desired task-space velocity (6x1)
    q0_dot: secondary objective in joint space (nx1)
    """
    n = J.shape[1]
    J_pinv = damped_pseudoinverse(J, lam)
    null_proj = np.eye(n) - J_pinv @ J
    return J_pinv @ x_dot + null_proj @ q0_dot
```

---

## 8. Velocity Kinematics and Trajectory Generation

### 8.1 Task-Space vs. Joint-Space Trajectories

**Joint-space trajectory**: interpolate directly in joint angles.

- Simple, always feasible if within joint limits.
- End-effector path is not straight in Cartesian space.

**Task-space trajectory**: specify end-effector path in Cartesian space.

- Straight-line or circular motions are easy to specify.
- Requires IK at each time step; may encounter singularities.

```
  Joint-space trajectory:           Task-space trajectory:

     q2                                y
      ^                                ^
      |  ....                          |     *----*
      | .    .                         |    /      \
      |.      .                        |   *        *
      +---------> q1                   +-----------> x
  (straight in joint space)         (straight in Cartesian space)
```

### 8.2 Trapezoidal Velocity Profile

A common motion profile: accelerate, cruise at constant velocity, decelerate.

```
  velocity
     ^
     |     ___________
     |    /           \
     |   /             \
     |  /               \
     | /                 \
     +----+----+----+----+----> time
       t_acc  cruise  t_dec
```

```python
def trapezoidal_profile(
    q_start: float,
    q_end: float,
    v_max: float,
    a_max: float,
    dt: float = 0.001,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Generate a trapezoidal velocity profile.
    Returns (times, positions, velocities).
    """
    distance = abs(q_end - q_start)
    sign = np.sign(q_end - q_start)

    # Time to accelerate to v_max
    t_acc = v_max / a_max
    d_acc = 0.5 * a_max * t_acc**2

    if 2 * d_acc > distance:
        # Triangular profile (never reaches v_max)
        t_acc = np.sqrt(distance / a_max)
        t_cruise = 0.0
        t_total = 2 * t_acc
    else:
        d_cruise = distance - 2 * d_acc
        t_cruise = d_cruise / v_max
        t_total = 2 * t_acc + t_cruise

    times = np.arange(0, t_total, dt)
    positions = np.zeros_like(times)
    velocities = np.zeros_like(times)

    for i, t in enumerate(times):
        if t < t_acc:
            positions[i] = q_start + sign * 0.5 * a_max * t**2
            velocities[i] = sign * a_max * t
        elif t < t_acc + t_cruise:
            t_c = t - t_acc
            positions[i] = q_start + sign * (d_acc + v_max * t_c)
            velocities[i] = sign * v_max
        else:
            t_d = t - t_acc - t_cruise
            positions[i] = (q_end
                            - sign * 0.5 * a_max * (t_acc - t_d)**2)
            velocities[i] = sign * a_max * (t_acc - t_d)

    return times, positions, velocities
```

---

## 9. Product of Exponentials (PoE) Formulation

### 9.1 An Alternative to DH

The **Product of Exponentials** formulation (from screw theory) avoids the DH
frame assignment rules entirely. Instead, you define:

1. The end-effector pose M when all joints are at zero.
2. A screw axis S_i for each joint (expressed in the base frame at zero config).

The FK is then:

```
T(q) = e^{[S1]*q1} * e^{[S2]*q2} * ... * e^{[Sn]*qn} * M
```

### 9.2 Advantages over DH

- No ambiguity in frame placement (DH has known edge cases for parallel axes).
- Naturally extends to arbitrary joint types (revolute, prismatic, helical).
- Cleaner mathematical formulation for dynamics and control.
- Used in the textbook "Modern Robotics" (Lynch & Park).

### 9.3 Python: PoE Forward Kinematics

```python
from scipy.linalg import expm

def screw_to_matrix(S: np.ndarray) -> np.ndarray:
    """Convert a 6D screw axis to a 4x4 se(3) matrix."""
    omega = S[:3]
    v = S[3:]
    mat = np.zeros((4, 4))
    mat[:3, :3] = skew(omega)
    mat[:3, 3] = v
    return mat

def fk_poe(
    screw_axes: list[np.ndarray],
    joint_values: list[float],
    M: np.ndarray,
) -> np.ndarray:
    """
    Forward kinematics via Product of Exponentials.
    screw_axes: list of 6D screw axes (in base frame at zero config)
    joint_values: current joint values
    M: end-effector pose at zero configuration (4x4)
    """
    T = np.eye(4)
    for S, q in zip(screw_axes, joint_values):
        T = T @ expm(screw_to_matrix(S) * q)
    return T @ M
```

---

## 10. Putting It All Together: A Complete 6-DOF FK/IK Pipeline

The typical pipeline in a robot controller:

```html preview title="Putting It All Together: A Complete 6-DOF FK/IK Pipeli"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Putting It All Together: A Complete 6-DOF FK/IK Pipeli</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      color-scheme: light;
      --color-paper: #f5f5f5;
      --color-paper-2: #ececec;
      --color-card: #ffffff;
      --color-ink: #2d3142;
      --color-muted: #4f5d75;
      --color-soft: #5a6580;
      --color-rule: rgba(45,49,66,0.12);
      --color-rule-solid: #bfc0c0;
      --color-accent: #bf4520;
      --color-accent-tint: rgba(191,69,32,0.08);
      --color-link: #2e5aa8;
      --font-sans: 'Geist', system-ui, sans-serif;
      --font-sans-cjk: 'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif;
      --font-serif: 'Instrument Serif', 'Noto Serif', 'Noto Serif KR', 'Noto Serif TC', 'PingFang SC', serif;
      --font-mono: 'Geist Mono', ui-monospace, monospace;
      --motion-fast: 160ms;
      --motion-step: 420ms;
      --motion-hold: 560ms;
      --motion-total: 1680ms;
      --motion-ease: cubic-bezier(.2,.8,.2,1);
    }
    :root[data-theme="dark"] {
      color-scheme: dark;
      --color-paper: #2d3142;
      --color-paper-2: #393e53;
      --color-card: #393e53;
      --color-ink: #f5f5f5;
      --color-muted: #bfc0c0;
      --color-soft: #949eb2;
      --color-rule: rgba(245,245,245,0.12);
      --color-rule-solid: rgba(191,192,192,0.25);
      --color-accent: #f08a59;
      --color-accent-tint: rgba(240,138,89,0.12);
      --color-link: #739fdf;
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        color-scheme: dark;
        --color-paper: #2d3142;
        --color-paper-2: #393e53;
        --color-card: #393e53;
        --color-ink: #f5f5f5;
        --color-muted: #bfc0c0;
        --color-soft: #949eb2;
        --color-rule: rgba(245,245,245,0.12);
        --color-rule-solid: rgba(191,192,192,0.25);
        --color-accent: #f08a59;
        --color-accent-tint: rgba(240,138,89,0.12);
        --color-link: #739fdf;
      }
    }
    :root[data-theme="dark"] .dd-bg,
    :root[data-theme="dark"] .dd-mask { fill: #2d3142; }
    :root[data-theme="dark"] .dd-dot { fill: rgba(245,245,245,0.10); }
    :root[data-theme="dark"] .dd-zone { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.14); }
    :root[data-theme="dark"] .dd-box-focal { fill: rgba(240,138,89,0.12); stroke: #f08a59; }
    :root[data-theme="dark"] .dd-box-backend { fill: #393e53; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-box-store { fill: rgba(245,245,245,0.06); stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-box-external { fill: rgba(245,245,245,0.04); stroke: rgba(245,245,245,0.32); }
    :root[data-theme="dark"] .dd-box-input { fill: rgba(191,192,192,0.10); stroke: #949eb2; }
    :root[data-theme="dark"] .dd-box-optional { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.26); }
    :root[data-theme="dark"] .dd-box-security { fill: rgba(240,138,89,0.07); stroke: rgba(240,138,89,0.60); }
    :root[data-theme="dark"] .dd-tag-focal { stroke: rgba(240,138,89,0.55); }
    :root[data-theme="dark"] .dd-tag-ink { stroke: rgba(245,245,245,0.38); }
    :root[data-theme="dark"] .dd-tag-muted { stroke: rgba(191,192,192,0.45); }
    :root[data-theme="dark"] .dd-tag-soft { stroke: rgba(148,158,178,0.45); }
    :root[data-theme="dark"] .dd-txt-ink { fill: #f5f5f5; }
    :root[data-theme="dark"] .dd-txt-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-txt-soft { fill: #949eb2; }
    :root[data-theme="dark"] .dd-txt-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-txt-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-wm-ink { fill: rgba(245,245,245,0.06); }
    :root[data-theme="dark"] .dd-wm-accent { fill: rgba(240,138,89,0.10); }
    :root[data-theme="dark"] .dd-line-muted { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-line-soft { stroke: rgba(245,245,245,0.22); }
    :root[data-theme="dark"] .dd-line-accent { stroke: #f08a59; }
    :root[data-theme="dark"] .dd-line-link { stroke: #739fdf; }
    :root[data-theme="dark"] .dd-rule { stroke: rgba(245,245,245,0.12); }
    :root[data-theme="dark"] .dd-marker-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-marker-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-marker-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-marker-open { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-hollow-tri { fill: #2d3142; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-filled-dia { fill: #f5f5f5; stroke: #f5f5f5; }

    body {
      margin: 0;
      padding: 20px 24px 18px;
      color: var(--color-ink);
      background: var(--color-paper);
      font-family: var(--font-sans);
    }
    [data-motion-root] {
      width: 100%;
      max-width: 1000px;
      min-width: 0;
      margin: 0 auto;
    }
    .eyebrow {
      margin: 0 0 6px;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      margin: 0 0 16px;
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    svg { display: block; width: 100%; min-width: 960px; }

    .motion-ready [data-motion-item] {
      opacity: .14;
      transform: translateY(6px);
      transform-box: fill-box;
      transform-origin: center;
      transition: opacity var(--motion-step) var(--motion-ease),
                  transform var(--motion-step) var(--motion-ease);
    }
    .motion-ready [data-motion-item].is-visible,
    .motion-ready[data-frame="end"] [data-motion-item],
    .motion-ready[data-frame="static"] [data-motion-item] {
      opacity: 1;
      transform: none;
    }
    .draw-path {
      fill: none;
      stroke: var(--color-accent);
      stroke-width: 2.4;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      pointer-events: none;
    }
    .motion-ready .draw-path.is-visible {
      animation: draw-path var(--motion-step) linear forwards;
    }
    @keyframes draw-path { to { stroke-dashoffset: 0; } }

    [data-motion-controls] {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--color-rule);
    }
    .motion-ready [data-motion-controls] { display: flex; }
    [data-motion-controls][hidden] { display: none !important; }
    [data-motion-controls] button {
      min-width: 44px;
      min-height: 44px;
      padding: 6px 11px;
      border: 1px solid var(--color-rule-solid);
      border-radius: 4px;
      color: var(--color-ink);
      background: var(--color-card);
      font: 600 11.5px/1 var(--font-sans);
      cursor: pointer;
    }
    [data-motion-controls] button:hover { border-color: var(--color-accent); }
    [data-motion-controls] button:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }
    [data-motion-controls] button:disabled { cursor: not-allowed; opacity: .42; }
    .keyboard-help {
      color: var(--color-soft);
      font: 400 10.5px/1.4 var(--font-mono);
      margin-left: 4px;
    }
    [data-motion-status-visible] {
      margin-left: auto;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0,0,0,0);
      white-space: nowrap;
      border: 0;
    }
    noscript p {
      margin: 10px 0 0;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    html[data-motion="static"] [data-motion-controls],
    html[data-motion="static"] [data-motion-decorative] { display: none !important; }
    html[data-motion="static"] [data-motion-item] {
      opacity: 1 !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
    }
    html[data-motion="step"] [data-motion-controls],
    html[data-motion="step"] [data-motion-decorative] { display: none !important; }
    html[data-motion="step"] [data-motion-item] {
      animation: none !important;
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .001ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-duration: .001ms !important;
      }
      [data-motion-item] { opacity: 1 !important; transform: none !important; }
      [data-motion-decorative] { display: none !important; }
      [data-motion-controls] { display: none !important; }
    }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
      [data-motion-controls], [data-motion-decorative] { display: none !important; }
      [data-motion-item] {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
</head>
<body>
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Putting It All Together: A Complete 6-DOF FK/IK Pipeli</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-kinematics-0-0-title 02-kinematics-0-0-desc">
        <title id="02-kinematics-0-0-title">Putting It All Together: A Complete 6-DOF FK/IK Pipeli</title>
        <desc id="02-kinematics-0-0-desc">Architecture diagram for 10. Putting It All Together: A Complete 6-DOF FK/IK Pipeli illustrating relationships across Task Planner (Desired Cartesian Waypoints), Motion Planner (Joint-Space Trajectory q(t)), Joint Contro</desc>
        <defs>
          <pattern id="02-kinematics-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-kinematics-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-kinematics-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-kinematics-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-kinematics-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-kinematics-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 248,146 H 268 V 150 H 340" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-kinematics-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 540,139 H 552 Q 560,139 560,131 V 106 Q 560,98 568,98 H 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-kinematics-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 540,161 H 568 Q 576,161 576,169 V 194 Q 576,202 584,202 H 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-kinematics-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 248,146 H 268 V 150 H 340"/>
        <rect class="dd-mask" x="545" y="79" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="593" y="88" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PID / COMPUTED…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Task Planner">
          <rect class="dd-mask" x="48" y="112" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="112" width="200" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="148" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Task Planner</text>
          <text class="dd-txt-muted" x="148" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Desired Cartesian Waypoints)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Motion Planner">
          <rect class="dd-mask" x="340" y="112" width="200" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="340" y="112" width="200" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="348" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="364" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="440" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Motion Planner</text>
          <text class="dd-txt-muted" x="440" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Joint-Space Trajectory q(t))</text>
          <text class="dd-wm-accent" x="532" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Joint Controller, Actual Cartesian Pose">
          <rect class="dd-mask" x="648" y="64" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="64" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="724" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Joint Controller</text>
          <text class="dd-txt-muted" x="724" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Motor Torques)</text>
          <rect class="dd-mask" x="632" y="168" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="632" y="168" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="640" y="174" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="654" y="183" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="726" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Actual Cartesian Pose</text>
          <text class="dd-txt-muted" x="726" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Monitoring &amp; Feedback)</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="920" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
    </div>
    <p class="sr-only" data-motion-status role="status" aria-live="polite" aria-atomic="true"></p>
    <noscript><p>Animation controls require JavaScript. The complete final diagram is shown above.</p></noscript>
  </main>
  <script data-diagram-controls>
    (() => {
      const params = new URLSearchParams(location.search);
      const staticOverride = params.get('motion') === 'static' || document.documentElement.dataset.motion === 'static';
      const requestedStep = params.get('step');
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      document.fonts.ready.then(() => { document.documentElement.dataset.fontsReady = 'true'; });

      document.querySelectorAll('[data-motion-root]').forEach((root) => {
        const count = Number(root.dataset.stepCount);
        const hold = parseFloat(getComputedStyle(root).getPropertyValue('--motion-hold')) || 720;
        const parsedStep = requestedStep !== null && /^\d+$/.test(requestedStep) ? Number(requestedStep) : null;
        const exactStep = params.get('motion') === 'step' && Number.isSafeInteger(parsedStep) && parsedStep >= 0 && parsedStep <= count ? parsedStep : null;
        const items = [...root.querySelectorAll('[data-motion-item]')];
        const labels = Array.from({ length: count + 1 }, (_, index) => index === 0
          ? 'Ready'
          : items.filter((item) => !item.hasAttribute('data-motion-decorative') && Number(item.dataset.step) === index)
              .map((item) => item.getAttribute('aria-label')).join('; '));
        const controls = root.querySelector('[data-motion-controls]');
        const status = root.querySelector('[data-motion-status]');
        const visibleStep = root.querySelector('[data-motion-step-label]');
        let step = count;
        let timer = 0;
        let playing = false;
        let stepBeforeReduce = 0;
        let resumeAfterReduce = root.dataset.motionMode === 'reveal';

        const buttons = (action) => controls.querySelector(`[data-motion-action="${action}"]`);
        const clearClock = () => { window.clearTimeout(timer); timer = 0; };
        const announce = () => { status.textContent = `Step ${step} of ${count}: ${labels[step] || 'Complete'}`; };
        const setControlsAvailable = (available) => {
          controls.hidden = !available;
          controls.setAttribute('aria-hidden', String(!available));
          controls.dataset.playbackDisabled = String(!available);
          controls.querySelectorAll('button').forEach((control) => { control.disabled = !available; });
        };

        function render(next, userInitiated = false) {
          step = Math.max(0, Math.min(count, next));
          root.dataset.stepCurrent = String(step);
          root.dataset.frame = step === count ? 'end' : step === 0 ? 'start' : 'step';
          items.forEach((item) => {
            const itemStep = Number(item.dataset.step);
            item.classList.toggle('is-visible', itemStep <= step);
            item.classList.toggle('is-current', itemStep === step);
          });
          if (visibleStep) visibleStep.textContent = String(step);
          const unavailable = controls.dataset.playbackDisabled === 'true';
          buttons('prev').disabled = unavailable || step === 0;
          buttons('next').disabled = unavailable || step === count;
          if (userInitiated) announce();
        }

        function pause(userInitiated = false) {
          clearClock();
          playing = false;
          root.classList.remove('is-playing');
          buttons('play').setAttribute('aria-pressed', 'false');
          buttons('pause').setAttribute('aria-pressed', 'true');
          if (userInitiated) status.textContent = `Paused at step ${step} of ${count}`;
        }

        function finish() {
          pause(false);
          root.dataset.frame = 'end';
          status.textContent = `Complete · step ${count} of ${count}`;
        }

        function tick() {
          if (!playing) return;
          if (step >= count) { finish(); return; }
          render(step + 1, false);
          if (step >= count) { finish(); return; }
          timer = window.setTimeout(tick, hold);
        }

        function play(fromStart = false, userInitiated = false) {
          clearClock();
          if (fromStart || step >= count) render(0, userInitiated);
          playing = true;
          root.classList.add('is-playing');
          buttons('play').setAttribute('aria-pressed', 'true');
          buttons('pause').setAttribute('aria-pressed', 'false');
          timer = window.setTimeout(tick, hold);
        }

        controls.addEventListener('click', (event) => {
          const button = event.target.closest('[data-motion-action]');
          if (!button) return;
          const action = button.dataset.motionAction;
          if (action === 'play') play(false, true);
          if (action === 'pause') pause(true);
          if (action === 'replay') play(true, true);
          if (action === 'prev') { pause(false); render(step - 1, true); }
          if (action === 'next') { pause(false); render(step + 1, true); }
        });

        root.addEventListener('keydown', (event) => {
          if (event.target.matches('input, textarea, select, a[href]')) return;
          const keys = { ArrowLeft: step - 1, ArrowRight: step + 1, Home: 0, End: count };
          if (event.code === 'Space' && !event.target.closest('button')) {
            event.preventDefault();
            playing ? pause(true) : play(false, true);
            return;
          }
          if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'r') {
            event.preventDefault();
            play(true, true);
            return;
          }
          if (!(event.key in keys)) return;
          event.preventDefault();
          pause(false);
          render(keys[event.key], true);
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && playing) pause(false);
        });
        reduce.addEventListener('change', (event) => {
          if (event.matches && root.dataset.motionState !== 'reduced') {
            stepBeforeReduce = step;
            resumeAfterReduce = playing;
          }
          pause(false);
          if (event.matches) {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'reduced';
            status.textContent = 'Reduced motion · complete static frame · playback controls unavailable';
          } else if (staticOverride || root.dataset.motionMode === 'none') {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'static';
            status.textContent = 'Static frame · complete diagram · playback controls unavailable';
          } else {
            delete root.dataset.motionState;
            if (exactStep !== null) {
              setControlsAvailable(false);
              render(exactStep, false);
              root.dataset.frame = 'step';
              root.dataset.motionState = 'test';
              status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
            } else {
              setControlsAvailable(true);
              render(stepBeforeReduce, false);
              status.textContent = `Ready · step ${step} of ${count}`;
              if (resumeAfterReduce && root.dataset.motionMode === 'reveal') {
                play(false, false);
              }
            }
            resumeAfterReduce = false;
          }
        });

        if (staticOverride) {
          document.documentElement.dataset.motion = 'static';
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = 'static';
          status.textContent = 'Static frame · complete diagram · playback controls unavailable';
        } else if (reduce.matches || root.dataset.motionMode === 'none') {
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = reduce.matches ? 'reduced' : 'static';
          status.textContent = reduce.matches
            ? 'Reduced motion · complete static frame · playback controls unavailable'
            : 'Static frame · complete diagram · playback controls unavailable';
        } else if (exactStep !== null) {
          document.documentElement.dataset.motion = 'step';
          pause(false);
          setControlsAvailable(false);
          render(exactStep, false);
          root.dataset.frame = 'step';
          root.dataset.motionState = 'test';
          status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
        } else if (root.dataset.motionMode === 'reveal') {
          setControlsAvailable(true);
          render(0, false);
          play(false, false);
        } else {
          pause(false);
          setControlsAvailable(true);
          render(0, false);
          status.textContent = `Ready · step 0 of ${count}`;
        }
        root.classList.add('motion-ready');
      });
    })();
  </script>
</body>
</html>
```

1. The task planner generates Cartesian waypoints.
2. IK converts each waypoint to joint angles.
3. A trajectory generator interpolates between joint-angle setpoints.
4. A joint-level controller (PID, see Chapter 3) tracks the trajectory.
5. FK is used to monitor the actual Cartesian pose for feedback.

---

## Interview Questions

**Q1.** Explain the difference between forward and inverse kinematics. Which is
harder and why?

> **A:** FK maps joint angles to end-effector pose -- it is a direct function
> evaluation (unique output). IK maps a desired pose to joint angles -- it is
> harder because the mapping is nonlinear, may have multiple solutions (up to 16
> for a general 6R arm), or no solution if the target is outside the workspace.

**Q2.** What are the four DH parameters, and what does each represent?

> **A:** theta (rotation about z*{i-1}), d (translation along z*{i-1}), a
> (translation along x_i), alpha (rotation about x_i). Together, they define
> the relative transform between consecutive link frames.

**Q3.** A 2-DOF planar arm with L1=L2=1 is asked to reach point (3, 0). What
happens?

> **A:** The maximum reach is L1 + L2 = 2. The point (3, 0) is outside the
> workspace. IK will fail (cos(q2) > 1, no real solution).

**Q4.** What is the Jacobian matrix in robotics, and why is it important?

> **A:** The Jacobian J(q) maps joint velocities to end-effector velocities:
> x*dot = J * q*dot. It is essential for velocity control, force mapping
> (tau = J^T * F), singularity analysis, and numerical IK.

**Q5.** What happens at a kinematic singularity?

> **A:** The Jacobian loses rank, meaning some task-space directions become
> unachievable. The pseudoinverse blows up, causing enormous joint velocities
> for small Cartesian motions. The manipulability ellipsoid degenerates.

**Q6.** How does the damped least-squares (DLS) method handle singularities?

> **A:** DLS adds a damping term: Delta_q = J^T (J J^T + lambda^2 I)^{-1} e.
> The lambda term regularizes the inversion, trading accuracy for stability
> near singular configurations. Larger lambda = smoother but less precise.

**Q7.** What is a redundant robot? Give an example and explain the null space.

> **A:** A robot with more DOF than the task requires (e.g., 7-DOF arm for a
> 6-DOF task). The null space is the set of joint motions that produce zero
> end-effector motion. It can be exploited for secondary objectives like joint
> limit avoidance or obstacle avoidance.

**Q8.** Compare joint-space and task-space trajectory planning.

> **A:** Joint-space: interpolate joint angles directly; always kinematically
> feasible; end-effector path is curved. Task-space: specify Cartesian path
> (straight lines, arcs); requires IK at each step; may encounter singularities
> or workspace limits.

**Q9.** What is the Product of Exponentials (PoE) formulation and how does it
differ from DH?

> **A:** PoE uses screw axes and the matrix exponential to compute FK:
> T = exp(S1*q1) * ... * exp(Sn*qn) \* M. Unlike DH, it has no frame assignment
> ambiguity (especially for parallel axes), requires no intermediate frames, and
> generalizes naturally to arbitrary joint types.

**Q10.** Explain the spherical wrist and why it simplifies IK for 6-DOF arms.

> **A:** A spherical wrist has its last three joint axes intersecting at a single
> point (the wrist center). This decouples position and orientation: joints 1-3
> control wrist center position, joints 4-6 control orientation. This reduces IK
> from a coupled 6-variable problem to two simpler 3-variable subproblems.

**Q11.** What is the manipulability index? How is it computed?

> **A:** w = sqrt(det(J \* J^T)). It measures how far the robot is from a
> singularity. High w means good dexterity in all directions; w = 0 means
> singular. It is related to the volume of the velocity manipulability ellipsoid.

**Q12.** A 7-DOF arm is following a straight-line Cartesian path. How can you use
the extra DOF?

> **A:** Project a secondary objective (e.g., maximize manipulability, avoid
> joint limits, minimize energy) into the null space:
> q*dot = J^dagger * x*dot + (I - J^dagger * J) \* q0_dot. The null-space
> component does not affect the end-effector motion.

**Q13.** Why do industrial robots typically have exactly 6 DOF?

> **A:** 6 DOF is the minimum needed to place the end-effector at any position
> and orientation in 3D space (within the workspace). Fewer DOF limits the set
> of achievable poses; more DOF adds cost, complexity, and control difficulty
> (though 7-DOF arms are increasingly common for their flexibility).

**Q14.** Describe the trapezoidal velocity profile and why it is used.

> **A:** It consists of a constant-acceleration phase, a constant-velocity cruise
> phase, and a constant-deceleration phase. It is simple to compute, respects
> velocity and acceleration limits, and provides smooth (if not smooth-jerk)
> motion. It is the most common industrial motion profile.
