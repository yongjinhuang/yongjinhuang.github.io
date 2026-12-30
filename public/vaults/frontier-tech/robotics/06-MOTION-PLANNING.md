# Chapter 6: Motion Planning -- Finding a Path

Motion planning answers the question: "How does the robot get from here to there without hitting anything?" This problem is deceptively deep. A 6-DOF robot arm in a cluttered environment must search a six-dimensional space, avoid collisions with every obstacle, respect joint limits and velocity constraints, and ideally do so quickly and smoothly. This chapter builds from foundational concepts to modern planning algorithms.

---

## 1. Configuration Space

### 1.1 Workspace vs. Configuration Space

The **workspace** is the physical space the robot occupies (typically 2D or 3D). The **configuration space** (C-space) is the space of all possible robot configurations, where each axis represents one degree of freedom.

```
  Workspace (2D)              Configuration Space
  ┌─────────────────┐         ┌─────────────────┐
  │                 │         │    C-obstacle    │
  │  ┌───┐         │         │   ┌─────────┐   │
  │  │obs│  robot   │         │   │/////////│   │
  │  │   │  (disk)  │         │   │/////////│   │
  │  └───┘    O     │         │   └─────────┘   │
  │         start   │         │  *start         │
  │                 │         │                 │
  │           * goal│         │           *goal │
  │                 │         │                 │
  └─────────────────┘         └─────────────────┘
   x, y coordinates            robot x, y (for point robot)
```

For a point robot in 2D, C-space equals workspace. For a robot with shape, obstacles "grow" in C-space by the Minkowski sum of the obstacle and the robot's shape.

### 1.2 C-Space Dimension Examples

| Robot                      | DOF | C-space Dimension |
| -------------------------- | --- | ----------------- |
| Point robot in 2D          | 2   | 2 (x, y)          |
| Rigid body in 2D           | 3   | 3 (x, y, theta)   |
| Rigid body in 3D           | 6   | 6 (x,y,z,r,p,y)   |
| 6-DOF robot arm            | 6   | 6 (joint angles)  |
| Humanoid robot (30 joints) | 30+ | 30+               |
| Two 6-DOF arms             | 12  | 12                |

**Key insight:** Planning in C-space reduces the problem to moving a point through a space with obstacles, regardless of the robot's actual geometry. The price is that C-space obstacles are complex shapes that are expensive to compute explicitly.

### 1.3 C-Space Topology

Not all C-spaces are simple Euclidean spaces:

- Rotational joints have topology S^1 (a circle): 0 and 2\*pi are the same configuration
- SO(3) (3D rotation) is not Euclidean; it requires quaternions or rotation matrices
- A planar rigid body has C-space R^2 x S^1 (a cylinder)

Ignoring topology leads to bugs: a planner might take the long way around instead of crossing the 0/2pi boundary.

---

## 2. Classical Planning Methods

### 2.1 Bug Algorithms

The simplest complete motion planners. They require no map -- only a sensor to detect the obstacle boundary and knowledge of the goal direction.

**Bug 1:**

1. Move toward the goal
2. If you hit an obstacle, circumnavigate it completely
3. Find the point on the boundary closest to the goal
4. Go to that point, then resume moving toward the goal

**Bug 2:**

1. Move toward the goal along the line from start to goal (the M-line)
2. If you hit an obstacle, follow the boundary until you hit the M-line again at a point closer to the goal
3. Resume toward the goal

```
  Bug 2 Example:

  Start ─────────────────────── M-line ───────── Goal
        ╲                                    ╱
         ╲    ┌──────────┐                  ╱
          ╲   │          │                 ╱
           ╲──┤ obstacle │────────────────╱
              │          │
              └──────────┘
```

**Completeness:** Bug algorithms are complete (they will find a path if one exists) but produce highly suboptimal paths.

### 2.2 Potential Fields

Model the robot as a particle in an artificial potential field:

- **Attractive potential** pulls toward the goal: `U_att(q) = 0.5 * k_att * ||q - q_goal||^2`
- **Repulsive potential** pushes away from obstacles: `U_rep(q) = 0.5 * k_rep * (1/d(q) - 1/d_0)^2` when `d(q) < d_0`

The robot follows the negative gradient: `F = -grad(U_att + U_rep)`

```
  Potential Field Visualization (top view):

                    Goal (minimum)
                       *
                      ╱│╲
                    ╱  │  ╲
                  ╱    │    ╲
                ╱      │      ╲
  ────────────╱────────│────────╲───────
              ╲     Obstacle    ╱
                ╲    peak     ╱
                  ╲  ╱│╲   ╱
                    ╲╱ │ ╲╱
                       │
                    repulsion
```

**Pros:** Simple, real-time, produces smooth motion.

**Cons:** Local minima! The robot can get stuck where attractive and repulsive forces balance. This is a fundamental limitation that makes potential fields incomplete.

**Mitigation:** Random walks, navigation functions (provably no local minima for sphere worlds), harmonic potential functions.

---

## 3. Sampling-Based Planners

### 3.1 Why Sampling?

Explicit C-space construction is intractable in high dimensions. Sampling-based planners avoid this by:

1. Sampling random configurations
2. Checking only those configurations for collision
3. Building a graph or tree connecting collision-free samples
4. Searching the graph for a path

They are **probabilistically complete**: the probability of finding a path (if one exists) approaches 1 as the number of samples approaches infinity. They are not optimal in general, but variants can be asymptotically optimal.

### 3.2 Rapidly-exploring Random Tree (RRT)

RRT grows a tree from the start configuration by repeatedly:

1. Sample a random configuration q_rand in C-space
2. Find the nearest node q_near in the tree
3. Extend from q_near toward q_rand by a step size delta to get q_new
4. If the path from q_near to q_new is collision-free, add q_new to the tree
5. If q_new is close to the goal, connect to the goal

```
  RRT Growth:

  Step 1:     Step 2:       Step 3:        Step 4:
  S           S             S──*           S──*
              │                │              │
              *q_new           *q_new2        *──*
                                                 │
                                                 *──── G
  S = start,  G = goal,  * = tree nodes
```

**Voronoi bias:** Because we find the nearest node, new samples tend to extend the tree into unexplored regions (regions with large Voronoi cells). This gives RRT its characteristic rapid exploration of the space.

### 3.3 RRT Python Implementation

```python
import numpy as np

class RRT:
    def __init__(self, start, goal, bounds, step_size=0.5,
                 max_iter=5000, goal_threshold=0.5):
        """
        Simple 2D RRT planner.

        Args:
            start: start configuration (2D)
            goal: goal configuration (2D)
            bounds: [[x_min, x_max], [y_min, y_max]]
            step_size: maximum extension distance
            max_iter: maximum iterations
            goal_threshold: distance to consider goal reached
        """
        self.start = np.array(start, dtype=float)
        self.goal = np.array(goal, dtype=float)
        self.bounds = np.array(bounds, dtype=float)
        self.step_size = step_size
        self.max_iter = max_iter
        self.goal_threshold = goal_threshold

        # Tree storage: nodes[i] = configuration, parents[i] = parent index
        self.nodes = [self.start.copy()]
        self.parents = [-1]

    def sample_random(self, goal_bias=0.05):
        """Sample a random configuration with goal bias."""
        if np.random.random() < goal_bias:
            return self.goal.copy()
        return np.array([
            np.random.uniform(self.bounds[0, 0], self.bounds[0, 1]),
            np.random.uniform(self.bounds[1, 0], self.bounds[1, 1])
        ])

    def nearest(self, q):
        """Find index of nearest node to q."""
        dists = [np.linalg.norm(node - q) for node in self.nodes]
        return int(np.argmin(dists))

    def steer(self, q_near, q_rand):
        """Steer from q_near toward q_rand by at most step_size."""
        direction = q_rand - q_near
        dist = np.linalg.norm(direction)
        if dist <= self.step_size:
            return q_rand.copy()
        return q_near + (direction / dist) * self.step_size

    def is_collision_free(self, q_from, q_to, obstacles):
        """
        Check if straight-line path is collision-free.
        Obstacles are circles: [(cx, cy, radius), ...]
        """
        n_checks = max(int(np.linalg.norm(q_to - q_from) / 0.1), 2)
        for i in range(n_checks + 1):
            t = i / n_checks
            q = q_from + t * (q_to - q_from)
            for ox, oy, r in obstacles:
                if np.linalg.norm(q - np.array([ox, oy])) < r:
                    return False
        return True

    def plan(self, obstacles):
        """
        Run RRT and return path (list of configurations) or None.
        """
        for iteration in range(self.max_iter):
            q_rand = self.sample_random()
            near_idx = self.nearest(q_rand)
            q_near = self.nodes[near_idx]
            q_new = self.steer(q_near, q_rand)

            if self.is_collision_free(q_near, q_new, obstacles):
                self.nodes.append(q_new)
                self.parents.append(near_idx)
                new_idx = len(self.nodes) - 1

                # Check if we reached the goal
                if np.linalg.norm(q_new - self.goal) < self.goal_threshold:
                    if self.is_collision_free(q_new, self.goal, obstacles):
                        self.nodes.append(self.goal.copy())
                        self.parents.append(new_idx)
                        return self._extract_path(len(self.nodes) - 1)

        return None  # failed to find path

    def _extract_path(self, goal_idx):
        """Trace back from goal to start."""
        path = []
        idx = goal_idx
        while idx != -1:
            path.append(self.nodes[idx])
            idx = self.parents[idx]
        path.reverse()
        return path

# Example usage
rrt = RRT(
    start=[1.0, 1.0],
    goal=[9.0, 9.0],
    bounds=np.array([[0, 10], [0, 10]]),
    step_size=0.5,
    max_iter=5000
)

obstacles = [(5.0, 5.0, 2.0), (3.0, 7.0, 1.0), (7.0, 3.0, 1.5)]
path = rrt.plan(obstacles)

if path is not None:
    print(f"Path found with {len(path)} waypoints")
    for i, wp in enumerate(path):
        print(f"  Waypoint {i}: ({wp[0]:.2f}, {wp[1]:.2f})")
else:
    print("No path found")
```

### 3.4 RRT\* (Asymptotically Optimal)

Standard RRT finds _a_ path but not the _best_ path. RRT\* adds two operations to converge toward the optimal path:

1. **Near-neighbor search:** Instead of just the nearest node, find all nodes within a radius r_n (that shrinks as the tree grows)
2. **Rewiring:** After adding q_new, check if any nearby nodes would have a shorter path through q_new. If so, rewire them.

```
  RRT* Rewiring:

  Before:                    After:
      A──────B                   A──────B
      │                          │
      │   q_new                  │   q_new
      │  ╱                       │  ╱  ╲
      C─╱                        C─╱    D  (rewired: D's parent
      │                                     changed from C to q_new
      D                                     because path is shorter)
```

RRT\* is **asymptotically optimal**: as the number of samples approaches infinity, the path converges to the true optimal path. In practice, it produces significantly better paths than RRT after sufficient iterations.

### 3.5 Probabilistic Roadmap (PRM)

PRM is a multi-query planner. Unlike RRT (which plans for a single start-goal pair), PRM builds a reusable roadmap of the free C-space:

**Learning phase:**

1. Sample N random collision-free configurations
2. For each sample, connect to its k nearest neighbors if the edge is collision-free
3. Store the resulting graph

**Query phase:**

1. Connect start and goal to the graph
2. Search the graph (A\*, Dijkstra) for the shortest path

```
  PRM Roadmap:

  ┌────────────────────────────────────┐
  │  *───*───*     ┌──────┐    *──*   │
  │  │   │   │     │ obs  │    │  │   │
  │  *───*   *─────│      │────*  *   │
  │      │         └──────┘    │  │   │
  │  *───*───*─────────────────*──*   │
  │  │       │                 │      │
  │  *───*───*─────────────────*──*   │
  │                                   │
  └────────────────────────────────────┘
  * = sampled configurations (nodes)
  ─ = collision-free connections (edges)
```

**When to use PRM vs. RRT:**

- PRM: multiple queries in the same environment (e.g., a robot arm in a fixed workcell)
- RRT: single query, dynamic environments

---

## 4. Lattice Planners

### 4.1 State Lattice

A lattice planner discretizes the C-space into a regular grid and connects grid points with motion primitives -- precomputed dynamically feasible local trajectories.

```
  State Lattice (for a car-like robot):

       ╱──*──╲       ╱──*──╲
      *    │   *     *    │   *
       ╲   │  ╱       ╲   │  ╱
        ╲──*─╱         ╲──*─╱
           │              │
       ╱──*──╲        ╱──*──╲
      *    │   *      *    │   *
       ╲   │  ╱        ╲   │  ╱
        ╲──*─╱          ╲──*─╱

  Each * is a discretized state (x, y, heading)
  Lines are motion primitives (arcs, straights, turns)
```

**Advantages:**

- Guarantees kinematic/dynamic feasibility by construction
- Systematic coverage of the state space
- Can use graph search (A\* with admissible heuristic) for optimality

**Disadvantages:**

- Resolution limited by discretization
- Exponential growth with dimension
- Motion primitive library must be carefully designed

### 4.2 Applications

Lattice planners are widely used in autonomous driving (Pivtoraiko, Knepper, Kelly at CMU) and agricultural robots. The Darpa Urban Challenge winning vehicles used variants of lattice planners.

---

## 5. Trajectory Optimization

### 5.1 From Path to Trajectory

A **path** is a geometric curve in C-space with no timing information. A **trajectory** is a path parameterized by time: q(t), with velocity and acceleration profiles. Trajectory optimization directly finds an optimal trajectory, typically smoother and better than post-processing a geometric path.

### 5.2 Problem Formulation

```
  minimize    integral of L(q(t), q_dot(t), q_ddot(t)) dt

  subject to  dynamics constraints
              collision avoidance
              joint limits
              velocity/acceleration limits
              boundary conditions: q(0) = q_start, q(T) = q_goal
```

### 5.3 CHOMP (Covariant Hamiltonian Optimization for Motion Planning)

CHOMP starts with an initial trajectory (e.g., a straight line in C-space) and iteratively improves it using gradient descent:

1. Compute the cost of the current trajectory (smoothness + obstacle cost)
2. Compute the gradient of the cost with respect to the trajectory waypoints
3. Update the trajectory: `xi_new = xi - eta * A^(-1) * grad_cost`

The matrix A^(-1) is a smoothing metric that ensures updates are smooth (not jagged).

```
  CHOMP Iteration:

  Iteration 0:        Iteration 3:        Converged:
  S─────────G         S──╲    ╱──G        S──╲      ╱──G
       │                   ╲╱                   ╲──╱
    [obstacle]          [obstacle]           [obstacle]
```

### 5.4 TrajOpt (Sequential Convex Optimization)

TrajOpt formulates collision avoidance as constraints (not costs) and uses sequential convex optimization:

1. Linearize the collision constraints around the current trajectory
2. Solve the resulting convex subproblem (QP)
3. Update the trajectory
4. Repeat until convergence

**Advantage over CHOMP:** Handles constraints (joint limits, collisions) explicitly rather than as penalty terms. Converges faster for constrained problems.

### 5.5 When to Use Trajectory Optimization

- Smooth, high-quality trajectories are needed
- The problem is highly constrained (joint limits, obstacles close to the path)
- Real-time re-planning in slowly changing environments
- Initial guess is available (from a sampling-based planner or previous solution)

**Limitation:** Trajectory optimization is local -- it converges to the nearest local minimum from the initial guess. It cannot discover fundamentally different routes. Best used in combination with a global planner.

---

## 6. Time-Optimal Planning

### 6.1 The Problem

Given a geometric path q(s) parameterized by arc length s, find the fastest timing s(t) that respects velocity and acceleration constraints:

```
  maximize    ds/dt  (move along the path as fast as possible)

  subject to  |q_dot_i| <= v_max_i      (velocity limits per joint)
              |q_ddot_i| <= a_max_i     (acceleration limits per joint)
              |tau_i| <= tau_max_i       (torque limits per joint)
```

### 6.2 Time-Optimal Path Parameterization (TOPP)

The classic approach (Bobrow, Dubowsky, Gibson 1985) reduces the problem to a 2D phase plane analysis in (s, s_dot) space. The optimal trajectory follows the maximum velocity curve and switches between maximum acceleration and maximum deceleration.

```
  Phase Plane (s, s_dot):

  s_dot
    ▲
    │        ╱╲    maximum velocity curve
    │       ╱  ╲
    │      ╱    ╲
    │     ╱      ╲──╲
    │    ╱ accel   decel ╲
    │   ╱                  ╲
    │  ╱                    ╲
    │ ╱                      ╲
    └──────────────────────────► s
    s=0                      s=L
    (start)                  (goal)
```

Modern libraries: TOPP-RA (Pham, 2018) solves this efficiently using reachability analysis and handles torque limits, friction, and other nonlinear constraints.

---

## 7. Dynamic Window Approach (DWA)

### 7.1 Overview

DWA is a local reactive planner for mobile robots. At each time step, it:

1. Computes the set of velocities (v, omega) reachable within one time step given acceleration limits (the "dynamic window")
2. Simulates short trajectories for each candidate velocity
3. Scores each trajectory based on: heading toward goal, clearance from obstacles, velocity (prefer faster)
4. Selects the best-scoring velocity

```
  Dynamic Window in Velocity Space:

  omega (angular velocity)
    ▲
    │   ┌───────────────┐
    │   │ dynamic       │
    │   │ window        │
    │   │    *best      │
    │   │               │
    │   └───────────────┘
    │          ▲
    │          │ current velocity
    └──────────┼────────────────► v (linear velocity)
               │
```

### 7.2 Scoring Function

```
  score(v, omega) = alpha * heading(v, omega)
                  + beta  * clearance(v, omega)
                  + gamma * velocity(v, omega)
```

- **heading:** Angular distance between the simulated endpoint heading and the goal direction (prefer heading toward goal)
- **clearance:** Distance to the nearest obstacle along the simulated trajectory (prefer clearance)
- **velocity:** Forward speed (prefer faster, but constrained by obstacles)

### 7.3 Strengths and Limitations

**Strengths:** Real-time (runs at 10-50 Hz), handles dynamic constraints, good for reactive obstacle avoidance.

**Limitations:** Local planner (can get stuck in U-shaped obstacles), short planning horizon, no global optimality. Must be combined with a global planner (A\* on an occupancy grid, or a topological planner).

---

## 8. Collision Checking

### 8.1 Why It Matters

Collision checking dominates the runtime of sampling-based planners. A typical RRT run performs thousands of collision checks, each involving the robot geometry against all obstacles.

### 8.2 Methods

**Bounding volume hierarchies (BVH):** Wrap objects in simple bounding volumes (spheres, axis-aligned bounding boxes, oriented bounding boxes). Test bounding volumes first; only test detailed geometry if bounding volumes overlap.

```
  BVH Tree:

            [AABB_root]
           /            \
     [AABB_left]     [AABB_right]
      /      \          /      \
  [sphere] [sphere] [sphere] [sphere]
     |        |        |        |
  triangle triangle triangle triangle
```

**GJK (Gilbert-Johnson-Keerthi):** Determines if two convex shapes overlap by searching for the origin in the Minkowski difference. Works for any convex shape.

**FCL (Flexible Collision Library):** Open-source library used in MoveIt! (ROS) that combines BVH, GJK, and broad-phase algorithms.

### 8.3 Signed Distance Fields

Precompute a 3D grid where each cell stores the distance to the nearest obstacle surface (positive outside, negative inside). Collision checking becomes a simple lookup.

```
  Signed Distance Field (2D cross-section):

  +3  +2  +1  +1  +2  +3
  +2  +1   0   0  +1  +2
  +1   0  -1  -1   0  +1
  +1   0  -1  -1   0  +1
  +2  +1   0   0  +1  +2
  +3  +2  +1  +1  +2  +3

  0 = surface, negative = inside obstacle
```

**Uses:** Trajectory optimization (CHOMP, TrajOpt use SDF gradients), real-time collision checking, grasp planning.

---

## 9. Planning Under Uncertainty

### 9.1 Sources of Uncertainty

- **Localization uncertainty:** The robot does not know its exact position
- **Map uncertainty:** The map may be incomplete or inaccurate
- **Actuation uncertainty:** The robot may not execute commands perfectly
- **Dynamic obstacles:** Other agents (people, cars) have uncertain future trajectories

### 9.2 Belief Space Planning

Instead of planning in state space, plan in **belief space** -- the space of probability distributions over states. The belief is typically a Gaussian N(mu, Sigma), and the planner must account for how the belief evolves.

```
  State Space Planning:         Belief Space Planning:

  Robot is at point x           Robot believes it is around x
       *                             ╱╲
       │                            ╱  ╲
       │                           ╱ mu ╲
       │                          ╱      ╲
       ▼                          ╲ Sigma╱
     goal                          ╲    ╱
                                    ╲  ╱
                                     ╲╱
```

The planner must choose actions that both reach the goal and reduce uncertainty (e.g., take paths that pass by landmarks for better localization).

### 9.3 Chance Constraints

Instead of requiring zero collision probability, specify a maximum acceptable probability:

```
  P(collision) <= epsilon     (e.g., epsilon = 0.01)
```

This is converted to a deterministic constraint by inflating obstacles based on the position uncertainty. For Gaussian uncertainty with covariance Sigma, the inflation depends on the Mahalanobis distance corresponding to the desired confidence level.

### 9.4 Approaches

- **Stochastic RRT:** Sample uncertainty realizations during tree growth
- **LQG-MP:** Use LQG (Linear Quadratic Gaussian) to predict future belief and evaluate collision probability along candidate paths
- **POMDP (Partially Observable Markov Decision Process):** The most general framework, but computationally intractable for continuous high-dimensional systems. Practical for discrete or low-dimensional problems.

---

## 10. Planning Pipeline for a Robot Arm

A complete planning pipeline for a 6-DOF robot arm in a pick-and-place task:

```html preview title="Planning Pipeline for a Robot Arm"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Planning Pipeline for a Robot Arm</title>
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
      --motion-total: 3360ms;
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Frontier Tech</p>
    <h1>Planning Pipeline for a Robot Arm</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-motion-planning-0-0-title 06-motion-planning-0-0-desc">
        <title id="06-motion-planning-0-0-title">Planning Pipeline for a Robot Arm</title>
        <desc id="06-motion-planning-0-0-desc">Steps diagram for 10. Planning Pipeline for a Robot Arm illustrating relationships across 1. Perception Detect objects &amp; build 3D collision scene, 2. Grasp Planning Compute target 6-DOF end-effector grasp pose, 3. IK Sol</desc>
        <defs>
          <pattern id="06-motion-planning-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-motion-planning-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-motion-planning-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-motion-planning-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-motion-planning-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-motion-planning-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="88" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="272" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="456" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="640" y="188" width="184" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="824" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="824" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="824" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="1008" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Perception">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="180" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="180" y1="128" x2="180" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="180" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="180" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="168" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="180" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Perception</text>
          <text class="dd-txt-muted" x="180" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Detect objects &amp; build 3D</text>
          <text class="dd-txt-muted" x="180" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">collision scene</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Grasp Planning">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="364" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="364" y1="128" x2="364" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="364" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="364" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="352" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="364" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Grasp Planning</text>
          <text class="dd-txt-muted" x="364" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Compute target 6-DOF</text>
          <text class="dd-txt-muted" x="364" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">end-effector grasp pose</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: IK Solver">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="548" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="548" y1="128" x2="548" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="548" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="548" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="536" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="548" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IK Solver</text>
          <text class="dd-txt-muted" x="548" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Convert target pose to joint</text>
          <text class="dd-txt-muted" x="548" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">configuration</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Motion Planner (RRT-C…">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="732" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="732" y1="128" x2="732" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="732" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="732" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="720" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="732" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Motion Planner (RRT-C…</text>
          <text class="dd-txt-muted" x="732" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Find collision-free path in</text>
          <text class="dd-txt-muted" x="732" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">C-space + shortcutting</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Trajectory Optimizati…">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="916" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="916" y1="128" x2="916" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="916" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="916" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="904" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="916" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Trajectory Optimizati…</text>
          <text class="dd-txt-muted" x="916" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Smooth path &amp; apply</text>
          <text class="dd-txt-muted" x="916" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">velocity/acceleration time…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Execution">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="1100" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="1100" y1="128" x2="1100" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1100" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="1100" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1088" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="1100" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Execution</text>
          <text class="dd-txt-muted" x="1100" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stream trajectory to joint</text>
          <text class="dd-txt-muted" x="1100" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">controllers with collision…</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

**MoveIt! (ROS)** implements this pipeline with configurable planners (OMPL for sampling-based, CHOMP/TrajOpt for optimization), collision checking (FCL), and IK solvers (KDL, IKFast, TracIK).

---

## 11. Comparison of Planning Methods

```
  ┌────────────────────┬────────────┬──────────┬────────────┬───────────┐
  │ Method             │ Completeness│ Optimal │ Dimension  │ Speed     │
  ├────────────────────┼────────────┼──────────┼────────────┼───────────┤
  │ Bug algorithms     │ Complete    │ No      │ 2D only    │ Fast      │
  │ Potential fields   │ Incomplete  │ No      │ Any        │ Very fast │
  │ A* (grid)          │ Complete    │ Yes*    │ Low (<4D)  │ Slow >4D  │
  │ RRT                │ Prob. comp. │ No      │ Any        │ Fast      │
  │ RRT*               │ Prob. comp. │ Asymp.  │ Any        │ Moderate  │
  │ PRM                │ Prob. comp. │ No      │ Any        │ Fast**    │
  │ Lattice + A*       │ Complete†   │ Yes*    │ Low-Med    │ Moderate  │
  │ CHOMP              │ Local only  │ Local   │ Any        │ Moderate  │
  │ TrajOpt            │ Local only  │ Local   │ Any        │ Moderate  │
  │ DWA                │ Local only  │ No      │ Low        │ Very fast │
  └────────────────────┴────────────┴──────────┴────────────┴───────────┘

  * Within the discretization resolution
  ** After roadmap construction (query phase is fast)
  † Within the lattice resolution
```

---

## 12. Practical Tips

### 12.1 Planner Selection

- **Known static environment, single query:** RRT-Connect (bidirectional RRT)
- **Known static environment, many queries:** PRM
- **Smooth trajectories needed:** RRT + trajectory optimization
- **Real-time reactive avoidance:** DWA or potential fields + global planner
- **Autonomous driving:** Lattice planner or sampling-based + trajectory optimization
- **High-DOF arms:** RRT-Connect (OMPL) + TOPP-RA

### 12.2 Common Pitfalls

- **Narrow passages:** Sampling-based planners struggle when the free space has narrow passages. Solutions: bridge test sampling, Gaussian sampling near obstacles, or retraction-based sampling.
- **Goal bias too high:** Setting goal bias too high in RRT causes the tree to grow toward the goal and miss exploring around obstacles. Typical value: 5-10%.
- **Step size:** Too large causes missed collisions; too small causes slow exploration. Adaptive step sizes help.
- **Post-processing:** Always smooth and shortcut RRT paths. Raw RRT paths are jagged and suboptimal.

---

## Interview Questions

**Q1: What is configuration space and why is it useful for motion planning?**

Configuration space (C-space) maps every possible robot configuration to a single point. Obstacles in workspace become C-space obstacles. Planning in C-space reduces the problem to finding a path for a point, regardless of robot geometry. For a 6-DOF arm, C-space is 6-dimensional with each axis representing a joint angle.

**Q2: Explain the fundamental limitation of potential field methods.**

Potential fields can have local minima where attractive and repulsive forces cancel out. The robot gets stuck and cannot reach the goal even though a path exists. This makes the method incomplete. Navigation functions can eliminate local minima for specific obstacle shapes, but the general problem remains.

**Q3: Describe the RRT algorithm. Why does it explore the space rapidly?**

RRT grows a tree by sampling random configurations, finding the nearest tree node, and extending toward the sample. It explores rapidly due to Voronoi bias: nodes in sparsely explored regions have large Voronoi cells, making them more likely to be selected as the nearest node. This naturally drives exploration toward unexplored areas.

**Q4: What is the difference between RRT and RRT\*?**

RRT finds any feasible path. RRT* adds two operations: (1) near-neighbor search to find potentially better parent nodes for new nodes, and (2) rewiring to update the tree when a shorter path through the new node is discovered. RRT* is asymptotically optimal -- the path converges to the true optimum as samples increase. The cost is slower per-iteration computation.

**Q5: Compare PRM and RRT. When would you use each?**

PRM builds a reusable roadmap (graph) of the free space during a learning phase, then answers queries quickly by connecting start/goal to the graph. RRT builds a single-use tree for one start-goal pair. Use PRM when you have many queries in the same environment (e.g., manufacturing workcell). Use RRT when the environment changes frequently or you need a single path quickly.

**Q6: What is trajectory optimization and how does CHOMP work?**

Trajectory optimization directly optimizes a trajectory (path + timing) to minimize a cost function (smoothness + obstacle avoidance) subject to constraints. CHOMP starts with an initial trajectory (e.g., straight line), computes the gradient of the cost, and iteratively updates the trajectory using a covariant gradient descent that ensures smooth updates. It converges to a local optimum.

**Q7: Explain the Dynamic Window Approach. What are its limitations?**

DWA is a local reactive planner that selects the best velocity command by: (1) computing reachable velocities within one time step (the dynamic window), (2) simulating short trajectories for each candidate, (3) scoring based on heading, clearance, and speed. Limitations: it is purely local (no global optimality), has a short planning horizon, and can get stuck in U-shaped obstacles or dead ends.

**Q8: How does collision checking work in practice? Why is it a bottleneck?**

Collision checking tests whether a robot configuration or a path segment intersects any obstacle. It uses bounding volume hierarchies (test simple shapes first, then detailed geometry) and algorithms like GJK for convex shapes. It is a bottleneck because sampling-based planners call it thousands of times, and each call involves geometric intersection tests for the full robot against all obstacles.

**Q9: What is the significance of C-space topology? Give an example.**

C-space topology determines how distances and paths work. For rotational joints, the topology is S^1 (a circle), meaning angles 0 and 2\*pi are identical. A planner unaware of this topology might compute a 350-degree rotation instead of a 10-degree rotation in the opposite direction. Similarly, SO(3) is not Euclidean, requiring proper distance metrics (e.g., quaternion distance).

**Q10: Explain planning under uncertainty. What is belief space planning?**

Real robots have uncertain positions, imperfect maps, and noisy actuation. Planning under uncertainty accounts for this by planning in belief space -- the space of probability distributions over states rather than individual states. The planner must choose actions that reach the goal while managing uncertainty, sometimes preferring longer paths that pass by informative landmarks for better localization.

**Q11: What is time-optimal path parameterization (TOPP)?**

Given a geometric path, TOPP finds the fastest timing profile that respects velocity, acceleration, and torque limits. It reduces to a 2D phase plane analysis in (path parameter s, speed s_dot). The optimal solution follows the maximum velocity curve and switches between maximum acceleration and deceleration. TOPP-RA is the modern efficient algorithm for this.

**Q12: How would you handle narrow passages in sampling-based planning?**

Narrow passages have very small volumes in C-space, making random sampling unlikely to find configurations inside them. Solutions: (1) Bridge test -- sample pairs of points in collision and check if the midpoint is free. (2) Gaussian sampling -- sample near obstacle surfaces. (3) Retraction -- project random samples onto the medial axis of free space. (4) Increase sampling density adaptively in difficult regions.

**Q13: Describe a complete motion planning pipeline for a robot arm performing pick-and-place.**

(1) Perceive the scene and build a collision model. (2) Compute a grasp pose for the target object. (3) Solve inverse kinematics to convert the grasp pose to joint angles. (4) Use a sampling-based planner (RRT-Connect) to find a collision-free path from current to grasp configuration. (5) Smooth the path with shortcutting and trajectory optimization. (6) Apply time-optimal parameterization (TOPP-RA). (7) Execute with real-time collision monitoring.

**Q14: What is a lattice planner and why is it useful for autonomous vehicles?**

A lattice planner discretizes the state space into a regular grid and connects states with precomputed motion primitives (arcs, lane changes, turns). Graph search (A\*) finds the optimal path through the lattice. It is useful for vehicles because: motion primitives guarantee kinematic feasibility, the lattice structure enables efficient search, and the precomputed primitives capture vehicle dynamics accurately.

**Q15: Compare local and global planning. Why are both needed?**

Global planners (RRT, PRM, A\*) find paths considering the entire environment but are too slow for real-time replanning. Local planners (DWA, potential fields) react quickly to immediate obstacles but can get stuck in local traps. A typical architecture uses a global planner to compute a coarse path and a local planner for real-time execution and obstacle avoidance, re-invoking the global planner when the local planner fails.
