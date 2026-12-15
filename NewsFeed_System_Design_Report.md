# Case Study / Lab Manual — System Design (24CSE0318)
## Project: NewsFeed, A Full-Stack Social Microblogging & Feed Platform

> **Note:** A print-ready academic PDF with all 13 rendered vector diagrams and exact page numbers has also been generated at [NewsFeed_System_Design_Report.pdf](file:///home/ishu/news/NewsFeed_System_Design_Report.pdf) (editable source: [NewsFeed_System_Design_Report.html](file:///home/ishu/news/NewsFeed_System_Design_Report.html)).

---

## Index
1. Problem Statement (Page 3)
2. Goals / Objectives (Page 4)
3. Functional and Non-Functional Requirements (Page 6)
4. High-Level Design (Page 8)
5. Detailed / Low-Level Design (Page 11)
6. Database Design (Page 18)
7. Network System Design (Page 23)
8. Conclusion and Future Improvements (Page 25)
9. APPENDIX I: Implemented API Design (Page 27)
10. APPENDIX II: Monitoring Design Aspects (Page 30)

---

## 1. Problem Statement
**NewsFeed** is a full-stack social microblogging and feed platform designed to let users publish short updates (up to 280 characters + up to 4 images/videos), follow creators, browse global (`for-you`) and personalized (`following`) feeds via cursor-based infinite scroll, like posts and comments, participate in nested discussions, search users, and receive notifications for follows, likes, comments, replies, and `@mentions`.

## 2. Goals / Objectives
- **Secure Authentication:** `bcrypt` (10 rounds) + JWT access/refresh tokens via `httpOnly` cookies and Bearer headers.
- **Media Handling:** `Multer` temp buffering + `Cloudinary` (`upload_large` 2 MB chunks for videos) + `fs.unlinkSync` cleanup.
- **Stable Feed & N+1 Mitigation:** `_id < cursor` keyset pagination (`limit + 1` lookahead) + batched `enrichPostsWithUserState`.
- **Atomic Integrity:** Compound unique indexes on `Like`, `Follow`, `Bookmark` + atomic `$inc` and floor-guarded `decrementCounter`.

## 3. Functional & Non-Functional Requirements
- **Functional:** User registration/login/logout/password-change, profile & avatar update, post create/delete/feed/detail, polymorphic likes, nested comments & subtree delete, follow/unfollow & suggestions, notifications inbox & unread badge.
- **Non-Functional:** Performance (cursor pagination + 2-query batch enrichment), Scalability (stateless horizontal path), Availability (CDN media + Replica Set failover), Reliability (unique indexes + `decrementCounter`), Security (JWT + ownership checks), Maintainability (modular MVC + React services/hooks).

## 4. High-Level Design
```mermaid
flowchart LR
    User["End User (Web Browser)"]
    NewsFeed["NewsFeed System (React 18, Express 5, MongoDB)"]
    Cloudinary["Cloudinary Media CDN (Image & Video Delivery)"]
    MongoDB["MongoDB Database (7 Mongoose Collections)"]

    User -->|"login, post, feed, like, comment, follow, notifications"| NewsFeed
    NewsFeed -->|"HTTPS JSON responses & rendered UI"| User
    NewsFeed -->|"upload / upload_large / destroy media"| Cloudinary
    Cloudinary -->|"secure_url & CDN media delivery"| User
    NewsFeed -->|"CRUD queries & atomic $inc updates"| MongoDB
```

```mermaid
flowchart TB
    User["NewsFeed User (Web Browser)"]
    subgraph Client["React 18 Frontend (Vite :3000)"]
        Pages["Pages: Home, Explore, PostDetail, Profile, Notifications, Settings, Login/Register"]
        Hooks["Hooks & Context: AuthContext, useFeed (AbortController), useInfiniteScroll"]
        Axios["Axios Client (api.js): withCredentials, Bearer Token, 401 Handler"]
        Pages --> Hooks --> Axios
    end
    subgraph Server["Node.js ESM + Express 5 Backend (:8000)"]
        MW["Global Middleware: cors, json, urlencoded, static ../public, cookieParser"]
        AuthMW["Auth Middleware: auth() & optionalAuth() (jwt.verify + User.findById)"]
        UploadMW["Multer Disk Storage: backend/public/temp"]
        UserCtrl["User & Follow Controllers (Profile, Auth, Search, Follow)"]
        PostCtrl["Post Controller + postEnrichment.js + counters.js"]
        InteractCtrl["Like, Comment & Notification Controllers + notification.helper.js"]
        MW --> AuthMW
        AuthMW --> UploadMW
        AuthMW --> UserCtrl
        AuthMW --> PostCtrl
        AuthMW --> InteractCtrl
        UploadMW --> PostCtrl
        UploadMW --> UserCtrl
    end
    subgraph Storage["Persistence & External Media"]
        DB[("MongoDB: User, Post, Comment, Like, Follow, Bookmark, Notification")]
        CDN["Cloudinary CDN (upload, upload_large, destroy)"]
    end

    User --> Pages
    Axios -->|"HTTP/JSON & Multipart FormData (/api/v1/*)"| MW
    UserCtrl --> DB
    PostCtrl --> DB
    InteractCtrl --> DB
    PostCtrl --> CDN
    UserCtrl --> CDN
```

## 5. Detailed / Low-Level Design
### 5.1 DFD Level 0 & Level 1
```mermaid
flowchart LR
    User["User"]
    Sys(("0: NewsFeed System"))

    User -->|"register / login, profile, post & media, feed/search, like/comment/follow"| Sys
    Sys -->|"auth status, enriched feed, post & comments, counts, notifications & errors"| User
```

```mermaid
flowchart TB
    User["User"]
    P1(("1.0 Auth & Profile"))
    P2(("2.0 Post & Feed Mgmt"))
    P3(("3.0 Social Interactions"))
    P4(("4.0 Notifications"))

    D1[("D1 User")]
    D2[("D2 Post")]
    D3[("D3 Comment / Like / Follow / Bookmark")]
    D4[("D4 Notification")]
    Ext["Cloudinary CDN"]

    User -->|"credentials, profile, avatar"| P1
    User -->|"create/delete post, feed cursor, search"| P2
    User -->|"like, comment, reply, follow"| P3
    User -->|"fetch unread/list, mark read, delete"| P4

    P1 <--> D1
    P1 -->|"upload avatar"| Ext
    P2 <--> D2
    P2 -->|"enrichment & following filter"| D3
    P2 -->|"upload/delete media"| Ext
    P2 -->|"mention alerts"| D4
    P3 <--> D3
    P3 -->|"$inc / decrementCounter"| D2
    P3 -->|"$inc followers/following"| D1
    P3 -->|"create / revoke notifications"| D4
    P4 <--> D4
```

### 5.2 Class Diagram
```mermaid
classDiagram
    class AuthMiddleware {
        +extractToken(req) String
        +auth(req, res, next) void
        +optionalAuth(req, res, next) void
    }
    class User {
        +ObjectId _id
        +String username
        +String email
        +String password
        +String name
        +String avatarUrl
        +String bio
        +Number followersCount
        +Number followingCount
        +String refreshToken
        +isPasswordCorrect(password) Boolean
        +generateAccessToken() String
        +generateRefreshToken() String
    }
    class Post {
        +ObjectId _id
        +ObjectId authorId
        +String content
        +String[] media
        +String[] tags
        +Number likeCount
        +Number commentCount
    }
    class Comment {
        +ObjectId _id
        +ObjectId postId
        +ObjectId authorId
        +String content
        +ObjectId parentCommentId
        +Number likeCount
    }
    class Like {
        +ObjectId _id
        +ObjectId userId
        +String targetType
        +ObjectId targetId
    }
    class Follow {
        +ObjectId _id
        +ObjectId followerId
        +ObjectId followeeId
    }
    class Notification {
        +ObjectId _id
        +ObjectId userId
        +String type
        +ObjectId initiatorId
        +ObjectId targetId
        +Boolean read
    }
    class Bookmark {
        +ObjectId _id
        +ObjectId userId
        +ObjectId postId
    }

    AuthMiddleware ..> User : verifies req.user
    User "1" --> "0..*" Post : authors
    Post "1" --> "0..*" Comment : contains
    Comment "0..1" --> "0..*" Comment : replies
    User "1" --> "0..*" Like : creates
    User "1" --> "0..*" Follow : follows/followedBy
    User "1" --> "0..*" Notification : receives/initiates
    User "1" --> "0..*" Bookmark : saves
```

### 5.3 Use Case Diagram
```mermaid
flowchart LR
    User["User (Actor)"]
    subgraph System["NewsFeed System"]
        UC1(["Register & Login (JWT + Cookies)"])
        UC2(["View & Update Profile / Avatar / Password"])
        UC3(["Browse For-You & Following Feeds"])
        UC4(["Create Post (Text + up to 4 Media)"])
        UC5(["Delete Own Post (Cascading Cleanup)"])
        UC6(["Toggle Like on Post or Comment"])
        UC7(["Add, Reply, Edit & Delete Comments"])
        UC8(["Follow / Unfollow & View Connections"])
        UC9(["Search Users & View Suggested Creators"])
        UC10(["View, Mark Read & Delete Notifications"])
    end

    User --> UC1
    User --> UC2
    User --> UC3
    User --> UC4
    User --> UC5
    User --> UC6
    User --> UC7
    User --> UC8
    User --> UC9
    User --> UC10
```

### 5.4 Activity Diagram (Create Post)
```mermaid
flowchart TD
    Start(["User clicks Post in PostComposer"]) --> AuthCheck{"Authenticated (Valid JWT)?"}
    AuthCheck -->|"No"| Err401(["Return 401 Unauthorized"])
    AuthCheck -->|"Yes"| MulterStep["Multer writes files to backend/public/temp"]
    MulterStep --> HasFiles{"Media files present?"}
    HasFiles -->|"Yes"| UploadLoop["Loop files: uploadoncloudinary (video: 2MB chunks) + fs.unlinkSync"]
    UploadLoop --> UploadOK{"All uploads succeeded?"}
    UploadOK -->|"No"| Err500(["Return 500 ApiError"])
    UploadOK -->|"Yes"| ValidateBody
    HasFiles -->|"No"| ValidateBody{"Content or media non-empty?"}
    ValidateBody -->|"No"| Err400(["Return 400 ApiError"])
    ValidateBody -->|"Yes"| SavePost["Post.create (enforces <= 280 chars & <= 4 media)"]
    SavePost --> Mentions["extractMentions & Notification.insertMany (type: mention)"]
    Mentions --> Done(["Return 201 Created + prepend post in Home UI"])
```

### 5.5 Sequence Diagrams
```mermaid
sequenceDiagram
    actor User
    participant Frontend as React AuthContext / api.js
    participant AuthMW as auth Middleware
    participant Ctrl as user.controller.js
    participant DB as MongoDB (User)

    User->>Frontend: Submit login identifier + password
    Frontend->>Ctrl: POST /api/v1/users/login (withCredentials: true)
    Ctrl->>DB: User.findOne({ $or: [email, username] })
    DB-->>Ctrl: User doc
    Ctrl->>Ctrl: bcrypt.compare() + sign accessToken (1d) & refreshToken (15d)
    Ctrl->>DB: Persist refreshToken on User
    Ctrl-->>Frontend: 200 OK + httpOnly cookies + JSON { user, accessToken, refreshToken }
    Frontend->>Frontend: Save user & accessToken in localStorage

    User->>Frontend: Trigger protected action
    Frontend->>AuthMW: Request + Cookies + Authorization Bearer
    AuthMW->>AuthMW: jwt.verify(ACCESS_TOKEN_SECRET)
    alt Token valid
        AuthMW->>DB: User.findById(decode._id).select("-password -refreshToken")
        DB-->>AuthMW: req.user
        AuthMW-->>Ctrl: next() -> Execute controller
    else Token invalid or expired
        AuthMW-->>Frontend: 401 Unauthorized
        Frontend->>Frontend: Clear localStorage & dispatch auth:unauthorized
    end
```

```mermaid
sequenceDiagram
    actor User
    participant UI as PostComposer.jsx
    participant API as Express + auth + Multer
    participant Ctrl as newpostandvideo
    participant Cloud as Cloudinary.js
    participant DB as MongoDB (Post, User, Notification)

    User->>UI: Enter text and/or select media
    UI->>API: POST /api/v1/posts (FormData, timeout 180s)
    API->>API: auth verifies JWT -> Multer saves temp files to public/temp
    API->>Ctrl: Hand off req.files & req.body
    loop For each file in filesToUpload
        Ctrl->>Cloud: uploadoncloudinary(file.path, video or auto)
        Cloud-->>Ctrl: secure_url (fs.unlinkSync removes temp file)
    end
    Ctrl->>DB: Post.create({ authorId, content, media: mediaUrls })
    DB-->>Ctrl: Saved Post
    Ctrl->>DB: populate("authorId") & notifyMentionedUsers()
    Ctrl-->>UI: 201 Created { ...postData, isLiked: false, isBookmarked: false }
```

```mermaid
sequenceDiagram
    actor User
    participant Hook as useFeed.js / Feed.jsx
    participant OptAuth as optionalAuth
    participant Ctrl as getallpost
    participant Enrich as postEnrichment.js
    participant DB as MongoDB

    User->>Hook: Load / switch tab (for-you or following) / scroll sentinel
    Hook->>Hook: Abort prior in-flight request via AbortController
    Hook->>OptAuth: GET /api/v1/posts/feed?type=...&cursor=...&limit=10
    OptAuth->>Ctrl: Attach req.user if JWT valid, else null
    opt type == "following" and authenticated
        Ctrl->>DB: Follow.find({ followerId }).distinct("followeeId")
        DB-->>Ctrl: followeeIds[]
    end
    Ctrl->>DB: Post.find({ ...filter, _id: { $lt: cursor } }).sort({ _id: -1 }).limit(limit + 1)
    DB-->>Ctrl: docs[]
    Ctrl->>Enrich: enrichPostsWithUserState(pageDocs, req.user._id)
    par Batch N+1 prevention
        Enrich->>DB: Like.find({ userId, targetType: "post", targetId: { $in: postIds } })
    and
        Enrich->>DB: Bookmark.find({ userId, postId: { $in: postIds } })
    end
    Enrich-->>Ctrl: Posts with isLiked & isBookmarked flags
    Ctrl-->>Hook: 200 OK { posts, nextCursor, hasMore }
```

```mermaid
sequenceDiagram
    actor User
    participant UI as PostActions / CommentSection / Profile
    participant Ctrl as Like / Comment / Follow Controller
    participant DB as MongoDB
    participant Counter as counters.js
    participant Notif as notification.helper.js

    User->>UI: Click Like (or Follow / Submit Comment)
    UI->>UI: Optimistic UI update (rollback on error)
    UI->>Ctrl: POST /api/v1/likes/toggle
    Ctrl->>DB: Like.findOneAndDelete({ userId, targetId, targetType })
    alt Already liked (Unlike)
        Ctrl->>Counter: decrementCounter(TargetModel, targetId, "likeCount", 1)
        Counter->>DB: findOneAndUpdate({ _id, likeCount: { $gte: 1 } }, { $inc: -1 })
        Ctrl->>DB: Notification.deleteMany({ userId: authorId, type: "like", initiatorId })
        Ctrl-->>UI: 200 OK { isLiked: false, likeCount }
    else Not liked (Like)
        Ctrl->>DB: Like.create({ userId, targetId, targetType })
        Ctrl->>DB: TargetModel.findByIdAndUpdate(targetId, { $inc: { likeCount: 1 } })
        Ctrl->>Notif: createNotification(type: "like", skip if self)
        Notif->>DB: Notification.create(...)
        Ctrl-->>UI: 200 OK { isLiked: true, likeCount }
    end
```

## 6. Database Design
```mermaid
erDiagram
    USER {
        ObjectId _id PK
        String username UK
        String email UK
        String password
        String name
        String avatarUrl
        String bio
        Number followersCount
        Number followingCount
        String refreshToken
        Date createdAt
    }
    POST {
        ObjectId _id PK
        ObjectId authorId FK
        String content
        StringArray media
        StringArray tags
        Number likeCount
        Number commentCount
        Date createdAt
    }
    COMMENT {
        ObjectId _id PK
        ObjectId postId FK
        ObjectId authorId FK
        String content
        ObjectId parentCommentId FK
        Number likeCount
        Date createdAt
    }
    LIKE {
        ObjectId _id PK
        ObjectId userId FK
        String targetType
        ObjectId targetId FK
        Date createdAt
    }
    FOLLOW {
        ObjectId _id PK
        ObjectId followerId FK
        ObjectId followeeId FK
        Date createdAt
    }
    BOOKMARK {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId postId FK
        Date createdAt
    }
    NOTIFICATION {
        ObjectId _id PK
        ObjectId userId FK
        String type
        ObjectId initiatorId FK
        ObjectId targetId
        Boolean read
        Date createdAt
    }

    USER ||--o{ POST : "authors (authorId)"
    USER ||--o{ COMMENT : "writes (authorId)"
    POST ||--o{ COMMENT : "has (postId)"
    COMMENT |o--o{ COMMENT : "replies (parentCommentId)"
    USER ||--o{ LIKE : "creates (userId)"
    POST ||--o{ LIKE : "liked (targetId)"
    COMMENT ||--o{ LIKE : "liked (targetId)"
    USER ||--o{ FOLLOW : "follows (followerId)"
    USER ||--o{ FOLLOW : "followed (followeeId)"
    USER ||--o{ BOOKMARK : "saves (userId)"
    POST ||--o{ BOOKMARK : "saved in (postId)"
    USER ||--o{ NOTIFICATION : "receives (userId)"
    USER ||--o{ NOTIFICATION : "initiates (initiatorId)"
```

- **7 Mongoose Collections:** `User`, `Post`, `Comment`, `Like`, `Follow`, `Bookmark`, `Notification`.
- **Key Unique Indexes:** `User(username, email)`, `Like(userId, targetType, targetId)`, `Follow(followerId, followeeId)`, `Bookmark(userId, postId)`.

## 7. Network System Design
```mermaid
flowchart LR
    Clients["Web & Mobile Clients"]
    CDN["CDN & WAF (SPA Bundle + Media Cache)"]
    LB["Load Balancer (ALB / Nginx): TLS + /health + Rate Limit"]
    API["Stateless Express API Cluster (Helmet, Strict CORS, Refresh Rotation)"]
    Push["SSE / WebSocket Push Service"]
    Redis[("Redis Cluster: Hot Feeds, Counters, Auth Version, Pub/Sub")]
    MQ["Message Broker (BullMQ / Kafka)"]
    Workers["Async Workers (Notifications, Mentions, Hybrid Fan-Out)"]
    Primary[("MongoDB Primary: Writes & ACID ClientSession")]
    Replicas[("MongoDB Read Replicas: Feeds & Enrichment")]
    ObjStore["Direct Object Storage (Cloudinary / S3 Pre-Signed URLs)"]

    Clients --> CDN --> LB --> API
    Clients -->|"Pre-Signed Direct Upload"| ObjStore
    ObjStore -.-> CDN
    LB --> Push
    API --> Redis
    API --> MQ --> Workers
    Workers --> Primary
    Workers --> Redis --> Push --> Clients
    API --> Primary
    API --> Replicas
    Primary -->|"Oplog Replication"| Replicas
```

- **Scaling:** Move local Multer uploads to client-direct pre-signed URLs, add Redis caching & auth version checks, use MongoDB Replica Sets + sharding (`userId` / `followerId`), BullMQ/Kafka async workers, and SSE/WebSockets via Redis Pub/Sub.

## 8. Conclusion & Potential Bottlenecks
- **Implemented strengths:** Referenced schemas avoiding 16 MB BSON limits, cursor pagination, batched N+1 enrichment, atomic counters.
- **Bottlenecks identified:** Sequential server-proxied uploads, per-request `User.findById` in `auth`, fan-out-on-read `$in`, missing `ClientSession` transactions, BFS comment deletion, and dev-time contract/CORS gaps.

## 9. APPENDIX I — Key REST Endpoints
- **Users:** `POST /users/register`, `POST /users/login`, `POST /users/logout`, `GET /users/current-user`, `PATCH /users/profile`, `POST /users/changepassword`, `GET /users/profile/:id`, `GET /users/search`, `GET /users/suggested`, `POST /users/:id/follow`, `GET /users/:id/followers`, `GET /users/:id/following`
- **Posts & Comments:** `GET /posts/feed`, `POST /posts`, `GET /posts/:id`, `DELETE /posts/:id`, `GET|POST /posts/:postId/comments`, `PATCH|DELETE /comments/:commentId`
- **Likes & Notifications:** `POST /likes/toggle`, `GET /likes/posts`, `GET /likes/:targetType/:targetId`, `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `DELETE /notifications/:id`

## 10. APPENDIX II — Monitoring Design Aspects
- Structured JSON logs (no secrets/passwords), RED API metrics (Rate, Errors, Duration), Cloudinary/MongoDB/Redis dashboards, and actionable alerts (5xx > 5%, DB unreachable, upload spike, p95 latency > 500ms).
