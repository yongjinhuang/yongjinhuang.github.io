# Design an E-Learning Platform (Coursera / Udemy / Khan Academy)

An e-learning platform enables instructors to create and publish courses with video lectures, quizzes, and assignments, while learners discover, enroll in, and progress through structured educational content. The system must deliver low-latency video globally, track granular learning progress, support diverse assessment types, and issue verifiable certificates upon completion.

## Table of Contents

1. [Requirements Clarification](#requirements-clarification)
2. [API Design](#api-design)
3. [Data Model](#data-model)
4. [High-Level Architecture](#high-level-architecture)
5. [Deep Dive: Video Content Pipeline](#deep-dive-video-content-pipeline)
6. [Deep Dive: Progress Tracking](#deep-dive-progress-tracking)
7. [Deep Dive: Quiz & Assessment Engine](#deep-dive-quiz--assessment-engine)
8. [Deep Dive: Certificate Generation](#deep-dive-certificate-generation)
9. [Deep Dive: Course Discovery](#deep-dive-course-discovery)
10. [Deep Dive: Live Classes](#deep-dive-live-classes)
11. [Deep Dive: Instructor Analytics](#deep-dive-instructor-analytics)
12. [Deep Dive: Offline Access](#deep-dive-offline-access)
13. [Scaling Strategy](#scaling-strategy)
14. [Deployment Architecture](#deployment-architecture)
15. [Common Interview Follow-ups](#common-interview-follow-ups)
16. [Summary](#summary)

---

## Requirements Clarification

### Clarifying Questions to Ask

- What types of content do instructors upload? (video, documents, code exercises, interactive labs)
- Do we need real-time live classes or only pre-recorded content?
- What assessment types are required? (MCQ, coding exercises, peer-reviewed essays, timed exams)
- Do we need offline access for mobile learners?
- How are instructors compensated? (revenue share, subscription model, per-course purchase)
- Do we issue verifiable certificates? Accredited degrees?
- What is the geographic distribution of learners? Do we need multi-language subtitles?
- Are there regulatory requirements (FERPA, GDPR, accessibility WCAG)?

### Functional Requirements

| #   | Requirement           | Description                                                                                    |
| --- | --------------------- | ---------------------------------------------------------------------------------------------- |
| 1   | Course Creation       | Instructors create courses with sections, lessons (video/text/code), pricing, and metadata     |
| 2   | Video Delivery        | Upload, transcode, and stream video lectures with adaptive bitrate and subtitle support        |
| 3   | Progress Tracking     | Track video watch position, lesson completion, section completion, and overall course progress |
| 4   | Quizzes & Assignments | Support MCQ, coding exercises, essay submissions with auto and manual grading                  |
| 5   | Certificates          | Generate verifiable completion certificates with unique codes                                  |
| 6   | Enrollment            | Browse, purchase/enroll, and manage course enrollments with payment processing                 |
| 7   | Reviews & Ratings     | Learners rate and review courses; aggregate ratings displayed on course pages                  |
| 8   | Instructor Dashboard  | Revenue analytics, engagement metrics, student progress overview, Q&A management               |
| 9   | Search & Discovery    | Full-text search, category browsing, personalized recommendations                              |
| 10  | Discussion Forums     | Per-course Q&A threads, upvoting, instructor responses                                         |
| 11  | Live Classes          | Scheduled live video sessions with chat, screen sharing, and recording                         |
| 12  | Notifications         | Enrollment confirmation, new content alerts, deadline reminders, certificate issued            |

### Non-Functional Requirements

| #   | Requirement              | Target                                                         |
| --- | ------------------------ | -------------------------------------------------------------- |
| 1   | Video start latency      | < 2 seconds globally (p95)                                     |
| 2   | Video rebuffer ratio     | < 0.5% of playback time                                        |
| 3   | API response latency     | < 200ms (p95) for reads, < 500ms for writes                    |
| 4   | Availability             | 99.95% (< 4.4 hours downtime/year)                             |
| 5   | Progress sync latency    | < 5 seconds (eventual consistency acceptable)                  |
| 6   | Search latency           | < 150ms (p95)                                                  |
| 7   | Concurrent video streams | 2M simultaneous viewers at peak                                |
| 8   | Offline content          | Download and view without network; sync on reconnect           |
| 9   | Accessibility            | WCAG 2.1 AA compliance (captions, screen reader, keyboard nav) |
| 10  | Data durability          | Zero loss of enrollment, progress, or payment data             |

### Scale Estimation

```
Users:
  Registered learners:           100M
  Monthly active learners:       20M
  Daily active learners:         5M
  Registered instructors:        500K
  Active instructors (monthly):  100K

Content:
  Total courses:                 500K
  Total video hours:             5M hours of content
  New courses/day:               500
  New video uploads/day:         10,000 lectures (~50,000 hours/month)

Engagement:
  Video views/day:               50M video play events
  Concurrent streams (peak):     2M simultaneous
  Enrollments/day:               1M
  Quiz submissions/day:          10M
  Certificate issuances/day:     200K
  Reviews submitted/day:         100K

Payments:
  Transactions/day:              500K purchases
  Revenue/day:                   ~$5M (avg $10/transaction)
```

### Back-of-Envelope Calculations

**Video Storage:**

```
Existing library:      5M hours × 3 resolutions × avg 1.5 GB/hr = 22.5 PB
New uploads/month:     50,000 hrs × 3 resolutions × 1.5 GB/hr = 225 TB/month
Annual growth:         ~2.7 PB/year
Subtitle storage:      5M hours × 2 languages avg × 50 KB = 500 GB (negligible)
```

**Video Bandwidth:**

```
Concurrent streams:    2M peak
Average bitrate:       3 Mbps (720p adaptive)
Peak bandwidth:        2M × 3 Mbps = 6 Tbps
Daily egress:          50M plays × 15 min avg × 3 Mbps = 337 PB/month
CDN cost estimate:     ~$0.02/GB = ~$6.7M/month at scale
```

**API Throughput:**

```
Read QPS (catalog/progress):    50M views/day / 86400 = ~580 QPS avg, 3K peak
Write QPS (progress updates):   50M views × 5 progress pings/view = 250M/day
                                = ~2,900 writes/sec avg, ~15K peak
Enrollment writes:              1M/day = ~12/sec avg, ~100/sec peak
Quiz submissions:               10M/day = ~116/sec avg, ~600/sec peak
```

**Database Storage:**

```
Enrollment records:    100M users × 5 courses avg × 500 bytes = 250 GB
Progress records:      100M users × 5 courses × 20 lessons × 200 bytes = 2 TB
Quiz attempts:         10M/day × 365 × 2 KB = 7.3 TB/year
Reviews:               100K/day × 365 × 1 KB = 36.5 GB/year
Certificates:          200K/day × 365 × 1 KB = 73 GB/year
```

---

## API Design

### Course Management

```
POST /v1/courses
Authorization: Bearer <instructor_token>

Request:
{
  "title": "Machine Learning Fundamentals",
  "subtitle": "From linear regression to deep neural networks",
  "description": "A comprehensive introduction to ML...",
  "category_id": "cat_data_science",
  "subcategory_id": "subcat_ml",
  "tags": ["machine-learning", "python", "tensorflow"],
  "language": "en",
  "level": "intermediate",
  "pricing": {
    "type": "paid",
    "price_cents": 4999,
    "currency": "USD"
  },
  "requirements": ["Basic Python", "Linear Algebra"],
  "learning_objectives": [
    "Build and train neural networks",
    "Evaluate model performance",
    "Deploy ML models to production"
  ],
  "thumbnail_url": "https://cdn.example.com/uploads/thumb_abc.jpg"
}

Response 201:
{
  "course_id": "crs_ml_fund_001",
  "instructor_id": "inst_prof_smith",
  "status": "draft",
  "created_at": "2026-03-01T10:00:00Z",
  "edit_url": "/instructor/courses/crs_ml_fund_001/edit"
}
```

### Section & Lesson Management

```
POST /v1/courses/{course_id}/sections
Authorization: Bearer <instructor_token>

Request:
{
  "title": "Neural Networks Basics",
  "description": "Introduction to neural network architecture",
  "order": 3
}

Response 201:
{
  "section_id": "sec_nn_basics",
  "course_id": "crs_ml_fund_001",
  "order": 3,
  "lesson_count": 0
}
```

```
POST /v1/courses/{course_id}/sections/{section_id}/lessons
Authorization: Bearer <instructor_token>

Request:
{
  "title": "Backpropagation Explained",
  "type": "video",
  "order": 2,
  "is_preview": false,
  "video_upload_id": "upload_vid_xyz789",
  "resources": [
    {
      "title": "Lecture Slides",
      "type": "pdf",
      "url": "https://cdn.example.com/resources/slides_backprop.pdf"
    }
  ]
}

Response 201:
{
  "lesson_id": "les_backprop_01",
  "section_id": "sec_nn_basics",
  "type": "video",
  "duration_seconds": 1245,
  "video_status": "transcoding",
  "order": 2
}
```

### Enrollment

```
POST /v1/enrollments
Authorization: Bearer <learner_token>

Request:
{
  "course_id": "crs_ml_fund_001",
  "payment_method_id": "pm_stripe_abc",
  "coupon_code": "LEARN2026",
  "idempotency_key": "idem_enroll_usr123_crs_ml_fund_001"
}

Response 201:
{
  "enrollment_id": "enr_abc123",
  "course_id": "crs_ml_fund_001",
  "learner_id": "usr_learner_456",
  "status": "active",
  "payment": {
    "amount_cents": 3999,
    "currency": "USD",
    "discount_applied": 1000,
    "transaction_id": "txn_stripe_xyz"
  },
  "enrolled_at": "2026-03-01T12:00:00Z",
  "access_expires_at": null
}
```

### Progress Tracking

```
PUT /v1/progress/{enrollment_id}/lessons/{lesson_id}
Authorization: Bearer <learner_token>

Request:
{
  "video_position_seconds": 742,
  "total_duration_seconds": 1245,
  "completed": false,
  "playback_speed": 1.5,
  "timestamp": "2026-03-01T14:30:00Z"
}

Response 200:
{
  "lesson_id": "les_backprop_01",
  "video_position_seconds": 742,
  "completion_percentage": 59.6,
  "completed": false,
  "section_progress": {
    "section_id": "sec_nn_basics",
    "completed_lessons": 1,
    "total_lessons": 5,
    "percentage": 20.0
  },
  "course_progress": {
    "completed_lessons": 8,
    "total_lessons": 42,
    "percentage": 19.0
  }
}
```

```
GET /v1/progress/{enrollment_id}
Authorization: Bearer <learner_token>

Response 200:
{
  "enrollment_id": "enr_abc123",
  "course_id": "crs_ml_fund_001",
  "overall_percentage": 19.0,
  "completed_lessons": 8,
  "total_lessons": 42,
  "total_watch_time_seconds": 18540,
  "current_streak_days": 5,
  "last_accessed_lesson": "les_backprop_01",
  "last_accessed_at": "2026-03-01T14:30:00Z",
  "sections": [
    {
      "section_id": "sec_intro",
      "title": "Introduction",
      "completed": true,
      "lessons": [
        {
          "lesson_id": "les_welcome",
          "title": "Welcome to the Course",
          "type": "video",
          "completed": true,
          "video_position_seconds": 300,
          "duration_seconds": 300
        }
      ]
    }
  ]
}
```

### Quiz Submission

```
POST /v1/quizzes/{quiz_id}/attempts
Authorization: Bearer <learner_token>

Request:
{
  "enrollment_id": "enr_abc123",
  "answers": [
    {
      "question_id": "q_001",
      "type": "mcq",
      "selected_option_ids": ["opt_b"]
    },
    {
      "question_id": "q_002",
      "type": "code",
      "code": "def sigmoid(x):\n    return 1 / (1 + math.exp(-x))",
      "language": "python"
    },
    {
      "question_id": "q_003",
      "type": "short_answer",
      "text": "Gradient descent minimizes the loss function by iteratively..."
    }
  ],
  "time_spent_seconds": 1800,
  "idempotency_key": "idem_quiz_attempt_usr123_q01_003"
}

Response 201:
{
  "attempt_id": "att_xyz789",
  "quiz_id": "quiz_nn_basics",
  "status": "graded",
  "score": 85.0,
  "passing_score": 70.0,
  "passed": true,
  "results": [
    {
      "question_id": "q_001",
      "correct": true,
      "points_earned": 10,
      "points_possible": 10,
      "explanation": "Option B is correct because..."
    },
    {
      "question_id": "q_002",
      "correct": true,
      "points_earned": 25,
      "points_possible": 25,
      "test_results": {
        "passed": 5,
        "failed": 0,
        "total": 5
      }
    },
    {
      "question_id": "q_003",
      "status": "pending_review",
      "points_earned": null,
      "points_possible": 15,
      "grading_eta_hours": 48
    }
  ],
  "attempt_number": 1,
  "max_attempts": 3,
  "submitted_at": "2026-03-01T15:00:00Z"
}
```

### Certificate Issuance

```
GET /v1/certificates/{certificate_id}

Response 200:
{
  "certificate_id": "cert_abc123",
  "verification_code": "VXKM-9F2A-PQ7L",
  "verification_url": "https://learn.example.com/verify/VXKM-9F2A-PQ7L",
  "learner_name": "Jane Smith",
  "course_title": "Machine Learning Fundamentals",
  "instructor_name": "Prof. John Smith",
  "issue_date": "2026-03-01",
  "completion_hours": 42,
  "final_grade": 92.5,
  "pdf_url": "https://cdn.example.com/certs/cert_abc123.pdf",
  "image_url": "https://cdn.example.com/certs/cert_abc123.png",
  "linkedin_share_url": "https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&...",
  "blockchain_tx_hash": "0xabc123..."
}
```

### Reviews

```
POST /v1/courses/{course_id}/reviews
Authorization: Bearer <learner_token>

Request:
{
  "enrollment_id": "enr_abc123",
  "rating": 5,
  "title": "Excellent course for ML beginners",
  "body": "Professor Smith explains complex concepts clearly...",
  "completed_percentage_at_review": 100
}

Response 201:
{
  "review_id": "rev_abc123",
  "course_id": "crs_ml_fund_001",
  "status": "published",
  "helpful_count": 0,
  "created_at": "2026-03-01T16:00:00Z"
}
```

---

## Data Model

### Core Schema

```sql
CREATE TABLE instructors (
    instructor_id       VARCHAR(36) PRIMARY KEY,
    user_id             VARCHAR(36) NOT NULL REFERENCES users(user_id),
    display_name        VARCHAR(200) NOT NULL,
    bio                 TEXT,
    profile_image_url   VARCHAR(500),
    expertise_areas     JSONB,
    payout_account_id   VARCHAR(100),
    verified            BOOLEAN DEFAULT FALSE,
    total_students      INTEGER DEFAULT 0,
    total_courses       INTEGER DEFAULT 0,
    average_rating      DECIMAL(3,2) DEFAULT 0.00,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE courses (
    course_id           VARCHAR(36) PRIMARY KEY,
    instructor_id       VARCHAR(36) NOT NULL REFERENCES instructors(instructor_id),
    title               VARCHAR(300) NOT NULL,
    subtitle            VARCHAR(500),
    description         TEXT,
    category_id         VARCHAR(36) NOT NULL,
    subcategory_id      VARCHAR(36),
    language            VARCHAR(10) NOT NULL DEFAULT 'en',
    level               VARCHAR(20) NOT NULL CHECK (level IN ('beginner','intermediate','advanced')),
    status              VARCHAR(20) NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft','in_review','published','archived')),
    price_cents         INTEGER NOT NULL DEFAULT 0,
    currency            VARCHAR(3) NOT NULL DEFAULT 'USD',
    thumbnail_url       VARCHAR(500),
    promo_video_url     VARCHAR(500),
    total_duration_sec  INTEGER DEFAULT 0,
    total_lessons       INTEGER DEFAULT 0,
    total_enrollments   INTEGER DEFAULT 0,
    average_rating      DECIMAL(3,2) DEFAULT 0.00,
    total_reviews       INTEGER DEFAULT 0,
    requirements        JSONB,
    learning_objectives JSONB,
    tags                TEXT[],
    published_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_courses_category ON courses(category_id, status);
CREATE INDEX idx_courses_instructor ON courses(instructor_id);
CREATE INDEX idx_courses_published ON courses(published_at) WHERE status = 'published';

CREATE TABLE sections (
    section_id          VARCHAR(36) PRIMARY KEY,
    course_id           VARCHAR(36) NOT NULL REFERENCES courses(course_id),
    title               VARCHAR(300) NOT NULL,
    description         TEXT,
    order_index         INTEGER NOT NULL,
    total_duration_sec  INTEGER DEFAULT 0,
    lesson_count        INTEGER DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(course_id, order_index)
);

CREATE TABLE lessons (
    lesson_id           VARCHAR(36) PRIMARY KEY,
    section_id          VARCHAR(36) NOT NULL REFERENCES sections(section_id),
    course_id           VARCHAR(36) NOT NULL REFERENCES courses(course_id),
    title               VARCHAR(300) NOT NULL,
    type                VARCHAR(20) NOT NULL
                        CHECK (type IN ('video','article','quiz','coding_exercise','assignment')),
    order_index         INTEGER NOT NULL,
    is_preview          BOOLEAN DEFAULT FALSE,
    duration_seconds    INTEGER,
    video_asset_id      VARCHAR(36),
    article_content     TEXT,
    quiz_id             VARCHAR(36),
    resources           JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(section_id, order_index)
);
CREATE INDEX idx_lessons_course ON lessons(course_id);

CREATE TABLE video_assets (
    asset_id            VARCHAR(36) PRIMARY KEY,
    lesson_id           VARCHAR(36) REFERENCES lessons(lesson_id),
    original_filename   VARCHAR(500),
    original_size_bytes BIGINT,
    duration_seconds    INTEGER,
    status              VARCHAR(20) NOT NULL DEFAULT 'uploading'
                        CHECK (status IN ('uploading','transcoding','ready','failed')),
    storage_path        VARCHAR(500),
    hls_manifest_url    VARCHAR(500),
    dash_manifest_url   VARCHAR(500),
    renditions          JSONB,        -- [{resolution, bitrate, codec, url}]
    drm_key_id          VARCHAR(100),
    thumbnail_urls      JSONB,
    subtitles           JSONB,        -- [{language, url, auto_generated}]
    uploaded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    transcoded_at       TIMESTAMPTZ
);

CREATE TABLE enrollments (
    enrollment_id       VARCHAR(36) PRIMARY KEY,
    learner_id          VARCHAR(36) NOT NULL,
    course_id           VARCHAR(36) NOT NULL REFERENCES courses(course_id),
    status              VARCHAR(20) NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active','completed','refunded','expired')),
    payment_id          VARCHAR(36),
    price_paid_cents    INTEGER NOT NULL DEFAULT 0,
    currency            VARCHAR(3) NOT NULL DEFAULT 'USD',
    coupon_code         VARCHAR(50),
    progress_percentage DECIMAL(5,2) DEFAULT 0.00,
    enrolled_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ,
    last_accessed_at    TIMESTAMPTZ,
    access_expires_at   TIMESTAMPTZ,
    UNIQUE(learner_id, course_id)
);
CREATE INDEX idx_enrollments_learner ON enrollments(learner_id, status);
CREATE INDEX idx_enrollments_course ON enrollments(course_id);

CREATE TABLE lesson_progress (
    progress_id         VARCHAR(36) PRIMARY KEY,
    enrollment_id       VARCHAR(36) NOT NULL REFERENCES enrollments(enrollment_id),
    lesson_id           VARCHAR(36) NOT NULL REFERENCES lessons(lesson_id),
    video_position_sec  INTEGER DEFAULT 0,
    completed           BOOLEAN DEFAULT FALSE,
    completed_at        TIMESTAMPTZ,
    time_spent_seconds  INTEGER DEFAULT 0,
    playback_speed      DECIMAL(3,2) DEFAULT 1.00,
    last_accessed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(enrollment_id, lesson_id)
);
CREATE INDEX idx_progress_enrollment ON lesson_progress(enrollment_id);

CREATE TABLE quizzes (
    quiz_id             VARCHAR(36) PRIMARY KEY,
    course_id           VARCHAR(36) NOT NULL REFERENCES courses(course_id),
    lesson_id           VARCHAR(36) REFERENCES lessons(lesson_id),
    title               VARCHAR(300) NOT NULL,
    description         TEXT,
    passing_score       DECIMAL(5,2) NOT NULL DEFAULT 70.00,
    max_attempts        INTEGER DEFAULT 3,
    time_limit_seconds  INTEGER,
    shuffle_questions   BOOLEAN DEFAULT FALSE,
    shuffle_options     BOOLEAN DEFAULT FALSE,
    show_correct_after  BOOLEAN DEFAULT TRUE,
    question_count      INTEGER DEFAULT 0,
    total_points        DECIMAL(7,2) DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE quiz_questions (
    question_id         VARCHAR(36) PRIMARY KEY,
    quiz_id             VARCHAR(36) NOT NULL REFERENCES quizzes(quiz_id),
    type                VARCHAR(20) NOT NULL
                        CHECK (type IN ('mcq','multi_select','true_false','short_answer',
                                        'code','essay','fill_blank')),
    prompt              TEXT NOT NULL,
    options             JSONB,        -- [{id, text, is_correct}] for MCQ
    correct_answer      TEXT,         -- for short_answer / fill_blank
    code_template       TEXT,         -- starter code for coding questions
    test_cases          JSONB,        -- [{input, expected_output, hidden}]
    points              DECIMAL(5,2) NOT NULL DEFAULT 10.00,
    explanation         TEXT,
    order_index         INTEGER NOT NULL,
    tags                TEXT[],
    difficulty          VARCHAR(10) CHECK (difficulty IN ('easy','medium','hard'))
);
CREATE INDEX idx_questions_quiz ON quiz_questions(quiz_id);

CREATE TABLE quiz_attempts (
    attempt_id          VARCHAR(36) PRIMARY KEY,
    quiz_id             VARCHAR(36) NOT NULL REFERENCES quizzes(quiz_id),
    enrollment_id       VARCHAR(36) NOT NULL REFERENCES enrollments(enrollment_id),
    learner_id          VARCHAR(36) NOT NULL,
    attempt_number      INTEGER NOT NULL,
    status              VARCHAR(20) NOT NULL DEFAULT 'in_progress'
                        CHECK (status IN ('in_progress','submitted','graded','expired')),
    answers             JSONB NOT NULL,
    score               DECIMAL(5,2),
    max_score           DECIMAL(5,2),
    passed              BOOLEAN,
    graded_results      JSONB,
    time_spent_seconds  INTEGER,
    started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    submitted_at        TIMESTAMPTZ,
    graded_at           TIMESTAMPTZ
);
CREATE INDEX idx_attempts_quiz_learner ON quiz_attempts(quiz_id, learner_id);
CREATE INDEX idx_attempts_enrollment ON quiz_attempts(enrollment_id);

CREATE TABLE certificates (
    certificate_id      VARCHAR(36) PRIMARY KEY,
    enrollment_id       VARCHAR(36) NOT NULL REFERENCES enrollments(enrollment_id),
    learner_id          VARCHAR(36) NOT NULL,
    course_id           VARCHAR(36) NOT NULL REFERENCES courses(course_id),
    instructor_id       VARCHAR(36) NOT NULL,
    verification_code   VARCHAR(20) NOT NULL UNIQUE,
    learner_name        VARCHAR(200) NOT NULL,
    course_title        VARCHAR(300) NOT NULL,
    instructor_name     VARCHAR(200) NOT NULL,
    final_grade         DECIMAL(5,2),
    completion_hours    INTEGER,
    pdf_url             VARCHAR(500),
    image_url           VARCHAR(500),
    blockchain_tx_hash  VARCHAR(100),
    issued_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_certificates_learner ON certificates(learner_id);
CREATE INDEX idx_certificates_verification ON certificates(verification_code);

CREATE TABLE reviews (
    review_id           VARCHAR(36) PRIMARY KEY,
    course_id           VARCHAR(36) NOT NULL REFERENCES courses(course_id),
    learner_id          VARCHAR(36) NOT NULL,
    enrollment_id       VARCHAR(36) NOT NULL REFERENCES enrollments(enrollment_id),
    rating              SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title               VARCHAR(300),
    body                TEXT,
    completed_pct       DECIMAL(5,2),
    helpful_count       INTEGER DEFAULT 0,
    status              VARCHAR(20) DEFAULT 'published'
                        CHECK (status IN ('published','hidden','flagged')),
    instructor_reply    TEXT,
    replied_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(enrollment_id)
);
CREATE INDEX idx_reviews_course ON reviews(course_id, status);
```

### Entity Relationship Diagram

```html preview title="Entity Relationship Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Entity Relationship Diagram</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Data Model · Interviews</p>
    <h1>Entity Relationship Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 956" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-elearning-platform-0-0-title 43-elearning-platform-0-0-desc">
        <title id="43-elearning-platform-0-0-title">Entity Relationship Diagram</title>
        <desc id="43-elearning-platform-0-0-desc">Data Model diagram for Entity Relationship Diagram illustrating relationships across INSTRUCTORS, COURSES, SECTIONS, REVIEWS and 8 related components.</desc>
        <defs>
          <pattern id="43-elearning-platform-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-elearning-platform-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-elearning-platform-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-elearning-platform-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-elearning-platform-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-elearning-platform-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 344,108 V 120 Q 344,128 352,128 H 456 Q 464,128 464,136 V 204" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 423,264 V 276 Q 423,284 415,284 H 240 Q 232,284 232,292 V 392" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,264 V 292 Q 468,300 460,300 H 442 Q 434,300 434,308 V 392" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 236,452 V 468 Q 236,472 232,472 H 232 Q 228,472 228,476 V 548" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 202,608 V 620 Q 202,628 210,628 H 340 Q 348,628 348,636 V 688" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 262,608 V 636 Q 262,644 270,644 H 342 a 6,6 0 0,1 12,0 H 568 Q 576,644 576,652 V 688" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 546,108 V 136 Q 546,144 554,144 H 804 Q 812,144 812,152 V 308 Q 812,316 804,316 H 734 Q 726,316 726,324 V 392" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 606,108 V 152 Q 606,160 614,160 H 820 Q 828,160 828,168 V 324 Q 828,332 820,332 H 732 a 6,6 0 0,0 -12,0 H 502 Q 494,332 494,340 V 392" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 513,264 V 340 Q 513,348 521,348 H 658 Q 666,348 666,356 V 392" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 670,452 V 480 Q 670,488 662,488 H 468 Q 460,488 460,496 V 548" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 730,452 V 496 Q 730,504 722,504 H 704 Q 696,504 696,512 V 548" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 340,748 V 760 Q 340,768 348,768 H 464 Q 472,768 472,776 V 812" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <rect class="dd-mask" x="372" y="135" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="404" y="144" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· TEACHES</text>
        <rect class="dd-mask" x="294" y="265" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="328" y="274" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONTAINS</text>
        <rect class="dd-mask" x="442" y="340" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="476" y="349" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RECEIVES</text>
        <rect class="dd-mask" x="236" y="504" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="270" y="513" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONTAINS</text>
        <rect class="dd-mask" x="255" y="635" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="275" y="644" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· HAS</text>
        <rect class="dd-mask" x="387" y="625" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="419" y="634" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· STREAMS</text>
        <rect class="dd-mask" x="647" y="125" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="679" y="134" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ENROLLS</text>
        <rect class="dd-mask" x="633" y="313" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="661" y="322" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· WRITES</text>
        <rect class="dd-mask" x="570" y="329" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="590" y="338" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· HAS</text>
        <rect class="dd-mask" x="537" y="469" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="565" y="478" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· TRACKS</text>
        <rect class="dd-mask" x="738" y="472" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="764" y="481" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· EARNS</text>
        <rect class="dd-mask" x="374" y="775" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="406" y="784" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RECORDS</text>
        <rect class="dd-mask" x="248" y="48" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="48" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="92" x2="440" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">INSTRUCTORS</text>
        <rect class="dd-mask" x="368" y="204" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="368" y="204" width="192" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="248" x2="560" y2="248" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="380" y="219" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="380" y="238" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">COURSES</text>
        <rect class="dd-mask" x="136" y="392" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="136" y="392" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="136" y1="436" x2="328" y2="436" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="148" y="407" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="148" y="426" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">SECTIONS</text>
        <rect class="dd-mask" x="368" y="392" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="392" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="436" x2="560" y2="436" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="407" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="426" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">REVIEWS</text>
        <rect class="dd-mask" x="136" y="548" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="136" y="548" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="136" y1="592" x2="328" y2="592" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="148" y="563" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="148" y="582" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">LESSONS</text>
        <rect class="dd-mask" x="248" y="688" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="688" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="732" x2="440" y2="732" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="703" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="722" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">QUIZZES</text>
        <rect class="dd-mask" x="480" y="688" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="688" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="732" x2="672" y2="732" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="703" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="722" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">VIDEO_ASSETS</text>
        <rect class="dd-mask" x="480" y="48" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="48" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="92" x2="672" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">USERS</text>
        <rect class="dd-mask" x="600" y="392" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="600" y="392" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="600" y1="436" x2="792" y2="436" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="612" y="407" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="612" y="426" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">ENROLLMENTS</text>
        <rect class="dd-mask" x="368" y="548" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="548" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="592" x2="560" y2="592" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="563" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="582" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">LESSON_PROGRESS</text>
        <rect class="dd-mask" x="600" y="548" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="600" y="548" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="600" y1="592" x2="792" y2="592" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="612" y="563" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="612" y="582" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">CERTIFICATES</text>
        <rect class="dd-mask" x="368" y="812" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="812" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="856" x2="560" y2="856" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="827" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="846" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">QUIZ_ATTEMPTS</text>
        <line class="dd-rule" x1="40" y1="904" x2="920" y2="904" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="920" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="930" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="938" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="930" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="938" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## High-Level Architecture

```html preview title="High-Level Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>High-Level Architecture</title>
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
      --motion-total: 4480ms;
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
      max-width: 1600px;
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
    svg { display: block; width: 100%; min-width: 1600px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1600 1924" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-elearning-platform-1-1-title 43-elearning-platform-1-1-desc">
        <title id="43-elearning-platform-1-1-title">High-Level Architecture</title>
        <desc id="43-elearning-platform-1-1-desc">Architecture diagram for High-Level Architecture illustrating relationships across Learner Web/App, Instructor Portal, Admin Dashboard, API Gateway (Auth, Rate Limit, Route, SSL Term, Geo-routing) and 17 related componen</desc>
        <defs>
          <pattern id="43-elearning-platform-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-elearning-platform-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-elearning-platform-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-elearning-platform-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-elearning-platform-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-elearning-platform-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-link" d="M 224,148 V 188 Q 224,196 232,196 H 1324 Q 1332,196 1332,204 V 424 Q 1332,432 1324,432 H 653 Q 645,432 645,440 V 532" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow-link)"/>
        <path class="dd-line-link" d="M 432,148 V 204 Q 432,212 440,212 H 1340 Q 1348,212 1348,220 V 440 Q 1348,448 1340,448 H 708 Q 700,448 700,456 V 532" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow-link)"/>
        <path class="dd-line-link" d="M 640,148 V 220 Q 640,228 648,228 H 1326 a 6,6 0 0,1 12,0 H 1356 Q 1364,228 1364,236 V 456 Q 1364,464 1356,464 H 763 Q 755,464 755,472 V 532" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow-link)"/>
        <path class="dd-line-muted" d="M 621,616 V 644 Q 621,652 613,652 H 226 Q 218,652 218,660 V 800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 653,616 V 660 Q 653,668 645,668 H 464 Q 456,668 456,676 V 800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 684,616 V 676 Q 684,684 692,684 H 704 Q 712,684 712,692 V 800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 716,616 V 692 Q 716,700 724,700 H 960 Q 968,700 968,708 V 800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 747,616 V 708 Q 747,716 755,716 H 962 a 6,6 0 0,1 12,0 H 1188 Q 1196,716 1196,724 V 800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 779,616 V 724 Q 779,732 787,732 H 962 a 6,6 0 0,1 12,0 H 1190 a 6,6 0 0,1 12,0 H 1372 Q 1380,732 1380,740 V 896 Q 1380,904 1372,904 H 714 Q 706,904 706,912 V 1068" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 429,868 V 912 Q 429,920 437,920 H 700 a 6,6 0 0,1 12,0 H 1388 Q 1396,920 1396,928 V 1164 Q 1396,1172 1388,1172 H 704 Q 696,1172 696,1180 V 1256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 214,868 V 928 Q 214,936 222,936 H 700 a 6,6 0 0,1 12,0 H 1404 Q 1412,936 1412,944 V 1352 Q 1412,1360 1404,1360 H 653 Q 645,1360 645,1368 V 1524" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-elearning-platform-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 483,868 V 944 Q 483,952 491,952 H 700 a 6,6 0 0,1 12,0 H 1390 a 6,6 0 0,1 12,0 H 1420 Q 1428,952 1428,960 V 1368 Q 1428,1376 1420,1376 H 680 Q 672,1376 672,1384 V 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 692,1324 V 1384 Q 692,1392 684,1392 H 678 a 6,6 0 0,0 -12,0 H 651 a 6,6 0 0,0 -12,0 H 626 Q 618,1392 618,1400 V 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 720,868 V 960 Q 720,968 728,968 H 1390 a 6,6 0 0,1 12,0 H 1406 a 6,6 0 0,1 12,0 H 1436 Q 1444,968 1444,976 V 1400 Q 1444,1408 1436,1408 H 708 Q 700,1408 700,1416 V 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 972,868 V 976 Q 972,984 980,984 H 1390 a 6,6 0 0,1 12,0 H 1406 a 6,6 0 0,1 12,0 H 1422 a 6,6 0 0,1 12,0 H 1452 Q 1460,984 1460,992 V 1416 Q 1460,1424 1452,1424 H 736 Q 728,1424 728,1432 V 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1200,868 V 992 Q 1200,1000 1208,1000 H 1390 a 6,6 0 0,1 12,0 H 1406 a 6,6 0 0,1 12,0 H 1422 a 6,6 0 0,1 12,0 H 1438 a 6,6 0 0,1 12,0 H 1468 Q 1476,1000 1476,1008 V 1432 Q 1476,1440 1468,1440 H 763 Q 755,1440 755,1448 V 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 709,1136 V 1180 Q 709,1188 717,1188 H 1406 a 6,6 0 0,1 12,0 H 1422 a 6,6 0 0,1 12,0 H 1438 a 6,6 0 0,1 12,0 H 1454 a 6,6 0 0,1 12,0 H 1484 Q 1492,1188 1492,1196 V 1448 Q 1492,1456 1484,1456 H 790 Q 782,1456 782,1464 V 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 630,1608 V 1636 Q 630,1644 622,1644 H 186 Q 178,1644 178,1652 V 1776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 666,1608 V 1652 Q 666,1660 658,1660 H 408 Q 400,1660 400,1668 V 1776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 703,1608 V 1668 Q 703,1676 695,1676 H 642 Q 634,1676 634,1684 V 1776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 740,1608 V 1684 Q 740,1692 748,1692 H 904 Q 912,1692 912,1700 V 1776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 776,1608 V 1700 Q 776,1708 784,1708 H 906 a 6,6 0 0,1 12,0 H 1184 Q 1192,1708 1192,1716 V 1776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path data-motion-item data-step="7" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 214,868 V 928 Q 214,936 222,936 H 700 a 6,6 0 0,1 12,0 H 1404 Q 1412,936 1412,944 V 1352 Q 1412,1360 1404,1360 H 653 Q 645,1360 645,1368 V 1524"/>
        <rect class="dd-mask" x="728" y="177" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="778" y="186" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / WEBSOCK…</text>
        <rect class="dd-mask" x="840" y="193" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="890" y="202" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / WEBSOCK…</text>
        <rect class="dd-mask" x="952" y="209" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="1002" y="218" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / WEBSOCK…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Learner Web/App, Instructor Portal, Admin Dashboard">
          <rect class="dd-mask" x="148" y="84" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="148" y="84" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="156" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="172" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="224" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Learner Web/App</text>
          <rect class="dd-mask" x="352" y="84" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="84" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="432" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Instructor Portal</text>
          <rect class="dd-mask" x="564" y="84" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="564" y="84" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="572" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="586" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="640" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Admin Dashboard</text>
          <rect class="dd-mask" x="768" y="76" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="768" y="76" width="204" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="776" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="790" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="870" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Primary DB (PostgreSQL)</text>
          <text class="dd-txt-muted" x="870" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Courses, Enrollments, Quizzes,</text>
          <text class="dd-txt-muted" x="870" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Certificates</text>
          <rect class="dd-mask" x="1024" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1024" y="76" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1032" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1050" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="1140" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache Layer (Redis Cluster)</text>
          <text class="dd-txt-muted" x="1140" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Metadata, Progress, Sessions,</text>
          <text class="dd-txt-muted" x="1140" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Leaderboards</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Search Engine (Elasticsearch), Object Storage (S3) + CDN (CloudFront)">
          <rect class="dd-mask" x="460" y="304" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="460" y="304" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="468" y="310" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="486" y="319" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="568" y="342" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Engine</text>
          <text class="dd-txt-ink" x="568" y="357" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Elasticsearch)</text>
          <text class="dd-txt-muted" x="568" y="375" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Course index, Full-text, Faceted</text>
          <rect class="dd-mask" x="728" y="296" width="216" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="728" y="296" width="216" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="736" y="302" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="754" y="311" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="836" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Object Storage (S3) + CDN</text>
          <text class="dd-txt-ink" x="836" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(CloudFront)</text>
          <text class="dd-txt-muted" x="836" y="368" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Video HLS/DASH, Thumbnails, Cert</text>
          <text class="dd-txt-muted" x="836" y="381" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PDFs</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: API Gateway">
          <rect class="dd-mask" x="584" y="532" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="584" y="532" width="232" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="592" y="538" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="608" y="547" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="700" y="571" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-txt-muted" x="700" y="589" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Auth, Rate Limit, Route, SSL Term,</text>
          <text class="dd-txt-muted" x="700" y="602" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Geo-routing)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Course Service, Video Service, Progress Service">
          <rect class="dd-mask" x="120" y="800" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="120" y="800" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="128" y="806" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="142" y="815" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="218" y="837" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Course Service</text>
          <text class="dd-txt-muted" x="218" y="855" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CRUD, Publish, Price, Review</text>
          <rect class="dd-mask" x="368" y="800" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="800" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="806" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="815" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="456" y="837" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Video Service</text>
          <text class="dd-txt-muted" x="456" y="855" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Upload, Transcode, Stream</text>
          <rect class="dd-mask" x="596" y="800" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="800" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="806" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="815" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="712" y="837" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Progress Service</text>
          <text class="dd-txt-muted" x="712" y="855" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Track, Video pos, Complete, Streaks</text>
          <rect class="dd-mask" x="880" y="800" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="880" y="800" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="888" y="806" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="902" y="815" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="968" y="837" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quiz Engine</text>
          <text class="dd-txt-muted" x="968" y="855" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Grade, Code Execute, Bank</text>
          <rect class="dd-mask" x="1108" y="800" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1108" y="800" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1116" y="806" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1130" y="815" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1196" y="837" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Certificate Service</text>
          <text class="dd-txt-muted" x="1196" y="855" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Generate, Verify, PDF</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Search &amp; Recommend">
          <rect class="dd-mask" x="588" y="1068" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="588" y="1068" width="228" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="596" y="1074" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="614" y="1083" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="702" y="1105" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search &amp; Recommend</text>
          <text class="dd-txt-muted" x="702" y="1123" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ES Index, Collab Filter, Personal.</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Transcode Pipeline (FFmpeg Workers)">
          <rect class="dd-mask" x="588" y="1256" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="1256" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="596" y="1262" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="612" y="1271" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="700" y="1294" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transcode Pipeline (FFmpeg</text>
          <text class="dd-txt-ink" x="700" y="1309" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Workers)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Event Bus (Kafka)">
          <rect class="dd-mask" x="584" y="1524" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="584" y="1524" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="592" y="1530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="606" y="1539" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="700" y="1563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Bus (Kafka)</text>
          <text class="dd-txt-muted" x="700" y="1581" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topics: course.published,</text>
          <text class="dd-txt-muted" x="700" y="1594" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">video.transcoded, progress.updated…</text>
          <text class="dd-wm-accent" x="808" y="1602" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Notification Service, Analytics Service, Payment Service (Stripe)">
          <rect class="dd-mask" x="88" y="1776" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="1776" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="1782" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="1791" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="178" y="1819" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
          <rect class="dd-mask" x="320" y="1776" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="320" y="1776" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="328" y="1782" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="342" y="1791" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="400" y="1819" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Analytics Service</text>
          <rect class="dd-mask" x="532" y="1776" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="532" y="1776" width="212" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="540" y="1782" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="554" y="1791" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="638" y="1819" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Service (Stripe)</text>
          <rect class="dd-mask" x="796" y="1776" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="796" y="1776" width="232" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="804" y="1782" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="818" y="1791" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="912" y="1819" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Live Class Service (WebRTC)</text>
          <rect class="dd-mask" x="1080" y="1776" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1080" y="1776" width="232" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1088" y="1782" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1102" y="1791" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1196" y="1819" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Recommend Engine (CF + CBF)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1872" x2="1560" y2="1872" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1888" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1900" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1908" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1900" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1908" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-security" x="265" y="1900" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="1908" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="395" y="1900" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1908" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="515" y="1900" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="1908" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

---

## Deep Dive: Video Content Pipeline

### Upload Flow

```html preview title="Upload Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Upload Flow</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>Upload Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 572" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-elearning-platform-2-2-title 43-elearning-platform-2-2-desc">
        <title id="43-elearning-platform-2-2-title">Upload Flow</title>
        <desc id="43-elearning-platform-2-2-desc">Sequence diagram for Upload Flow illustrating relationships across Instructor, API Gateway, Video Service, Object Storage (S3).</desc>
        <defs>
          <pattern id="43-elearning-platform-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-elearning-platform-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-elearning-platform-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-elearning-platform-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-elearning-platform-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-elearning-platform-2-2-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="162" y1="108" x2="162" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="358" y1="108" x2="358" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="554" y1="108" x2="554" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="750" y1="108" x2="750" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Instructor to API Gateway">
          <line class="dd-line-link" x1="162" y1="152" x2="358" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-2-2-arrow-link)"/>
          <rect class="dd-mask" x="206" y="133" width="108" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="260" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. REQ UPLOAD URL</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: API Gateway to Video Service">
          <line class="dd-line-muted" x1="358" y1="200" x2="554" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-2-2-arrow)"/>
          <rect class="dd-mask" x="394" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. GENERATE PRESIGN…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Video Service to Object Storage">
          <line class="dd-line-muted" x1="554" y1="248" x2="750" y2="248" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-2-2-arrow)"/>
          <rect class="dd-mask" x="590" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="652" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. CREATE PRESIGNED…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: API Gateway to Instructor">
          <line class="dd-line-accent" x1="358" y1="296" x2="162" y2="296" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-elearning-platform-2-2-arrow-accent)"/>
          <rect class="dd-mask" x="198" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="260" y="286" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. RETURN PRESIGNED…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Instructor to Object Storage">
          <line class="dd-line-link" x1="162" y1="344" x2="750" y2="344" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-2-2-arrow-link)"/>
          <rect class="dd-mask" x="198" y="325" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="260" y="334" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">5. UPLOAD VIDEO DIR…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Object Storage to Video Service">
          <line class="dd-line-muted" x1="750" y1="392" x2="554" y2="392" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#43-elearning-platform-2-2-arrow)"/>
          <rect class="dd-mask" x="590" y="373" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="652" y="382" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">6. S3 EVENT TRIGGER…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Video Service to Video Service">
          <path class="dd-line-muted" d="M 554 440 H 590 V 464 H 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-2-2-arrow)"/>
          <rect class="dd-mask" x="598" y="446" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="660" y="455" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">7. ENQUEUE TRANSCOD…</text>
        </g>
        <rect class="dd-mask" x="92" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="92" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="100" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="118" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="162" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Instructor</text>
        <rect class="dd-mask" x="288" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="288" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="296" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="312" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="358" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
        <rect class="dd-mask" x="484" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="484" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="492" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="508" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="554" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Video Service</text>
        <rect class="dd-mask" x="680" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="680" y="32" width="140" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="688" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="706" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="750" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Object Storage</text>
        <text class="dd-txt-muted" x="750" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">S3</text>
        <line class="dd-rule" x1="40" y1="520" x2="920" y2="520" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="536" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="552" x2="68" y2="552" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-2-2-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="555" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="552" x2="212" y2="552" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#43-elearning-platform-2-2-arrow)"/>
        <text class="dd-txt-muted" x="220" y="555" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="552" x2="352" y2="552" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-elearning-platform-2-2-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="555" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

### Transcoding Pipeline

```python
# Transcoding job processor (pseudocode)
def process_transcode_job(job):
    asset = fetch_video_asset(job.asset_id)
    original_path = asset.storage_path

    # Define output renditions based on source resolution
    source_info = probe_video(original_path)
    renditions = compute_rendition_ladder(source_info)

    # Rendition ladder example:
    # [
    #   {"resolution": "1080p", "bitrate": "5000k", "codec": "h264"},
    #   {"resolution": "720p",  "bitrate": "2500k", "codec": "h264"},
    #   {"resolution": "480p",  "bitrate": "1000k", "codec": "h264"},
    #   {"resolution": "360p",  "bitrate": "600k",  "codec": "h264"},
    #   {"resolution": "1080p", "bitrate": "3500k", "codec": "h265"},  # HEVC for newer devices
    # ]

    transcoded_files = []
    for rendition in renditions:
        output_path = f"s3://video-transcoded/{asset.asset_id}/{rendition.tag}/"
        result = transcode_to_hls(
            input_path=original_path,
            output_path=output_path,
            resolution=rendition.resolution,
            bitrate=rendition.bitrate,
            codec=rendition.codec,
            segment_duration=6,         # 6-second HLS segments
            keyframe_interval=48        # keyframe every 2 seconds at 24fps
        )
        transcoded_files.append(result)

    # Generate master HLS manifest
    master_manifest = generate_master_playlist(transcoded_files)
    upload_manifest(master_manifest, f"s3://video-transcoded/{asset.asset_id}/master.m3u8")

    # Generate DASH manifest for wider compatibility
    dash_manifest = generate_dash_mpd(transcoded_files)
    upload_manifest(dash_manifest, f"s3://video-transcoded/{asset.asset_id}/manifest.mpd")

    # Extract thumbnails at regular intervals
    thumbnails = extract_thumbnails(original_path, interval_seconds=10)
    thumbnail_sprite = create_sprite_sheet(thumbnails)

    # Auto-generate subtitles via speech-to-text
    transcript = speech_to_text(original_path, language=asset.source_language)
    subtitle_vtt = format_as_webvtt(transcript)
    upload_subtitles(subtitle_vtt, asset.asset_id, language=asset.source_language)

    # Apply DRM encryption (Widevine + FairPlay)
    encrypt_content(
        asset_id=asset.asset_id,
        drm_providers=["widevine", "fairplay"],
        key_server_url="https://drm.example.com/keys"
    )

    # Update asset record
    update_video_asset(asset.asset_id, {
        "status": "ready",
        "hls_manifest_url": f"https://cdn.example.com/v/{asset.asset_id}/master.m3u8",
        "dash_manifest_url": f"https://cdn.example.com/v/{asset.asset_id}/manifest.mpd",
        "renditions": transcoded_files,
        "thumbnail_urls": thumbnail_sprite,
        "subtitles": [{"language": asset.source_language, "url": subtitle_vtt.url}],
        "transcoded_at": now()
    })

    publish_event("video.transcoded", {"asset_id": asset.asset_id})
```

### Adaptive Bitrate Streaming

```
Master HLS Manifest (master.m3u8):

#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080,CODECS="avc1.640028"
1080p/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720,CODECS="avc1.4d401f"
720p/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=1000000,RESOLUTION=854x480,CODECS="avc1.4d401e"
480p/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=600000,RESOLUTION=640x360,CODECS="avc1.42e01e"
360p/playlist.m3u8

Player behavior:
  1. Player downloads master manifest
  2. Measures current bandwidth (e.g., 4 Mbps)
  3. Selects highest rendition fitting in bandwidth budget (720p at 2.5 Mbps)
  4. Downloads 6-second segments sequentially
  5. Continuously re-estimates bandwidth
  6. Switches up/down between renditions seamlessly
  7. Buffer target: 30 seconds ahead (configurable)
```

### CDN Delivery Architecture

```
                         +------- Origin Shield -------+
                         |    (Regional cache tier)     |
                         +-----+------------------+----+
                               |                  |
              +----------------v---+         +----v-----------------+
              |  CDN Edge PoP      |         |  CDN Edge PoP        |
              |  (North America)   |         |  (Asia-Pacific)      |
              |                    |         |                      |
              |  Cache HLS segments|         |  Cache HLS segments  |
              |  Cache manifests   |         |  Cache manifests     |
              |  TTL: 1 year       |         |  TTL: 1 year         |
              |  (immutable segs)  |         |  (immutable segs)    |
              +----+----------+----+         +----+----------+------+
                   |          |                   |          |
            +------v--+  +---v-----+       +-----v---+ +----v-----+
            | Learner | | Learner  |       | Learner | | Learner  |
            | (NYC)   | | (SF)     |       | (Tokyo) | | (Mumbai) |
            +---------+ +---------+       +---------+ +----------+

CDN caching strategy:
  - Video segments (*.ts): Cache-Control: public, max-age=31536000 (immutable)
  - Manifests (*.m3u8):    Cache-Control: public, max-age=5 (short TTL for updates)
  - Thumbnails:            Cache-Control: public, max-age=86400
  - Signed URLs:           Token-based auth with 4-hour expiry per session
  - DRM license requests:  Not cached, always hit license server
```

### Subtitle & Caption Pipeline

```html preview title="Subtitle & Caption Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Subtitle &amp; Caption Pipeline</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Interviews</p>
    <h1>Subtitle &amp; Caption Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-elearning-platform-3-3-title 43-elearning-platform-3-3-desc">
        <title id="43-elearning-platform-3-3-title">Subtitle &amp; Caption Pipeline</title>
        <desc id="43-elearning-platform-3-3-desc">Steps diagram for Subtitle &amp; Caption Pipeline illustrating relationships across Raw Video File, Extract Audio Track (FFmpeg -vn -acodec pcm), Speech-to-Text (ASR) Whisper / Google STT -&gt; timestamped word-level transcript</desc>
        <defs>
          <pattern id="43-elearning-platform-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-elearning-platform-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-elearning-platform-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-elearning-platform-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-elearning-platform-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-elearning-platform-3-3-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="240" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="400" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="560" y="188" width="160" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="560" y1="188" x2="720" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="560" y1="236" x2="720" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="720" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="880" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="7" data-index="7" x="1040" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Raw Video File">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="160" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="160" y1="128" x2="160" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="160" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="160" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="148" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="160" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Raw Video File</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Extract Audio Tra…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="320" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="320" y1="128" x2="320" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="320" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="320" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="308" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="320" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Extract Audio Tra…</text>
          <text class="dd-txt-muted" x="320" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(FFmpeg -vn -acodec pcm)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Speech-to-Text (A…">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="480" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="480" y1="128" x2="480" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="480" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="480" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="468" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="480" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Speech-to-Text (A…</text>
          <text class="dd-txt-muted" x="480" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Whisper / Google STT -&gt;</text>
          <text class="dd-txt-muted" x="480" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">timestamped word-level…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Generate WebVTT">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Generate WebVTT</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Segment into lines (~42</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">chars, 2 lines max)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Machine Translati…">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="800" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="800" y1="128" x2="800" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="800" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="800" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="788" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="800" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Machine Translati…</text>
          <text class="dd-txt-muted" x="800" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Optional: to 10+ langs,</text>
          <text class="dd-txt-muted" x="800" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">preserve timestamps)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Human Review Queue">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="960" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="960" y1="128" x2="960" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="960" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="960" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="948" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="960" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Human Review Queue</text>
          <text class="dd-txt-muted" x="960" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(for popular courses,</text>
          <text class="dd-txt-muted" x="960" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">fix ASR errors)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Store &amp; Serve via…">
          <text class="dd-txt-muted" data-role="number" data-step="7" x="1120" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">07</text>
          <line class="dd-line-muted" x1="1120" y1="128" x2="1120" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1120" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="7" cx="1120" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1108" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 17h-8l-3.5 -5h-6.5" /><path d="M21 7h-8l-3.495 5" /><path d="M18 10l3 -3l-3 -3" /><path d="M18 20l3 -3l-3 -3" /></svg>
          <text class="dd-txt-ink" x="1120" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store &amp; Serve via…</text>
          <text class="dd-txt-muted" x="1120" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">/v/{asset_id}/subs/en.v…</text>
          <text class="dd-txt-muted" x="1120" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">zh.vtt, es.vtt</text>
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
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

---

## Deep Dive: Progress Tracking

### Granular Video Position Tracking

```python
# Client-side progress reporting (pseudocode)
class VideoProgressTracker:
    def __init__(self, enrollment_id, lesson_id):
        self.enrollment_id = enrollment_id
        self.lesson_id = lesson_id
        self.last_reported_position = 0
        self.report_interval_sec = 15        # report every 15 seconds
        self.completion_threshold = 0.90     # 90% watched = completed
        self.watched_segments = IntervalSet() # track which segments were watched

    def on_time_update(self, current_position, duration):
        # Track watched intervals (handles seeking)
        self.watched_segments.add(
            current_position - self.report_interval_sec,
            current_position
        )

        # Report progress at intervals
        if current_position - self.last_reported_position >= self.report_interval_sec:
            watched_fraction = self.watched_segments.total_length() / duration
            self.report_progress(current_position, duration, watched_fraction)
            self.last_reported_position = current_position

    def report_progress(self, position, duration, watched_fraction):
        # Debounced API call
        api_call("PUT /v1/progress/{enrollment_id}/lessons/{lesson_id}", {
            "video_position_seconds": position,
            "total_duration_seconds": duration,
            "watched_fraction": watched_fraction,
            "completed": watched_fraction >= self.completion_threshold,
            "timestamp": now_iso()
        })

    def on_pause(self, current_position, duration):
        # Always report on pause (user may close tab)
        self.report_progress(current_position, duration,
                             self.watched_segments.total_length() / duration)

    def on_beforeunload(self, current_position, duration):
        # Use navigator.sendBeacon for reliable delivery on tab close
        send_beacon("/v1/progress/beacon", {
            "enrollment_id": self.enrollment_id,
            "lesson_id": self.lesson_id,
            "video_position_seconds": current_position,
            "timestamp": now_iso()
        })
```

### Server-Side Progress Aggregation

```python
# Progress update handler (pseudocode)
def handle_progress_update(enrollment_id, lesson_id, payload):
    # Upsert lesson progress (idempotent)
    lesson_progress = upsert_lesson_progress(
        enrollment_id=enrollment_id,
        lesson_id=lesson_id,
        video_position_sec=payload.video_position_seconds,
        completed=payload.completed,
        completed_at=now() if payload.completed else None,
        last_accessed_at=now()
    )

    if payload.completed and not lesson_progress.was_previously_completed:
        # Recalculate section progress
        section = get_section_for_lesson(lesson_id)
        completed_in_section = count_completed_lessons(enrollment_id, section.section_id)
        section_complete = (completed_in_section == section.lesson_count)

        # Recalculate course progress
        course = get_course_for_lesson(lesson_id)
        total_completed = count_completed_lessons_in_course(enrollment_id, course.course_id)
        course_progress_pct = (total_completed / course.total_lessons) * 100

        update_enrollment_progress(enrollment_id, course_progress_pct)

        # Check if course is fully completed
        if course_progress_pct >= 100.0:
            publish_event("course.completed", {
                "enrollment_id": enrollment_id,
                "course_id": course.course_id,
                "learner_id": payload.learner_id
            })

    # Update cache for fast reads
    cache_set(f"progress:{enrollment_id}:{lesson_id}", {
        "position": payload.video_position_seconds,
        "completed": payload.completed
    }, ttl=3600)

    # Update learning streak
    update_daily_streak(payload.learner_id)
```

### Resume Playback

```
Resume playback flow:

1. Learner opens a lesson
2. Client requests: GET /v1/progress/{enrollment_id}/lessons/{lesson_id}
3. Server checks Redis cache first, falls back to DB
4. Returns last known position:
   {
     "video_position_seconds": 742,
     "completed": false,
     "last_accessed_at": "2026-03-01T14:30:00Z"
   }
5. Client seeks video player to position 742
6. Shows toast: "Resuming from where you left off"
7. If completed=true, plays from beginning (or offers choice)
```

### Learning Streaks

```python
# Streak tracking with Redis sorted set (pseudocode)
def update_daily_streak(learner_id):
    today = date.today().isoformat()  # "2026-03-01"
    key = f"streak:active_days:{learner_id}"

    # Record today's activity
    redis.sadd(key, today)

    # Calculate current streak
    streak = 0
    check_date = date.today()
    while redis.sismember(key, check_date.isoformat()):
        streak += 1
        check_date = check_date - timedelta(days=1)

    # Update streak counter
    redis.hset(f"user:{learner_id}:stats", "current_streak", streak)

    # Update max streak if needed
    max_streak = int(redis.hget(f"user:{learner_id}:stats", "max_streak") or 0)
    if streak > max_streak:
        redis.hset(f"user:{learner_id}:stats", "max_streak", streak)

    # Streak milestone notifications
    if streak in [7, 30, 100, 365]:
        publish_event("streak.milestone", {
            "learner_id": learner_id,
            "streak_days": streak
        })
```

### Progress Data Model at Scale

```
Write path (high volume):
  - 250M progress pings/day = ~2,900/sec avg, ~15K/sec peak
  - Use write-behind cache: buffer in Redis, flush to DB every 30 seconds
  - Partition lesson_progress by enrollment_id hash (16 shards)

Read path:
  - Resume playback: Redis cache hit (sub-ms), DB fallback (< 10ms)
  - Course progress dashboard: pre-aggregated in enrollment table
  - Instructor analytics: read from analytics replica

Storage optimization:
  - Only store latest position per lesson (not history)
  - Archive progress for completed+expired enrollments to cold storage after 2 years
  - Compress watched_segments intervals: store as bitmask (1 bit per 10-sec chunk)
```

---

## Deep Dive: Quiz & Assessment Engine

### Question Types

```
+------------------+--------------------+---------------------------+
| Type             | Auto-Gradable?     | Storage Format            |
+------------------+--------------------+---------------------------+
| MCQ              | Yes                | options[] + correct_id    |
| Multi-select     | Yes                | options[] + correct_ids[] |
| True/False       | Yes                | correct_answer: bool      |
| Fill in blank    | Yes (fuzzy match)  | accepted_answers[]        |
| Short answer     | Yes (keyword/NLP)  | rubric + keywords[]       |
| Code exercise    | Yes (test cases)   | template + test_cases[]   |
| Essay            | No (manual/AI)     | rubric + grading_guide    |
| File upload      | No (manual)        | allowed_types + max_size  |
+------------------+--------------------+---------------------------+
```

### Auto-Grading Pipeline

```python
# Quiz grading engine (pseudocode)
def grade_quiz_attempt(attempt):
    questions = fetch_questions(attempt.quiz_id)
    results = []
    total_score = 0
    max_score = 0

    for question in questions:
        answer = find_answer(attempt.answers, question.question_id)
        max_score += question.points

        if question.type == "mcq":
            correct = answer.selected_option_ids == [question.correct_option_id]
            score = question.points if correct else 0

        elif question.type == "multi_select":
            selected = set(answer.selected_option_ids)
            correct_set = set(question.correct_option_ids)
            # Partial credit: (correct selections - wrong selections) / total correct
            correct_selections = len(selected & correct_set)
            wrong_selections = len(selected - correct_set)
            partial = max(0, correct_selections - wrong_selections) / len(correct_set)
            score = round(question.points * partial, 2)
            correct = (selected == correct_set)

        elif question.type == "code":
            score, test_results = grade_code_submission(
                code=answer.code,
                language=answer.language,
                test_cases=question.test_cases,
                time_limit_ms=5000,
                memory_limit_mb=256
            )
            correct = all(t.passed for t in test_results)

        elif question.type == "essay":
            # Queue for manual grading or AI-assisted grading
            results.append({
                "question_id": question.question_id,
                "status": "pending_review",
                "points_earned": None,
                "points_possible": question.points
            })
            continue

        elif question.type == "short_answer":
            correct = fuzzy_match(
                answer.text,
                question.accepted_answers,
                threshold=0.85
            )
            score = question.points if correct else 0

        total_score += score
        results.append({
            "question_id": question.question_id,
            "correct": correct,
            "points_earned": score,
            "points_possible": question.points,
            "explanation": question.explanation if not correct else None
        })

    has_pending = any(r.get("status") == "pending_review" for r in results)
    passed = (total_score / max_score * 100) >= attempt.quiz.passing_score if not has_pending else None

    return {
        "attempt_id": attempt.attempt_id,
        "status": "graded" if not has_pending else "partially_graded",
        "score": round(total_score / max_score * 100, 2),
        "passed": passed,
        "results": results
    }
```

### Sandboxed Code Execution

```html preview title="Sandboxed Code Execution"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sandboxed Code Execution</title>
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
      --motion-total: 2800ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>Sandboxed Code Execution</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 468" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-elearning-platform-4-4-title 43-elearning-platform-4-4-desc">
        <title id="43-elearning-platform-4-4-title">Sandboxed Code Execution</title>
        <desc id="43-elearning-platform-4-4-desc">Sequence diagram for Sandboxed Code Execution illustrating relationships across Quiz Engine, Code Executor Service, Sandbox Container (gVisor / ephemeral).</desc>
        <defs>
          <pattern id="43-elearning-platform-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-elearning-platform-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-elearning-platform-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-elearning-platform-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-elearning-platform-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-elearning-platform-4-4-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="234" y1="108" x2="234" y2="392" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="450" y1="108" x2="450" y2="392" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="672" y1="108" x2="672" y2="392" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Quiz Engine to Code Executor Service">
          <line class="dd-line-link" x1="234" y1="152" x2="450" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-4-4-arrow-link)"/>
          <rect class="dd-mask" x="280" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="342" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. SUBMIT CODE + TE…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Code Executor Service to Sandbox Container">
          <line class="dd-line-muted" x1="450" y1="200" x2="672" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-4-4-arrow)"/>
          <rect class="dd-mask" x="499" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="561" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. SPIN UP SANDBOXE…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Sandbox Container to Code Executor Service">
          <line class="dd-line-muted" x1="672" y1="248" x2="450" y2="248" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#43-elearning-platform-4-4-arrow)"/>
          <rect class="dd-mask" x="503" y="229" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="561" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EXECUTION OUTPUT &amp;…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Code Executor Service to Sandbox Container">
          <line class="dd-line-muted" x1="450" y1="296" x2="672" y2="296" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-4-4-arrow)"/>
          <rect class="dd-mask" x="499" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="561" y="286" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">6. DESTROY CONTAINER</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Code Executor Service to Quiz Engine">
          <line class="dd-line-accent" x1="450" y1="344" x2="234" y2="344" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-elearning-platform-4-4-arrow-accent)"/>
          <rect class="dd-mask" x="288" y="325" width="108" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="342" y="334" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">7. RETURN RESULTS</text>
        </g>
        <rect class="dd-mask" x="164" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="164" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="172" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="190" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="234" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quiz Engine</text>
        <rect class="dd-mask" x="360" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="360" y="32" width="180" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="368" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="384" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
        <text class="dd-txt-ink" x="450" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Code Executor Service</text>
        <rect class="dd-mask" x="596" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="596" y="32" width="152" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="604" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="618" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="672" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sandbox Container</text>
        <text class="dd-txt-muted" x="672" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">gVisor / ephemeral</text>
        <line class="dd-rule" x1="40" y1="416" x2="920" y2="416" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="432" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="448" x2="68" y2="448" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-4-4-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="451" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="448" x2="212" y2="448" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#43-elearning-platform-4-4-arrow)"/>
        <text class="dd-txt-muted" x="220" y="451" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="448" x2="352" y2="448" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-elearning-platform-4-4-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="451" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

### Question Bank & Randomization

```python
# Quiz generation with randomization (pseudocode)
def generate_quiz_instance(quiz_id, learner_id):
    quiz = fetch_quiz(quiz_id)
    all_questions = fetch_question_bank(quiz_id)

    if quiz.shuffle_questions:
        # Seed with learner_id for reproducible randomization per learner
        rng = Random(seed=hash(f"{quiz_id}:{learner_id}"))
        selected = rng.sample(all_questions, k=quiz.question_count)
        rng.shuffle(selected)
    else:
        selected = all_questions[:quiz.question_count]

    for question in selected:
        if quiz.shuffle_options and question.type in ("mcq", "multi_select"):
            rng.shuffle(question.options)

    return selected

# Plagiarism detection for essay/code submissions
def check_plagiarism(submission, enrollment_id):
    # Compare against other submissions for the same quiz
    other_submissions = fetch_submissions_for_quiz(
        quiz_id=submission.quiz_id,
        exclude_enrollment=enrollment_id
    )

    # Code similarity (AST comparison for code, n-gram for text)
    for other in other_submissions:
        similarity = compute_similarity(submission.content, other.content)
        if similarity > 0.85:
            flag_for_review(submission, other, similarity)
            break

    # Check against external sources (optional)
    external_matches = search_external_plagiarism_db(submission.content)
    if external_matches:
        flag_for_review(submission, external_matches[0], external_matches[0].score)
```

### Timed Exam Management

```
Timed exam flow:

1. Learner clicks "Start Exam"
2. Server records start_time, calculates deadline = start_time + time_limit
3. Client receives exam questions + deadline timestamp
4. Client shows countdown timer (synced to server time via NTP)
5. Every 60 seconds, client sends heartbeat with current answers (auto-save)
6. On submit OR deadline reached:
   - Client sends final answers
   - Server validates: submitted_at <= deadline + 30s grace period
   - If past grace period, server uses last heartbeat answers
7. Server grades and records attempt

Anti-cheating measures:
  - Tab-switch detection (Page Visibility API) - logged, not blocked
  - Copy-paste disabled on exam content (optional per instructor)
  - Webcam proctoring integration (optional, via 3rd party)
  - IP address + device fingerprint logged
  - Random question order per student
  - Question pool larger than exam (draw subset)
  - Time-per-question analytics to detect anomalies
```

---

## Deep Dive: Certificate Generation

### Completion Verification

```python
# Certificate eligibility check (pseudocode)
def check_certificate_eligibility(enrollment_id):
    enrollment = fetch_enrollment(enrollment_id)
    course = fetch_course(enrollment.course_id)

    # 1. Verify all lessons completed
    completed_lessons = count_completed_lessons(enrollment_id, course.course_id)
    if completed_lessons < course.total_lessons:
        return {"eligible": False, "reason": "incomplete_lessons",
                "completed": completed_lessons, "required": course.total_lessons}

    # 2. Verify all required quizzes passed
    required_quizzes = fetch_required_quizzes(course.course_id)
    for quiz in required_quizzes:
        best_attempt = fetch_best_attempt(enrollment_id, quiz.quiz_id)
        if not best_attempt or not best_attempt.passed:
            return {"eligible": False, "reason": "quiz_not_passed",
                    "quiz_id": quiz.quiz_id, "quiz_title": quiz.title}

    # 3. Verify all required assignments submitted and graded
    required_assignments = fetch_required_assignments(course.course_id)
    for assignment in required_assignments:
        submission = fetch_submission(enrollment_id, assignment.assignment_id)
        if not submission or submission.status != "graded" or not submission.passed:
            return {"eligible": False, "reason": "assignment_incomplete",
                    "assignment_id": assignment.assignment_id}

    # 4. Calculate final grade
    final_grade = calculate_final_grade(enrollment_id, course.course_id)

    return {
        "eligible": True,
        "final_grade": final_grade,
        "completion_hours": calculate_total_hours(enrollment_id),
        "completed_at": now()
    }
```

### Certificate Rendering Pipeline

```
+-------------------+     +--------------------+     +--------------------+
| Eligibility Check |---->| Template Engine    |---->| PDF Generator      |
| (verify all       |     | (select template,  |     | (Puppeteer/        |
|  requirements)    |     |  populate fields)  |     |  wkhtmltopdf)      |
+-------------------+     +--------------------+     +---------+----------+
                                                               |
                          +--------------------+               |
                          | Image Generator    |<--------------+
                          | (PNG for sharing)  |
                          +---------+----------+
                                    |
                          +---------v----------+
                          | Storage + CDN      |
                          | Upload PDF + PNG   |
                          | to S3 / CloudFront |
                          +--------------------+

Template fields:
  - Learner full name
  - Course title
  - Instructor name + signature image
  - Platform logo
  - Issue date
  - Completion hours
  - Final grade (if applicable)
  - Unique verification code (XXXX-XXXX-XXXX format)
  - QR code linking to verification URL
  - Certificate ID
```

### Unique Verification Codes

```python
# Verification code generation (pseudocode)
import secrets
import string

def generate_verification_code():
    """Generate a unique, human-readable verification code.
    Format: XXXX-XXXX-XXXX (12 alphanumeric chars, no ambiguous characters)
    """
    # Exclude ambiguous characters: 0/O, 1/I/L
    alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"  # 30 chars
    # 12 characters from 30-char alphabet = 30^12 = ~531 trillion combinations
    code_chars = [secrets.choice(alphabet) for _ in range(12)]
    code = f"{''.join(code_chars[:4])}-{''.join(code_chars[4:8])}-{''.join(code_chars[8:12])}"

    # Verify uniqueness in database (collision probability is negligible but check)
    while certificate_exists_with_code(code):
        code_chars = [secrets.choice(alphabet) for _ in range(12)]
        code = f"{''.join(code_chars[:4])}-{''.join(code_chars[4:8])}-{''.join(code_chars[8:12])}"

    return code

# Public verification endpoint (no auth required)
# GET /verify/{verification_code}
def verify_certificate(verification_code):
    cert = fetch_certificate_by_code(verification_code)
    if not cert:
        return {"valid": False, "message": "Certificate not found"}

    return {
        "valid": True,
        "certificate_id": cert.certificate_id,
        "learner_name": cert.learner_name,
        "course_title": cert.course_title,
        "instructor_name": cert.instructor_name,
        "issued_at": cert.issued_at,
        "final_grade": cert.final_grade,
        "verification_url": f"https://learn.example.com/verify/{verification_code}"
    }
```

### Blockchain Anchoring (Optional)

```
Blockchain certificate anchoring flow:

1. Generate certificate hash:
   cert_hash = SHA-256(cert_id + learner_id + course_id + issued_at + final_grade)

2. Batch certificates (hourly):
   - Collect all certificates issued in the past hour
   - Build Merkle tree from certificate hashes
   - Merkle root = single hash representing all certificates

3. Anchor to blockchain:
   - Write Merkle root to Ethereum/Polygon smart contract
   - Transaction cost: ~$0.01 per batch (amortized across 100s of certs)
   - Store tx_hash in each certificate record

4. Verification:
   - Given a certificate, compute its hash
   - Retrieve Merkle proof from our database
   - Verify proof against on-chain Merkle root
   - Proves certificate existed at the time of anchoring
   - Tamper-evident: changing any field invalidates the proof

Benefits:
  - Decentralized verification (works even if platform goes down)
  - Tamper-proof (cannot retroactively modify certificate data)
  - Timestamped (blockchain provides immutable timestamp)

Trade-off:
  - Adds complexity, only valuable for high-stakes credentials
  - Most platforms skip this for basic course certificates
```

### LinkedIn Integration

```
LinkedIn certificate sharing:

1. Certificate page includes "Add to LinkedIn" button
2. Button URL format:
   https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME
     &name={url_encoded_course_title}
     &organizationName={platform_name}
     &issueYear={year}
     &issueMonth={month}
     &certUrl={verification_url}
     &certId={verification_code}

3. LinkedIn opens pre-filled certification form
4. User confirms and adds to their profile
5. Anyone viewing the LinkedIn profile can click the verification URL
6. Our platform returns real-time verification result
```

---

## Deep Dive: Course Discovery

### Search Architecture (Elasticsearch)

```
Elasticsearch index mapping:

PUT /courses
{
  "settings": {
    "number_of_shards": 5,
    "number_of_replicas": 2,
    "analysis": {
      "analyzer": {
        "course_analyzer": {
          "type": "custom",
          "tokenizer": "standard",
          "filter": ["lowercase", "stop", "snowball", "edge_ngram_filter"]
        }
      },
      "filter": {
        "edge_ngram_filter": {
          "type": "edge_ngram",
          "min_gram": 2,
          "max_gram": 20
        }
      }
    }
  },
  "mappings": {
    "properties": {
      "course_id":          { "type": "keyword" },
      "title":              { "type": "text", "analyzer": "course_analyzer",
                              "fields": { "exact": { "type": "keyword" } } },
      "subtitle":           { "type": "text", "analyzer": "course_analyzer" },
      "description":        { "type": "text" },
      "instructor_name":    { "type": "text",
                              "fields": { "exact": { "type": "keyword" } } },
      "category":           { "type": "keyword" },
      "subcategory":        { "type": "keyword" },
      "tags":               { "type": "keyword" },
      "language":           { "type": "keyword" },
      "level":              { "type": "keyword" },
      "price_cents":        { "type": "integer" },
      "average_rating":     { "type": "float" },
      "total_reviews":      { "type": "integer" },
      "total_enrollments":  { "type": "integer" },
      "total_duration_sec": { "type": "integer" },
      "total_lessons":      { "type": "integer" },
      "published_at":       { "type": "date" },
      "updated_at":         { "type": "date" },
      "popularity_score":   { "type": "float" },
      "learning_objectives":{ "type": "text" }
    }
  }
}
```

### Search Query with Ranking

```python
# Search query construction (pseudocode)
def build_search_query(query, filters, page, page_size):
    es_query = {
        "query": {
            "bool": {
                "must": [
                    {
                        "multi_match": {
                            "query": query,
                            "fields": [
                                "title^5",          # title most important
                                "title.exact^10",   # exact title match bonus
                                "subtitle^3",
                                "tags^3",
                                "instructor_name^2",
                                "description^1",
                                "learning_objectives^2"
                            ],
                            "type": "best_fields",
                            "fuzziness": "AUTO"
                        }
                    }
                ],
                "filter": []
            }
        },
        "functions": [
            # Boost by popularity (log scale to prevent domination)
            {"field_value_factor": {
                "field": "popularity_score",
                "modifier": "log1p",
                "factor": 0.5
            }},
            # Boost by rating (only if sufficient reviews)
            {"script_score": {
                "script": "doc['total_reviews'].value > 10 ? doc['average_rating'].value * 2 : 5"
            }},
            # Recency boost (newer courses get slight boost)
            {"gauss": {
                "published_at": {
                    "origin": "now",
                    "scale": "180d",
                    "decay": 0.5
                }
            }}
        ],
        "score_mode": "sum",
        "boost_mode": "multiply"
    }

    # Apply filters
    if filters.get("category"):
        es_query["query"]["bool"]["filter"].append(
            {"term": {"category": filters["category"]}}
        )
    if filters.get("level"):
        es_query["query"]["bool"]["filter"].append(
            {"term": {"level": filters["level"]}}
        )
    if filters.get("price_range"):
        es_query["query"]["bool"]["filter"].append(
            {"range": {"price_cents": {
                "gte": filters["price_range"][0],
                "lte": filters["price_range"][1]
            }}}
        )
    if filters.get("language"):
        es_query["query"]["bool"]["filter"].append(
            {"term": {"language": filters["language"]}}
        )
    if filters.get("min_rating"):
        es_query["query"]["bool"]["filter"].append(
            {"range": {"average_rating": {"gte": filters["min_rating"]}}}
        )

    return es_query
```

### Recommendation Engine

```
Recommendation architecture:

+-------------------+     +--------------------+     +-------------------+
| User Activity     |     | Collaborative      |     | Content-Based     |
| Events (Kafka)    |---->| Filtering (CF)     |     | Filtering (CBF)   |
|                   |     |                    |     |                   |
| - enrollments     |     | User-User:         |     | Course features:  |
| - completions     |     |  Similar learners  |     |  - Category       |
| - searches        |     |  enrolled in X,    |     |  - Tags           |
| - views           |     |  also enrolled in Y|     |  - Level          |
| - ratings         |     |                    |     |  - Instructor     |
+-------------------+     | Item-Item:         |     |  - Description    |
                          |  Courses often     |     |    embeddings     |
                          |  enrolled together |     |                   |
                          +--------+-----------+     +--------+----------+
                                   |                          |
                          +--------v--------------------------v----------+
                          |            Hybrid Ranker                     |
                          |                                              |
                          |  score = w1 * cf_score                      |
                          |        + w2 * cbf_score                     |
                          |        + w3 * popularity_score              |
                          |        + w4 * recency_score                 |
                          |        + w5 * completion_probability        |
                          |                                              |
                          |  Personalization signals:                    |
                          |  - Learning history (completed topics)      |
                          |  - Skill gaps (started but not completed)   |
                          |  - Stated interests (onboarding survey)     |
                          |  - Career goal (if provided)               |
                          +---------------------+-----------------------+
                                                |
                          +---------------------v-----------------------+
                          |           Recommendation Cache              |
                          |  Redis: user:{id}:recommendations           |
                          |  TTL: 6 hours, refresh on new enrollment   |
                          +---------------------------------------------+

Collaborative filtering implementation:
  - Matrix factorization (ALS) on user-course enrollment matrix
  - User embedding (128-dim) + Course embedding (128-dim)
  - Retrained daily on Spark cluster
  - Approximate nearest neighbors (FAISS/Annoy) for real-time lookup

Content-based filtering:
  - Course description → sentence-transformers embedding (384-dim)
  - Category + tags + level → one-hot features
  - Cosine similarity between learner profile vector and course vectors
  - Profile vector = weighted average of enrolled course vectors
```

### Personalized Learning Paths

```
Learning path generation:

1. User selects a goal: "Become a Data Scientist"
2. System maps goal to skill graph:

   +----------+     +-----------+     +------------------+
   | Python   |---->| Statistics|---->| Machine Learning |
   | Basics   |     | & Prob.   |     | Fundamentals     |
   +----------+     +-----------+     +--------+---------+
                                               |
                         +---------------------+-----+
                         |                           |
                  +------v-------+           +-------v--------+
                  | Deep Learning|           | Data Viz &     |
                  | with PyTorch |           | Communication  |
                  +--------------+           +----------------+

3. For each node in the skill graph:
   - Recommend top-rated course matching the skill
   - Skip if learner has already completed equivalent course
   - Estimate time: sum of course durations

4. Output personalized learning path:
   {
     "goal": "Data Scientist",
     "estimated_hours": 180,
     "steps": [
       {"skill": "Python", "course_id": "crs_py101", "status": "completed"},
       {"skill": "Statistics", "course_id": "crs_stats201", "status": "in_progress"},
       {"skill": "ML Fundamentals", "course_id": "crs_ml_fund_001", "status": "locked"},
       ...
     ]
   }
```

---

## Deep Dive: Live Classes

### Real-Time Video Architecture

```html preview title="Real-Time Video Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Real-Time Video Architecture</title>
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
      --motion-total: 4480ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>Real-Time Video Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 612" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-elearning-platform-5-5-title 43-elearning-platform-5-5-desc">
        <title id="43-elearning-platform-5-5-title">Real-Time Video Architecture</title>
        <desc id="43-elearning-platform-5-5-desc">Sequence diagram for Real-Time Video Architecture illustrating relationships across Instructor (broadcaster), Signaling Server (WS), Learners (viewers), SFU (mediasoup / Janus).</desc>
        <defs>
          <pattern id="43-elearning-platform-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-elearning-platform-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-elearning-platform-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-elearning-platform-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-elearning-platform-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-elearning-platform-5-5-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="158" y1="108" x2="158" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="356" y1="108" x2="356" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="554" y1="108" x2="554" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="750" y1="108" x2="750" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Instructor to Signaling Server">
          <line class="dd-line-link" x1="158" y1="152" x2="356" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-5-5-arrow-link)"/>
          <rect class="dd-mask" x="203" y="133" width="108" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="257" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. CREATE SESSION</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Instructor to Signaling Server">
          <line class="dd-line-link" x1="158" y1="200" x2="356" y2="200" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-5-5-arrow-link)"/>
          <rect class="dd-mask" x="217" y="181" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="257" y="190" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. SDP OFFER</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Signaling Server to Learners">
          <line class="dd-line-muted" x1="356" y1="248" x2="554" y2="248" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-5-5-arrow)"/>
          <rect class="dd-mask" x="409" y="229" width="92" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. RELAY OFFER</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Learners to Signaling Server">
          <line class="dd-line-muted" x1="554" y1="296" x2="356" y2="296" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#43-elearning-platform-5-5-arrow)"/>
          <rect class="dd-mask" x="413" y="277" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="286" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. SDP ANSWER</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Signaling Server to Instructor">
          <line class="dd-line-accent" x1="356" y1="344" x2="158" y2="344" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-elearning-platform-5-5-arrow-accent)"/>
          <rect class="dd-mask" x="209" y="325" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="257" y="334" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">5. RELAY ANSWER</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Instructor to Learners">
          <line class="dd-line-link" x1="158" y1="392" x2="554" y2="392" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-5-5-arrow-link)"/>
          <rect class="dd-mask" x="195" y="373" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="257" y="382" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">6. EXCHANGE ICE CAN…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Instructor to SFU">
          <line class="dd-line-link" x1="158" y1="440" x2="750" y2="440" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-5-5-arrow-link)"/>
          <rect class="dd-mask" x="195" y="421" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="257" y="430" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">7. PUBLISH SIMULCAS…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: SFU to Learners">
          <line class="dd-line-muted" x1="750" y1="488" x2="554" y2="488" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-5-5-arrow)"/>
          <rect class="dd-mask" x="590" y="469" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="652" y="478" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAN-OUT APPROPRIATE…</text>
        </g>
        <rect class="dd-mask" x="88" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="88" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="96" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="112" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="158" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Instructor</text>
        <text class="dd-txt-muted" x="158" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">broadcaster</text>
        <rect class="dd-mask" x="284" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="284" y="32" width="144" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="292" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="306" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="356" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Signaling Server</text>
        <text class="dd-txt-muted" x="356" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WS</text>
        <rect class="dd-mask" x="484" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="484" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="492" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="506" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="554" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Learners</text>
        <text class="dd-txt-muted" x="554" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">viewers</text>
        <rect class="dd-mask" x="680" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="680" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="688" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="702" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="750" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SFU</text>
        <text class="dd-txt-muted" x="750" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">mediasoup / Janus</text>
        <line class="dd-rule" x1="40" y1="560" x2="920" y2="560" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="576" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="592" x2="68" y2="592" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#43-elearning-platform-5-5-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="592" x2="212" y2="592" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#43-elearning-platform-5-5-arrow)"/>
        <text class="dd-txt-muted" x="220" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="592" x2="352" y2="592" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-elearning-platform-5-5-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

### Live Chat & Interaction

```
Live class features:

+---------------------+     +-------------------+     +--------------------+
| Chat Service        |     | Q&A Service       |     | Poll Service       |
| (WebSocket)         |     |                   |     |                    |
| - Real-time messages|     | - Submit question |     | - Instructor       |
| - Emoji reactions   |     | - Upvote          |     |   creates poll     |
| - Rate limiting     |     | - Instructor pins |     | - Learners vote    |
|   (5 msg/10 sec)   |     | - Answer live     |     | - Real-time results|
| - Moderation filter |     | - Sort by votes   |     | - Timed auto-close |
+---------------------+     +-------------------+     +--------------------+

Chat message flow:
  1. Learner sends message via WebSocket
  2. Server validates (rate limit, content filter)
  3. Broadcast to all connected clients via Redis Pub/Sub
  4. Persist to time-series store (for replay)
  5. Messages older than 24h archived to cold storage

Screen sharing:
  - Uses WebRTC getDisplayMedia() API
  - Instructor shares screen as additional video track
  - SFU forwards screen share track to all viewers
  - Viewers see screen + instructor camera (picture-in-picture)
```

### Recording & Replay

```
Recording pipeline:

1. SFU records instructor media streams (audio + video + screen share)
2. Composite recording:
   - Merge camera + screen share into single video
   - Layout: screen share (80%) + camera PIP (20%)
   - Chat overlay (optional, timestamped)
3. Post-processing:
   - Transcode to standard renditions (1080p, 720p, 480p)
   - Generate HLS manifest
   - Auto-generate subtitles (same ASR pipeline as pre-recorded)
4. Publish as a regular lesson in the course
5. Learners who missed the live session can watch the recording

Recording storage:
  - Raw recording: ~2 GB/hour (1080p)
  - Transcoded (3 renditions): ~4.5 GB/hour
  - Retention: permanent (becomes course content)
```

### Scheduling & Attendance

```python
# Live session scheduling (pseudocode)
def schedule_live_session(course_id, instructor_id, session_data):
    session = create_live_session({
        "session_id": generate_id(),
        "course_id": course_id,
        "instructor_id": instructor_id,
        "title": session_data.title,
        "scheduled_start": session_data.start_time,
        "scheduled_end": session_data.end_time,
        "timezone": session_data.timezone,
        "max_participants": session_data.max_participants or 500,
        "status": "scheduled"
    })

    # Schedule notifications
    enrolled_learners = fetch_enrolled_learners(course_id)
    for learner in enrolled_learners:
        schedule_notification(learner.learner_id, {
            "type": "live_session_scheduled",
            "session_id": session.session_id,
            "send_at": session_data.start_time - timedelta(hours=24)
        })
        schedule_notification(learner.learner_id, {
            "type": "live_session_reminder",
            "session_id": session.session_id,
            "send_at": session_data.start_time - timedelta(minutes=15)
        })

    # Add to calendar feed
    update_course_calendar(course_id, session)

    return session

# Attendance tracking
def track_attendance(session_id, learner_id, event_type):
    # event_type: "joined", "left", "rejoined"
    log_attendance_event(session_id, learner_id, event_type, now())

    if event_type == "joined":
        increment_active_participants(session_id)
    elif event_type == "left":
        decrement_active_participants(session_id)

# Post-session: compute attendance summary
def compute_attendance_summary(session_id):
    events = fetch_attendance_events(session_id)
    session = fetch_session(session_id)
    total_duration = (session.actual_end - session.actual_start).total_seconds()

    attendance = {}
    for learner_id, learner_events in group_by_learner(events):
        present_seconds = compute_present_time(learner_events)
        attendance[learner_id] = {
            "present_seconds": present_seconds,
            "present_percentage": (present_seconds / total_duration) * 100,
            "attended": (present_seconds / total_duration) >= 0.75  # 75% threshold
        }

    return attendance
```

---

## Deep Dive: Instructor Analytics

### Revenue Dashboard

```
Instructor revenue data model:

+--------------------+     +---------------------+     +--------------------+
| Enrollments        |     | Revenue Events      |     | Payouts            |
| (source of truth)  |---->| (calculated)        |---->| (monthly)          |
+--------------------+     +---------------------+     +--------------------+

Revenue calculation:
  Gross revenue       = sum(price_paid) for all enrollments in period
  Platform fee        = gross_revenue * platform_rate (e.g., 37% for Udemy organic)
  Instructor share    = gross_revenue - platform_fee
  Refund deductions   = sum(refunded_amount) in period
  Net instructor rev  = instructor_share - refund_deductions
  Tax withholding     = net_revenue * tax_rate (varies by country)
  Payout amount       = net_revenue - tax_withholding

Dashboard queries:
  - Revenue by course (last 30/90/365 days)
  - Revenue trend (daily/weekly/monthly chart)
  - Revenue by country (geo breakdown)
  - Revenue by referral source (organic, paid ads, affiliate)
  - Refund rate per course
  - Coupon usage and discount impact
  - Lifetime revenue
```

### Engagement Metrics

```
Key instructor metrics:

+--------------------------+-------------------------------------------+
| Metric                   | Calculation                               |
+--------------------------+-------------------------------------------+
| Enrollment rate          | enrollments / course_page_views           |
| Completion rate          | completed_enrollments / total_enrollments |
| Average watch time       | total_watch_seconds / total_enrollments   |
| Drop-off by lesson       | % who completed lesson N but not N+1     |
| Quiz pass rate           | passed_attempts / total_attempts          |
| Avg quiz score           | sum(scores) / count(attempts)             |
| Review sentiment         | NLP sentiment score on review text        |
| Response time (Q&A)      | avg time instructor replies to questions  |
| Student satisfaction     | avg_rating weighted by recency            |
| Repeat enrollment rate   | learners who enroll in 2+ courses         |
+--------------------------+-------------------------------------------+

Drop-off analysis (critical for instructors):

Lesson #     Viewers    Drop-off %    Cumulative %
   1          10,000       -             100%
   2           8,500      15%             85%
   3           7,800       8%             78%
   4           7,600       3%             76%
   5           5,200      32%   <-- RED FLAG: investigate this lesson
   6           5,000       4%             50%
   ...

Action: Instructor sees lesson 5 has abnormal drop-off.
Possible causes: too difficult, too long, poor audio, boring content.
Platform suggests: "Lesson 5 has 32% drop-off. Consider splitting it
into shorter segments or adding an interactive exercise."
```

### A/B Testing Course Content

```python
# Course content A/B testing (pseudocode)
def create_content_experiment(course_id, instructor_id, experiment):
    """
    Example: Test two different lesson orders, or two promo videos.
    """
    exp = {
        "experiment_id": generate_id(),
        "course_id": course_id,
        "type": experiment.type,          # "promo_video", "lesson_order", "pricing"
        "variants": [
            {"variant_id": "A", "config": experiment.variant_a},
            {"variant_id": "B", "config": experiment.variant_b}
        ],
        "traffic_split": [50, 50],
        "primary_metric": experiment.metric,  # "enrollment_rate", "completion_rate"
        "min_sample_size": 1000,
        "status": "running",
        "started_at": now()
    }

    return exp

import hashlib

def assign_variant(experiment_id, learner_id):
    """Deterministic cross-process assignment using SHA-256 (not PYTHONHASHSEED-randomized hash())."""
    hash_input = f"{experiment_id}:{learner_id}"
    digest = hashlib.sha256(hash_input.encode("utf-8")).digest()
    bucket = int.from_bytes(digest[:4], "big") % 100
    if bucket < 50:
        return "A"
    else:
        return "B"

def evaluate_experiment(experiment_id):
    """Check if experiment has reached statistical significance."""
    exp = fetch_experiment(experiment_id)
    results_a = fetch_variant_results(experiment_id, "A")
    results_b = fetch_variant_results(experiment_id, "B")

    # Chi-squared test for conversion rates
    chi2, p_value = chi_squared_test(
        [results_a.conversions, results_a.total - results_a.conversions],
        [results_b.conversions, results_b.total - results_b.conversions]
    )

    rate_a = results_a.conversions / results_a.total
    rate_b = results_b.conversions / results_b.total
    significant = p_value < 0.05 and min(results_a.total, results_b.total) >= exp.min_sample_size

    return {
        "variant_a": {"rate": rate_a, "n": results_a.total},
        "variant_b": {"rate": rate_b, "n": results_b.total},
        "p_value": p_value,
        "significant": significant,
        "winner": ("A" if rate_a > rate_b else "B") if significant else None
    }
```

---

## Deep Dive: Offline Access

### Content Download Architecture

```
+------------------+     +-------------------+     +--------------------+
| Download Manager |     | DRM License       |     | Sync Manager       |
| (Mobile Client)  |     | Server            |     | (Client)           |
+--------+---------+     +---------+---------+     +---------+----------+
         |                         |                         |
         | 1. Request download     |                         |
         |   manifest for course   |                         |
         +------------------------>|                         |
         |                         |                         |
         | 2. Return manifest:     |                         |
         |   - Video segment URLs  |                         |
         |   - Subtitle URLs       |                         |
         |   - Resource URLs       |                         |
         |   - DRM offline license |                         |
         |<------------------------+                         |
         |                         |                         |
         | 3. Download in background                         |
         |   (prioritize next unwatched lesson)              |
         |                         |                         |
         | 4. Store encrypted on device                      |
         |   (AES-256, DRM-protected)                        |
         |                         |                         |
         |                    (device goes offline)          |
         |                         |                         |
         | 5. Play offline using                             |
         |   cached DRM license                              |
         |   (license valid 30 days)                         |
         |                         |                         |
         |                    (device comes online)          |
         |                         |                         |
         | 6. Sync progress        |                         |
         +-------------------------------------------------->|
         |                         |  7. Merge progress      |
         |                         |     (last-write-wins    |
         |                         |      per lesson)        |
         |                         |<------------------------+
```

### DRM for Offline Content

```
Offline DRM strategy:

1. License acquisition (while online):
   - Client requests offline license for course
   - DRM server issues license with constraints:
     {
       "license_type": "offline",
       "valid_for_days": 30,
       "max_plays": "unlimited",
       "hdcp_required": false,
       "resolution_cap": "720p",    // cap offline quality to save storage
       "renewal_url": "https://drm.example.com/renew"
     }

2. Content encryption:
   - Videos encrypted with AES-128 CTR mode
   - Each rendition has unique content key
   - Keys stored in device secure enclave (iOS Keychain / Android Keystore)

3. Playback:
   - Player requests decryption key from local license store
   - If license valid → decrypt and play
   - If license expired → prompt to go online and renew

4. License renewal:
   - When device comes online, auto-renew licenses
   - If enrollment is still active → renew for 30 more days
   - If enrollment expired/refunded → revoke license, delete content

Platform-specific DRM:
  iOS:     FairPlay Streaming (offline HLS)
  Android: Widevine L1/L3 (offline DASH)
  Web:     No offline support (or PWA with limited caching)
```

### Progress Sync on Reconnect

```python
# Offline progress sync (pseudocode)
class OfflineProgressSync:
    def __init__(self):
        self.local_db = SQLiteDatabase("progress.db")  # device local storage

    def record_progress_offline(self, enrollment_id, lesson_id, position, completed):
        """Store progress locally when offline."""
        self.local_db.upsert("lesson_progress", {
            "enrollment_id": enrollment_id,
            "lesson_id": lesson_id,
            "video_position_sec": position,
            "completed": completed,
            "updated_at": now_iso(),
            "synced": False
        })

    def sync_when_online(self):
        """Batch sync all unsynced progress to server."""
        unsynced = self.local_db.query(
            "SELECT * FROM lesson_progress WHERE synced = FALSE"
        )

        if not unsynced:
            return

        # Batch API call
        response = api_call("POST /v1/progress/batch-sync", {
            "updates": [
                {
                    "enrollment_id": row.enrollment_id,
                    "lesson_id": row.lesson_id,
                    "video_position_sec": row.video_position_sec,
                    "completed": row.completed,
                    "client_timestamp": row.updated_at
                }
                for row in unsynced
            ]
        })

        # Server-side merge: last-write-wins based on client_timestamp
        # Mark synced locally
        for result in response.results:
            if result.status == "accepted":
                self.local_db.update("lesson_progress",
                    {"synced": True},
                    where={"lesson_id": result.lesson_id}
                )

    def get_storage_usage(self):
        """Report device storage used by downloaded content."""
        total_bytes = sum(
            file.size for file in self.local_db.query(
                "SELECT size FROM downloaded_content"
            )
        )
        return {
            "total_bytes": total_bytes,
            "total_gb": round(total_bytes / (1024**3), 2),
            "by_course": self.local_db.query(
                "SELECT course_id, SUM(size) as bytes "
                "FROM downloaded_content GROUP BY course_id"
            )
        }
```

### Storage Management

```
Mobile storage management:

Settings:
  - Max storage allocation: configurable (default 5 GB)
  - Download quality: Low (360p, ~150 MB/hr), Medium (480p, ~400 MB/hr),
                      High (720p, ~1 GB/hr)
  - Auto-download: next 3 unwatched lessons (on WiFi only)
  - Auto-cleanup: delete completed lessons after 7 days

Smart download priorities:
  1. Currently enrolled, actively studying courses
  2. Next unwatched lesson in each active course
  3. Downloadable resources (PDFs, slides)
  4. Subtitle files (tiny, always download)

Storage low warning:
  When device storage < 1 GB:
  - Pause auto-downloads
  - Suggest cleanup of completed content
  - Show per-course storage breakdown with delete option

Estimated storage per course:
  10-hour course at 480p ≈ 4 GB video + 50 MB resources
  10-hour course at 360p ≈ 1.5 GB video + 50 MB resources
```

---

## Scaling Strategy

### CDN for Global Delivery

```
CDN topology:

                        +------ Origin (S3) ------+
                        |  Video segments          |
                        |  HLS/DASH manifests      |
                        |  Static assets           |
                        +-----------+--------------+
                                    |
                     +--------------+--------------+
                     |                             |
              +------v-------+             +-------v------+
              | Origin Shield|             | Origin Shield|
              | (US-East)    |             | (EU-West)    |
              +------+-------+             +-------+------+
                     |                             |
         +-----------+----------+       +----------+----------+
         |           |          |       |          |          |
    +----v--+  +----v---+ +----v--+ +--v----+ +---v---+ +---v---+
    | PoP   |  | PoP    | | PoP   | | PoP   | | PoP   | | PoP   |
    | US-E  |  | US-W   | | SA    | | EU-W  | | AP-SE | | AP-NE |
    +-------+  +--------+ +-------+ +-------+ +-------+ +-------+
     ~200ms     ~180ms      ~250ms    ~150ms    ~200ms    ~180ms
     to origin  to origin   to origin to origin to origin to origin

Cache hit ratio targets:
  Video segments:    > 95% (immutable content, long TTL)
  Manifests:         > 80% (short TTL, frequently accessed)
  Course thumbnails: > 99% (small, very frequently accessed)
  Overall:           > 90%

Cache warming:
  - When a popular course launches, pre-warm edge caches
  - Push first 3 lessons to all PoPs proactively
  - Use predictive warming based on enrollment surge patterns
```

### Database Sharding Strategy

```
Sharding plan:

+------------------------+---------------------+---------------------------+
| Table                  | Shard Key           | Strategy                  |
+------------------------+---------------------+---------------------------+
| courses                | No sharding needed  | Single primary + replicas |
|                        |                     | (500K rows, fits easily)  |
+------------------------+---------------------+---------------------------+
| enrollments            | learner_id          | Hash-based, 16 shards     |
|                        |                     | (500M rows, growing)      |
+------------------------+---------------------+---------------------------+
| lesson_progress        | enrollment_id       | Hash-based, 32 shards     |
|                        |                     | (10B+ rows, write-heavy)  |
+------------------------+---------------------+---------------------------+
| quiz_attempts          | enrollment_id       | Hash-based, 16 shards     |
|                        |                     | (co-located with progress)|
+------------------------+---------------------+---------------------------+
| reviews                | course_id           | Hash-based, 8 shards      |
|                        |                     | (reads by course)         |
+------------------------+---------------------+---------------------------+
| certificates           | No sharding needed  | Single primary + replicas |
|                        |                     | (73M rows/year, reads OK) |
+------------------------+---------------------+---------------------------+

Cross-shard query handling:
  - "Get all enrollments for a learner": single shard (sharded by learner_id)
  - "Get all enrollments for a course": scatter-gather across all shards
    → mitigate with materialized view in analytics DB (ClickHouse)
  - "Get progress for an enrollment": single shard (co-located)
```

### Handling Peak Enrollment (Course Launch)

```
Course launch traffic pattern:

      Enrollments/min
           |
    2000   |              *
           |            *   *
    1500   |          *       *
           |        *           *
    1000   |      *               *
           |    *                   *
     500   |  *                       *    *    *    *
           |*                               *    *
         --+--+--+--+--+--+--+--+--+--+--+--+--+--+--> time
           0  5  10 15 20 25 30 35 40 45 50 55 60 min
              ^
              Course launch announcement

Scaling measures:
  1. Pre-scale: instructor announces launch date →
     auto-scale API servers 2x, warm CDN caches
  2. Enrollment queue: during peak, enrollment requests go to
     Kafka queue → processed async → confirmation sent via push
  3. Payment processing: use Stripe's idempotency keys to handle
     retries safely during load spikes
  4. Course page caching: Redis cache course metadata with 60s TTL
     (stale reads acceptable for catalog)
  5. Rate limiting: 10 enrollments/minute per user (prevent bots)
  6. Video pre-warming: push first lesson to CDN edge before launch
```

### Caching Strategy

```
Cache layer architecture:

+---------------------------+----------+--------+-----------------------------+
| Data                      | Store    | TTL    | Invalidation                |
+---------------------------+----------+--------+-----------------------------+
| Course metadata           | Redis    | 5 min  | Event: course.updated       |
| Course catalog page       | CDN      | 60 sec | Purge on publish            |
| Lesson video manifest     | CDN      | 5 sec  | Version in URL              |
| Video segments            | CDN      | 1 year | Immutable (unique URLs)     |
| User session              | Redis    | 30 min | Sliding expiry              |
| Enrollment status         | Redis    | 10 min | Event: enrollment.created   |
| Progress (per lesson)     | Redis    | 1 hr   | Write-through on update     |
| Search results            | Redis    | 2 min  | Evict on reindex            |
| Recommendations           | Redis    | 6 hr   | Refresh on new enrollment   |
| Instructor analytics      | Redis    | 15 min | Refresh on demand           |
| Quiz questions (per quiz) | Redis    | 1 hr   | Event: quiz.updated         |
| Leaderboard               | Redis    | 5 min  | Sorted set, ZINCRBY         |
+---------------------------+----------+--------+-----------------------------+

Write-behind pattern for progress:
  1. Client sends progress update
  2. Write to Redis immediately (fast response)
  3. Background worker flushes Redis → PostgreSQL every 30 seconds
  4. If Redis crashes, lose at most 30 seconds of progress data (acceptable)
  5. On read: Redis cache hit → return; miss → read from DB → populate cache
```

---

## Deployment Architecture

```html preview title="Deployment Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Deployment Architecture</title>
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
      max-width: 1120px;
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
    svg { display: block; width: 100%; min-width: 1120px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Deployment Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1120 668" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-elearning-platform-6-6-title 43-elearning-platform-6-6-desc">
        <title id="43-elearning-platform-6-6-title">Deployment Architecture</title>
        <desc id="43-elearning-platform-6-6-desc">Architecture diagram for Deployment Architecture illustrating relationships across ALB (Application Load Balancer), EKS Cluster (Kubernetes) Course Svc | Video Svc | Progress Svc | Quiz Engine Cert Svc | Search Svc | Not</desc>
        <defs>
          <pattern id="43-elearning-platform-6-6-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-elearning-platform-6-6-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-elearning-platform-6-6-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-elearning-platform-6-6-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-elearning-platform-6-6-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-elearning-platform-6-6-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="64" width="248" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="68" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="77" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: AP-SOUTHEAST-1</text>
        <rect class="dd-zone" x="544" y="48" width="264" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="556" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="622" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SHARED GLOBAL SERVICES</text>
        <path class="dd-line-accent" d="M 938,160 V 204 Q 938,212 930,212 H 704 Q 696,212 696,220 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-elearning-platform-6-6-arrow-accent)"/>
        <path class="dd-line-muted" d="M 700,380 V 408 Q 700,416 692,416 H 670 Q 662,416 662,424 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 432,156 V 220 Q 432,228 424,228 H 424 Q 416,228 416,236 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 420,372 V 432 H 424 V 508" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-6-6-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 938,160 V 204 Q 938,212 930,212 H 704 Q 696,212 696,220 V 296"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: ALB (Application Load Balancer), ALB, Same read-replica pattern as EU-W">
          <rect class="dd-mask" x="844" y="92" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="844" y="92" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="852" y="98" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="868" y="107" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="938" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ALB (Application Load</text>
          <text class="dd-txt-ink" x="938" y="145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Balancer)</text>
          <rect class="dd-mask" x="356" y="92" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="92" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="98" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="380" y="107" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="432" y="135" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ALB</text>
          <rect class="dd-mask" x="88" y="92" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="92" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="98" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="107" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="196" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Same read-replica pattern</text>
          <text class="dd-txt-ink" x="196" y="145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">as EU-West-1</text>
          <rect class="dd-mask" x="560" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="560" y="76" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="568" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="586" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="676" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CloudFront (CDN, 200+ PoPs)</text>
          <text class="dd-txt-ink" x="676" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">| Route 53 (DNS + latency r…</text>
          <text class="dd-txt-muted" x="676" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">S3 (Video + Assets) | SES/SNS (Email</text>
          <text class="dd-txt-muted" x="676" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Push) | MediaConvert (Transcoding…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: EKS Cluster (Kubernetes), EKS Cluster (read replicas of all services)">
          <rect class="dd-mask" x="580" y="296" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="580" y="296" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="588" y="302" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="604" y="311" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="696" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EKS Cluster (Kubernetes)</text>
          <text class="dd-txt-muted" x="696" y="353" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Course Svc | Video Svc | Progress Svc</text>
          <text class="dd-txt-muted" x="696" y="366" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">| Quiz Engine · Cert Svc | Search Sv…</text>
          <text class="dd-wm-accent" x="804" y="374" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="304" y="304" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="304" y="304" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="312" y="310" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="326" y="319" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="416" y="342" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EKS Cluster (read replicas</text>
          <text class="dd-txt-ink" x="416" y="357" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">of all services)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Data Layer:, RDS Read Replica">
          <rect class="dd-mask" x="548" y="500" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="548" y="500" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="556" y="506" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="574" y="515" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="662" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Data Layer:</text>
          <text class="dd-txt-muted" x="662" y="557" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">RDS (PG Primary) | Redis Cluster |</text>
          <text class="dd-txt-muted" x="662" y="570" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ES Cluster | Kafka Cluster</text>
          <rect class="dd-mask" x="344" y="508" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="508" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="514" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="366" y="523" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="420" y="551" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RDS Read Replica</text>
        </g>
        <line class="dd-rule" x1="40" y1="616" x2="1080" y2="616" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="632" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="644" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="652" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="644" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="652" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="644" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="652" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

---

## Common Interview Follow-ups

**Q: How do you handle video piracy and prevent unauthorized screen recording?**

Multi-layered approach: (1) DRM encryption (Widevine/FairPlay) prevents direct download of raw video files; (2) Forensic watermarking: embed an invisible, unique watermark per user session (learner_id + timestamp encoded into video frames using spread-spectrum technique). If a pirated copy surfaces, extract the watermark to identify the source account. (3) Token-based URL signing: video segment URLs expire after 4 hours and are tied to the user's session. (4) Concurrent stream limits: max 2 simultaneous streams per account. (5) HDCP enforcement on desktop for premium content. (6) Disable right-click and devtools detection (minor deterrent, not a real barrier). Trade-off: aggressive DRM hurts legitimate users (compatibility issues), so apply strict DRM only to premium/paid content, not free preview content.

**Q: How would you design the system to support coding exercises with real-time feedback?**

Two-tier architecture: (1) Client-side execution for simple exercises: use WebAssembly-compiled language runtimes (Pyodide for Python, QuickJS for JavaScript) that run entirely in the browser. Zero latency, no server cost, handles 80% of beginner exercises. (2) Server-side execution for complex exercises: use the sandboxed container approach (gVisor/Firecracker). Pre-warm a pool of containers per language (50 warm Python containers, 30 warm Java containers). Learner code submitted via WebSocket for sub-second feedback. Test cases run sequentially; stop on first failure for fast feedback. For database exercises: spin up ephemeral SQLite/PostgreSQL instances with pre-loaded schemas. Container pool auto-scales based on queue depth. Cost: ~$0.001 per code execution.

**Q: How do you handle instructor payouts across 190+ countries with different currencies and tax regulations?**

Use a payment processor like Stripe Connect or PayPal for Marketplaces as the foundation. (1) Each instructor onboards with identity verification (KYC) through Stripe Connect. (2) Revenue split calculated per transaction: platform takes 30-50% depending on referral source (organic vs. instructor-driven). (3) Monthly payout cycle: aggregate earnings, deduct refunds (30-day refund window), withhold applicable taxes (W-8BEN for non-US, 1099 for US instructors). (4) Currency handling: store all transactions in USD; convert to instructor's local currency at payout time using market rates. (5) Minimum payout threshold: $50 to reduce transaction costs. (6) Tax compliance: generate annual tax documents (1099-MISC for US, local equivalents). (7) Fraud detection: flag suspicious enrollment patterns (self-enrollment, fake accounts) before payout.

**Q: How would you implement peer-reviewed assignments at scale?**

Structured peer review workflow: (1) Learner submits assignment. (2) System assigns 3 random peer reviewers from learners who have completed the same assignment (ensures competency). (3) Reviewers receive anonymized submission + rubric with specific criteria (1-5 scale per criterion). (4) Deadline: 7 days to complete review. (5) Calibration: before reviewing peers, each reviewer grades a "gold standard" submission pre-graded by the instructor. If their grade deviates more than 20% from the instructor's grade, show the instructor's reasoning to calibrate them. (6) Final score: median of 3 peer scores (robust to outliers). If variance among reviewers is high (stddev > 1.5), escalate to instructor or TA. (7) Incentive: reviewing peers counts toward course progress (mandatory to unlock certificate). (8) Feedback quality: after receiving reviews, learners rate review helpfulness. Reviewers with consistently helpful ratings get priority in future assignment queues.

**Q: How do you ensure video content is accessible to learners with disabilities?**

WCAG 2.1 AA compliance across four pillars: (1) Captions: auto-generated via ASR (Whisper), then human-reviewed for top 100 courses. Support closed captions (toggleable) and open captions (burned in). Caption accuracy target: 98%+ for human-reviewed, 90%+ for auto-generated. (2) Audio descriptions: for visual-heavy content (diagrams, code walkthroughs), provide supplementary audio track describing what is on screen. (3) Keyboard navigation: all player controls accessible via keyboard. Tab order follows logical sequence. Visible focus indicators. (4) Screen reader support: ARIA labels on all interactive elements. Course structure exposed as semantic HTML headings. Progress announcements via aria-live regions. (5) Adjustable playback: speed control (0.5x to 2x), font size control for captions, high-contrast caption backgrounds. (6) Transcript: full searchable text transcript alongside every video, synchronized with playback. (7) Color contrast: all UI elements meet 4.5:1 contrast ratio minimum.

**Q: How would you handle a scenario where a popular instructor with 1M students suddenly deletes their account?**

This requires a careful policy and technical approach: (1) Soft delete with grace period: instructor account is deactivated, not deleted. 90-day grace period during which account can be reactivated. (2) Content preservation: all published courses remain accessible to enrolled learners indefinitely (this is in the ToS). Ownership transfers to the platform. (3) New enrollments: disable new enrollments for the instructor's courses after grace period. (4) Certificates: all previously issued certificates remain valid and verifiable. (5) Revenue: final payout processed for all earned revenue up to deactivation date. (6) Data deletion: after 90 days, delete instructor's personal data per GDPR/privacy requirements, but retain anonymized course content. (7) Communication: notify all enrolled learners via email that the instructor has left. Assign a "community TA" or mark Q&A as "unsupported by original instructor." (8) Prevent: large instructors get a dedicated partner manager who monitors account health signals (login frequency drop, support ticket escalation).

**Q: How do you design the system to support multiple pricing models (one-time purchase, subscription, enterprise licensing)?**

Flexible pricing engine: (1) One-time purchase: simplest model. Learner pays once, gets lifetime access to the course. Stored as a single enrollment record with `access_expires_at = NULL`. (2) Subscription (Coursera Plus model): monthly/annual fee for access to a catalog. Enrollment records have `access_expires_at` tied to subscription end date. Subscription service manages renewals via Stripe recurring billing. On cancellation, learners keep access until period end, then enrollments transition to "expired." (3) Enterprise licensing (B2B): company purchases seat licenses for employees. Admin portal for license management. SCORM/LTI integration for corporate LMS. Usage reporting and compliance tracking. SSO integration (SAML/OIDC). (4) Freemium: some courses are free (enrollment with `price_paid_cents = 0`), others require payment. Free courses serve as funnel for paid courses. (5) Implementation: pricing resolved at enrollment time by a Pricing Service that evaluates: course base price, active coupons, user's subscription status, enterprise agreement, promotional campaigns. Single enrollment table handles all models; the `payment_type` field distinguishes them.

**Q: What metrics would you track for platform health and business KPIs?**

Platform health: (1) Video start time P50/P95/P99 per CDN region (target: P95 < 2s). (2) Rebuffer ratio (target: < 0.5%). (3) API latency P50/P95/P99 per endpoint. (4) Error rate (5xx) per service (target: < 0.1%). (5) Progress sync success rate (target: > 99.9%). (6) Search latency and zero-result rate. (7) Transcode pipeline backlog (target: < 30 min from upload to ready). Business KPIs: (8) Monthly active learners (MAL) and DAL/MAL ratio (stickiness). (9) Enrollment conversion rate (visitor -> enrolled). (10) Course completion rate (overall and by category). (11) Net Promoter Score (NPS) from post-course survey. (12) Learner lifetime value (LTV) and customer acquisition cost (CAC). (13) Instructor supply: new courses/month, instructor churn rate. (14) Revenue: GMV, net revenue, revenue per learner, subscription renewal rate. (15) Content quality: average course rating trend, refund rate per course.

---

## Summary

### Key Architecture Decisions

| Decision         | Choice                           | Rationale                                         |
| ---------------- | -------------------------------- | ------------------------------------------------- |
| Video storage    | S3 + CDN (CloudFront)            | Cost-effective at petabyte scale, global delivery |
| Video streaming  | HLS + DASH adaptive bitrate      | Universal device support, bandwidth adaptation    |
| DRM              | Widevine + FairPlay              | Covers Android/Chrome + iOS/Safari                |
| Primary database | PostgreSQL (sharded)             | ACID for enrollments/payments, JSON support       |
| Progress writes  | Redis write-behind → PostgreSQL  | Handle 15K writes/sec with eventual consistency   |
| Search           | Elasticsearch                    | Full-text + faceted filtering + autocomplete      |
| Event bus        | Kafka                            | Decouple services, event sourcing for analytics   |
| Code execution   | gVisor sandboxed containers      | Secure isolation, multi-language support          |
| Recommendations  | Hybrid CF + CBF                  | Combines social signals with content similarity   |
| Certificates     | PDF + PNG + blockchain anchor    | Shareable, verifiable, tamper-evident             |
| Live classes     | WebRTC (SFU) + LL-HLS fallback   | Low latency for small groups, CDN scale for large |
| Offline          | Encrypted download + DRM license | Secure offline viewing with time-limited license  |

### Key Trade-offs

| Trade-off                | Option A                                    | Option B                                           | Decision                                                                                                                                    |
| ------------------------ | ------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Video latency vs. cost   | Dedicated streaming servers (low latency)   | CDN with HLS (higher latency, lower cost)          | CDN + HLS. 2-3s start time is acceptable for education. CDN cost savings at scale are significant.                                          |
| Progress consistency     | Synchronous DB write (strong consistency)   | Redis write-behind (eventual consistency)          | Write-behind. Losing 30s of progress data is acceptable. Handling 15K writes/sec synchronously is expensive.                                |
| Code execution security  | Full VM per execution (maximum isolation)   | gVisor containers (good isolation, lower overhead) | gVisor. 10x faster startup than full VMs. Security is sufficient for educational code execution.                                            |
| Grading approach         | All auto-graded (scalable, instant)         | Human grading available (accurate, slow)           | Hybrid. Auto-grade MCQ/code, human-grade essays. AI-assisted grading for short answers reduces manual load.                                 |
| Recommendation freshness | Real-time updates (expensive compute)       | Batch-computed daily (stale but cheap)             | Batch daily + event-triggered refresh on enrollment. Recommendations do not need second-level freshness.                                    |
| Offline DRM strictness   | Strict DRM, no downloads                    | Encrypted offline with 30-day license              | Encrypted offline. Mobile learners in emerging markets need offline access. 30-day license balances security and usability.                 |
| Live class architecture  | Pure WebRTC (low latency, limited scale)    | RTMP + CDN (high latency, unlimited scale)         | Tiered. WebRTC for < 500 participants, RTMP + LL-HLS for larger audiences. Most live classes are small.                                     |
| Subtitle generation      | Human-only (high accuracy, slow, expensive) | ASR auto-generated (fast, cheaper, less accurate)  | Auto-generated + human review for popular courses. ASR accuracy (Whisper) is sufficient for most content. Human review for top 100 courses. |
