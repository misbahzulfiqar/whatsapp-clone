# Product Requirements Document (PRD)
# WhatsApp Clone – Real-Time Messaging Application

**Project Type:** Full-Stack Web Application  
**Project Name:** WhatsApp Clone  
**Document Version:** 1.0  
**Status:** Development Planning  
**Frontend:** React.js + Vite  
**Backend:** Node.js + Express.js  
**Database:** MongoDB  
**Real-Time Communication:** Socket.IO  
**Process Management:** Node.js Cluster  
**Cross-Worker Communication:** Redis + Socket.IO Redis Adapter

---

# 1. Project Overview

## 1.1 Introduction

The WhatsApp Clone is a real-time messaging web application inspired by WhatsApp Web.

The application will allow users to register, log in, communicate with other users, create group conversations, share messages, exchange media files, and manage their conversations.

The main objective is to develop a complete messaging system while learning and implementing advanced backend concepts, especially Node.js clustering, Inter-Process Communication (IPC), Socket.IO, Redis, and real-time communication.

## 1.2 Project Objectives

The application should:

- Provide real-time one-to-one messaging.
- Support group conversations.
- Allow users to share images, documents, and other supported files.
- Display online and offline user status.
- Show typing indicators.
- Provide message delivery and read receipts.
- Maintain conversation history.
- Support multiple simultaneous users.
- Run multiple Node.js worker processes.
- Allow users connected to different workers to communicate.
- Maintain reliable messaging when workers restart.
- Provide a responsive interface for desktop and mobile devices.

## 1.3 Target Users

1. Registered users who want to communicate privately.
2. Users who want to create group conversations.
3. Users who want to share files and images.
4. Users who want to access their chat history.
5. Administrators who need to monitor application activity.

---

# 2. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React.js + Vite | User interface |
| Language | JavaScript | Application logic |
| Styling | Tailwind CSS | Responsive UI |
| Routing | React Router | Frontend navigation |
| State Management | Zustand or Redux Toolkit | Application state |
| HTTP Client | Axios | API communication |
| Backend | Node.js | Server-side runtime |
| Framework | Express.js | REST APIs |
| Real-Time | Socket.IO | Real-time communication |
| Database | MongoDB | Persistent application data |
| ODM | Mongoose | MongoDB models |
| Clustering | Node.js Cluster | Multiple worker processes |
| Messaging | Redis Pub/Sub | Cross-worker communication |
| Socket Adapter | Socket.IO Redis Adapter | Cross-instance broadcasting |
| Authentication | JWT or secure sessions | User authentication |
| Password Security | bcrypt | Password hashing |
| File Upload | Multer | File handling |
| Validation | Zod or Joi | Input validation |
| Testing | Jest/Vitest + Supertest | Application testing |
| API Documentation | Swagger/OpenAPI | API documentation |

---

# 3. Application Architecture

The application will follow a client-server architecture.

## 3.1 High-Level Architecture

User Browser → React Frontend → Express Backend → MongoDB

For real-time communication:

User Browser → Socket.IO → Node.js Worker → Redis Adapter → Other Workers → Other Users

## 3.2 Main Application Components

### Frontend

- Authentication pages
- Main chat dashboard
- Conversation list
- Chat window
- User profile
- Group management
- Settings
- Notifications

### Backend

- Authentication
- User management
- Conversation management
- Message management
- File management
- Socket management
- Notification management
- Online status management
- Cluster management

### Infrastructure

- MongoDB
- Redis
- Node.js Primary Process
- Multiple Node.js Workers
- Socket.IO Redis Adapter

---

# 4. User Roles and Permissions

## 4.1 Registered User

A registered user can:

- Log in and log out.
- Update their profile.
- Search for other users.
- Start private conversations.
- Create groups.
- Send and receive messages.
- Share media and documents.
- Delete or edit eligible messages.
- Archive conversations.
- Block and unblock users.
- Manage privacy settings.
- View message delivery and read status.

## 4.2 Group Administrator

A group administrator can:

- Create a group.
- Change the group name.
- Change the group image.
- Add members.
- Remove members.
- Promote another member to administrator.
- Demote an administrator, subject to permissions.
- Manage group information.
- Control who can send messages and edit group information.

## 4.3 Application Administrator

An application administrator can:

- View registered users.
- Disable or enable user accounts.
- Monitor application health.
- Monitor worker processes.
- View application logs.
- Monitor server performance.

The administrative dashboard is optional for the first release.

---

# 5. Functional Requirements

# Module 1: Authentication

## 5.1 User Registration

Users should be able to create accounts.

Required fields:

- Full name
- Email address
- Password
- Confirm password
- Profile picture (optional)

Requirements:

1. Validate all required fields.
2. Check whether the email already exists.
3. Validate password strength.
4. Hash passwords before storing them.
5. Create a user record in MongoDB.
6. Return a successful registration response.
7. Allow the user to log in.

## 5.2 User Login

Users should log in using their registered email and password.

Requirements:

- Validate email and password.
- Verify password using bcrypt.
- Generate a secure authentication session or token.
- Set secure authentication cookies.
- Redirect users to the chat dashboard.
- Display appropriate error messages.

## 5.3 Logout

Users should be able to log out.

Requirements:

- Invalidate the active session or refresh token.
- Clear authentication cookies.
- Disconnect the authenticated Socket.IO session.
- Update online status when appropriate.
- Redirect to the login page.

## 5.4 Forgot Password

Users should be able to recover their accounts.

Requirements:

1. Enter registered email.
2. Request a password reset.
3. Receive a secure reset link.
4. Verify the reset token.
5. Set a new password.
6. Invalidate existing sessions where appropriate.

## 5.5 Authentication Security

- Passwords must never be stored in plain text.
- Authentication tokens must not be stored in insecure browser storage.
- Use HTTPS in production.
- Protect private API routes.
- Validate authentication during Socket.IO connections.
- Implement login rate limiting.

---

# Module 2: User Profile Management

Users should have personal profiles.

## Features

- View profile.
- Update full name.
- Update profile picture.
- Add an About section.
- Change password.
- Manage privacy preferences.
- View account information.

## Profile Information

- User ID
- Full name
- Email
- Profile image
- About
- Created date
- Last seen
- Online status
- Account status

---

# Module 3: User Search and Contacts

Users should be able to find other registered users.

## Features

1. Search users by name.
2. Search users by email.
3. Display matching users.
4. Open a user's profile.
5. Start a private conversation.
6. Block users.
7. Unblock users.

## Requirements

- Exclude the current user from normal search results.
- Apply pagination to large result sets.
- Avoid exposing private account information.
- Prevent blocked users from communicating where applicable.

---

# Module 4: One-to-One Messaging

This is the core feature of the application.

Users should be able to communicate privately with other users.

## Features

- Send text messages.
- Receive messages in real time.
- Display previous messages.
- Display message timestamps.
- Edit eligible messages.
- Delete messages.
- Reply to messages.
- Forward messages.
- Copy message text.
- React to messages with emojis.
- Share images and documents.

## Message Requirements

Every message should contain:

- Message ID
- Conversation ID
- Sender ID
- Message type
- Message content or attachment reference
- Creation timestamp
- Updated timestamp
- Delivery status
- Read status
- Reply-to message ID (optional)
- Forwarded indicator (optional)

## Message Status

The application should support:

1. Sending
2. Sent
3. Delivered
4. Read

The interface should display the appropriate status indicator.

## Message Delivery Flow

1. Sender writes a message.
2. Frontend sends the message through Socket.IO.
3. Backend authenticates the sender.
4. Backend validates the conversation and permissions.
5. Message is saved in MongoDB.
6. Backend emits the message to the recipient.
7. Recipient receives the message.
8. Recipient sends a delivery acknowledgement.
9. Sender receives the delivery status.
10. Recipient opens the conversation.
11. Backend updates the read status.
12. Sender receives the read receipt.

**Important:** Save the message before acknowledging it as successfully sent. Use unique message IDs and idempotency checks to avoid duplicate messages when clients reconnect or retry.

---

# Module 5: Group Messaging

Users should be able to create group conversations.

## Group Creation

Required fields:

- Group name
- Group image (optional)
- Selected members

## Group Features

- Create group.
- Update group name.
- Update group image.
- Add members.
- Remove members.
- Leave group.
- Assign administrators.
- Send group messages.
- Receive group messages.
- Reply to messages.
- React to messages.
- View group members.

## Group Permissions

Group administrators can manage group settings.

Regular members can send messages if group permissions allow it.

The backend must verify group membership and permissions before processing every group action.

---

# Module 6: Real-Time Communication with Socket.IO

Socket.IO will handle real-time events between users and the backend.

## Connection Requirements

- Establish authenticated socket connections.
- Disconnect unauthenticated users.
- Handle reconnection.
- Handle connection errors.
- Track active user sessions.
- Support multiple devices per user.

## Socket Events

### Connection Events

| Event | Purpose |
|---|---|
| connection | User connects |
| disconnect | User disconnects |
| reconnect | Client reconnects |
| connection_error | Connection failure |

### Messaging Events

| Event | Purpose |
|---|---|
| send_message | Send a message |
| receive_message | Receive a message |
| message_sent | Confirm message creation |
| message_delivered | Confirm delivery |
| message_read | Confirm read status |
| edit_message | Edit a message |
| delete_message | Delete a message |
| reply_message | Reply to a message |
| react_message | React to a message |

### Presence Events

| Event | Purpose |
|---|---|
| user_online | User becomes online |
| user_offline | User becomes offline |
| user_status | Update presence status |
| typing_start | User starts typing |
| typing_stop | User stops typing |

### Group Events

| Event | Purpose |
|---|---|
| create_group | Create a group |
| join_group | Join a conversation room |
| leave_group | Leave a group |
| add_member | Add group member |
| remove_member | Remove group member |
| group_message | Send group message |

All socket event payloads must be validated on the server. Clients must not be trusted to provide their own sender identity, authorization status, or delivery status.

---

# Module 7: Online and Offline Status

The application should display whether a user is currently online.

## Requirements

- Display online status.
- Display offline status.
- Display last seen.
- Update status after connecting.
- Update status after disconnecting.
- Support multiple simultaneous connections.
- Avoid marking a user offline while another authenticated device remains connected.

Presence should be managed centrally using Redis or another shared presence mechanism when multiple workers are running.

---

# Module 8: Typing Indicators

Users should be able to see when another user is typing.

## Requirements

1. Detect typing activity.
2. Emit typing_start.
3. Display a typing indicator to the recipient.
4. Emit typing_stop when typing stops.
5. Automatically clear the indicator after a short timeout.
6. Support group typing indicators.

Typing events should be temporary and should not be saved as permanent messages.

---

# Module 9: Media and File Sharing

Users should be able to share files.

## Supported File Types

- Images: JPG, JPEG, PNG, WebP
- Documents: PDF, DOCX, XLSX, TXT
- Videos: MP4, WebM
- Audio: MP3, WAV, M4A

## Features

- Upload files.
- Display image previews.
- Download documents.
- Display file names.
- Display file sizes.
- Show upload progress.
- Validate file extensions and actual file types.
- Limit file sizes.
- Delete eligible attachments.

## Security Requirements

- Validate file MIME types and content.
- Generate safe server-side filenames.
- Restrict file sizes.
- Prevent executable uploads.
- Protect private attachments from unauthorized access.
- Store file metadata in MongoDB.
- Store file binaries in object storage or a suitable file storage system.

---

# Module 10: Conversation Management

Users should be able to manage their conversations.

## Features

- View conversation list.
- Open conversations.
- Search conversations.
- Pin conversations.
- Archive conversations.
- Mute conversations.
- Delete conversations from personal view.
- Display the latest message.
- Display unread message count.
- Sort conversations by latest activity.

## Conversation Information

- Conversation ID
- Conversation type
- Participants
- Latest message
- Latest activity timestamp
- Created date
- Group information (if applicable)

---

# Module 11: Message Search

Users should be able to search previous messages.

## Requirements

- Search messages by text.
- Search within a specific conversation.
- Display matching messages.
- Show sender and timestamp.
- Open the relevant conversation.
- Support pagination.

---

# Module 12: Notifications

The application should provide notifications for incoming messages.

## Features

- In-app notifications.
- Unread message count.
- Browser notifications (with permission).
- Sound notifications (optional).
- Notification preferences.
- Mute conversations.

Push notifications when the browser is closed can be added as a later feature using service workers and Web Push.

---

# Module 13: Privacy and Security Settings

Users should have control over their account privacy.

## Settings

- Profile picture visibility.
- About visibility.
- Last seen visibility.
- Online status visibility.
- Blocked users.
- Notification preferences.
- Change password.
- Logout from sessions.

The backend must enforce these preferences, not just hide information in the frontend.

---

# 6. Node.js Clustering Requirements

This is the most important technical learning component of the project.

The application must support multiple Node.js worker processes.

## 6.1 Primary Process

The primary process should:

- Start the application.
- Identify available CPU resources.
- Create worker processes.
- Monitor worker status.
- Detect worker crashes.
- Restart failed workers with controlled retry limits.
- Handle worker lifecycle events.
- Coordinate worker communication when needed.

## 6.2 Worker Processes

Each worker should:

- Run an Express server.
- Initialize Socket.IO.
- Connect to shared infrastructure.
- Handle HTTP requests.
- Handle Socket.IO connections.
- Process chat events.
- Communicate with Redis.
- Handle errors gracefully.

## 6.3 Worker Distribution

Incoming connections should be distributed among available workers.

The application should demonstrate that different users can connect to different workers.

## 6.4 PID Tracking

Every worker should expose its process ID for debugging.

The application should log:

- Primary PID.
- Worker PID.
- Worker creation.
- Worker online status.
- Worker exit.
- Worker restart.
- Server listening status.

## 6.5 Worker Crash Recovery

If a worker crashes:

1. Primary process detects the exit.
2. Primary logs the failure.
3. Primary checks restart limits.
4. A replacement worker is created.
5. Replacement worker initializes its services.
6. New connections can be handled.

The application should not create unlimited replacement workers if a persistent error occurs.

## 6.6 IPC Communication

The application should demonstrate communication between workers through the primary process.

Learning requirements:

- Understand process.send().
- Understand process.on("message").
- Understand worker.send().
- Understand cluster message events.
- Send a message from Worker 1 to Worker 2 through the primary process.
- Handle worker readiness and message validation.

IPC is useful for controlled process communication, but the Socket.IO Redis Adapter should handle distributed socket broadcasts.

---

# 7. Redis Integration

Redis will be used for communication and shared real-time state.

## 7.1 Redis Responsibilities

- Socket.IO cross-worker broadcasting.
- User presence.
- Temporary online session tracking.
- Shared real-time information.
- Optional rate limiting.
- Temporary data and caching.

## 7.2 Redis Pub/Sub

Redis Pub/Sub allows different Socket.IO instances to exchange events.

Example scenario:

- Misbah connects to Worker 1.
- Ali connects to Worker 2.
- Misbah sends a message.
- Worker 1 broadcasts through Redis.
- Worker 2 receives the broadcast.
- Ali receives the message.

## 7.3 Socket.IO Redis Adapter

The Redis Adapter should:

- Connect each Socket.IO instance to Redis.
- Synchronize broadcasts across workers.
- Support room-based messaging across workers.
- Support private user messaging across workers.
- Handle Redis disconnection and reconnection.

**Important:** Redis Pub/Sub is not permanent message storage. MongoDB remains the source of truth for chat history.

## 7.4 Sticky Sessions

If Socket.IO polling transport is enabled across multiple workers, configure sticky sessions so requests belonging to the same client reach the correct worker.

The Redis Adapter does not replace sticky sessions.

---

# 8. Database Design

MongoDB will store users, conversations, messages, and related application data.

## 8.1 User Collection

Fields:

- _id
- fullName
- email
- password
- profileImage
- about
- isActive
- privacySettings
- createdAt
- updatedAt

Indexes:

- Unique index on normalized email.

## 8.2 Conversation Collection

Fields:

- _id
- type (private/group)
- participants
- groupName
- groupImage
- admins
- createdBy
- lastMessage
- lastActivity
- createdAt
- updatedAt

## 8.3 Message Collection

Fields:

- _id
- conversationId
- senderId
- messageType
- content
- attachments
- replyTo
- forwardedFrom
- editedAt
- deletedAt
- createdAt
- updatedAt

Indexes:

- conversationId + createdAt.
- senderId + createdAt.

## 8.4 Message Receipt Collection

Fields:

- _id
- messageId
- userId
- deliveredAt
- readAt

This collection will track delivery and read status, particularly for group conversations.

## 8.5 Group Member Collection (Optional)

Fields:

- _id
- conversationId
- userId
- role
- joinedAt
- leftAt

## 8.6 Refresh Session Collection (If using refresh tokens)

Fields:

- _id
- userId
- tokenHash
- expiresAt
- revokedAt
- createdAt

Use appropriate TTL indexes for expiring session records.

---

# 9. API Requirements

The application should provide REST APIs for operations that do not require real-time communication.

## Authentication APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register |
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout |
| POST | /api/auth/refresh | Refresh session |
| POST | /api/auth/forgot-password | Request reset |
| POST | /api/auth/reset-password | Reset password |
| GET | /api/auth/me | Current user |

## User APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/users/me | Get profile |
| PATCH | /api/users/me | Update profile |
| GET | /api/users/search | Search users |
| GET | /api/users/:id | Get permitted profile |
| GET | /api/users/blocked | Get blocked users |
| POST | /api/users/:id/block | Block user |
| DELETE | /api/users/:id/block | Unblock user |

## Conversation APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/conversations | List conversations |
| POST | /api/conversations/private | Create private conversation |
| POST | /api/conversations/group | Create group |
| GET | /api/conversations/:id | Get conversation |
| PATCH | /api/conversations/:id | Update conversation |
| DELETE | /api/conversations/:id | Delete or hide conversation |

## Message APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/conversations/:id/messages | Get messages |
| GET | /api/messages/search | Search messages |
| PATCH | /api/messages/:id | Edit message |
| DELETE | /api/messages/:id | Delete message |
| POST | /api/messages/:id/reactions | Add reaction |

## Group APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/groups/:id/members | Add member |
| DELETE | /api/groups/:id/members/:userId | Remove member |
| PATCH | /api/groups/:id/admins | Update administrator |
| POST | /api/groups/:id/leave | Leave group |

## Upload APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/uploads | Upload attachment |
| GET | /api/uploads/:id | Retrieve authorized attachment |
| DELETE | /api/uploads/:id | Delete attachment |

All API endpoints must implement authentication, validation, authorization, and consistent error handling.

---

# 10. Frontend UI Requirements

The interface should be inspired by WhatsApp Web while maintaining original project branding and assets.

## 10.1 Authentication Screens

### Login Page

- Application logo.
- Email input.
- Password input.
- Remember Me.
- Forgot Password.
- Login button.
- Register link.

### Registration Page

- Full name.
- Email.
- Password.
- Confirm password.
- Profile image upload.
- Register button.

## 10.2 Main Chat Dashboard

The desktop interface should have three major areas:

### Left Sidebar

- User profile.
- Search input.
- New conversation button.
- Conversation list.
- Group list.
- Settings.
- Logout.

### Middle Chat Window

- Conversation header.
- User or group information.
- Message history.
- Message timestamps.
- Message status indicators.
- Typing indicator.
- Message input.
- Emoji picker.
- Attachment button.
- Send button.

### Optional Right Panel

- Contact information.
- Group members.
- Shared media.
- Conversation settings.

## 10.3 Required Pages

- Login.
- Register.
- Forgot password.
- Chat dashboard.
- User profile.
- Group information.
- Settings.
- Not found page.

## 10.4 Responsive Requirements

Desktop:

- Full chat layout.
- Conversation sidebar.
- Main chat panel.

Tablet:

- Adaptable sidebar and chat panel.

Mobile:

- Show conversation list first.
- Open chat as a separate screen.
- Provide a back button.
- Support touch-friendly controls.

---

# 11. Frontend Component Requirements

Recommended component structure:

## Layout Components

- MainLayout
- Sidebar
- Header
- ChatLayout
- MobileNavigation

## Authentication Components

- LoginForm
- RegisterForm
- ForgotPasswordForm
- ProtectedRoute

## Chat Components

- ChatWindow
- MessageList
- MessageItem
- MessageInput
- MessageStatus
- TypingIndicator
- DateSeparator

## Conversation Components

- ConversationList
- ConversationItem
- ConversationSearch
- NewConversationModal

## Group Components

- CreateGroupModal
- GroupHeader
- GroupMembers
- GroupSettings

## UI Components

- Button
- Input
- Modal
- Dropdown
- Avatar
- Loader
- Toast
- Tooltip
- EmptyState

---

# 12. Recommended Backend Folder Structure

```text
server/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   ├── redis.js
│   │   └── env.js
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── conversation.controller.js
│   │   ├── message.controller.js
│   │   └── upload.controller.js
│   │
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   ├── upload.middleware.js
│   │   └── validation.middleware.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   ├── Conversation.js
│   │   ├── Message.js
│   │   └── Session.js
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── conversation.routes.js
│   │   ├── message.routes.js
│   │   └── upload.routes.js
│   │
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── user.service.js
│   │   ├── message.service.js
│   │   └── conversation.service.js
│   │
│   ├── sockets/
│   │   ├── index.js
│   │   ├── auth.socket.js
│   │   ├── message.socket.js
│   │   ├── presence.socket.js
│   │   └── group.socket.js
│   │
│   ├── utils/
│   ├── app.js
│   └── server.js
│
├── uploads/
├── .env
├── .gitignore
└── package.json
```

# 13. Recommended Frontend Folder Structure

```text
client/
├── src/
│   ├── api/
│   │   ├── auth.api.js
│   │   ├── user.api.js
│   │   ├── message.api.js
│   │   └── conversation.api.js
│   │
│   ├── assets/
│   ├── components/
│   │   ├── chat/
│   │   ├── conversation/
│   │   ├── layout/
│   │   └── ui/
│   │
│   ├── hooks/
│   ├── pages/
│   │   ├── auth/
│   │   └── chat/
│   │
│   ├── socket/
│   │   └── socket.js
│   │
│   ├── store/
│   ├── utils/
│   ├── App.jsx
│   └── main.jsx
│
├── index.html
└── package.json
```

---

# 14. Security Requirements

Security is mandatory for all major features.

- Hash passwords using bcrypt.
- Use secure, HTTP-only authentication cookies.
- Configure CORS with trusted origins.
- Validate every request.
- Validate Socket.IO events.
- Check conversation membership before message access.
- Prevent unauthorized group actions.
- Prevent users from editing other users' messages.
- Implement rate limiting.
- Sanitize user-generated content.
- Validate file uploads.
- Protect against NoSQL injection.
- Avoid exposing passwords, tokens, or sensitive data in logs.
- Use environment variables for credentials.
- Apply HTTPS in production.
- Implement safe session expiration and revocation.

## Encryption Scope

The first release may use HTTPS/TLS and encryption at rest provided by the hosting/database infrastructure.

True end-to-end encryption is a separate advanced feature. It requires client-side key management and a carefully designed encryption protocol. Do not claim that the application is end-to-end encrypted unless this is actually implemented and reviewed.

---

# 15. Error Handling Requirements

The application should handle:

- Invalid login credentials.
- Expired authentication sessions.
- Network disconnection.
- Socket disconnection.
- Redis disconnection.
- MongoDB connection failure.
- Worker process crash.
- Failed file upload.
- Invalid message payload.
- Unauthorized conversation access.
- Duplicate message submission.
- Missing conversation.
- Missing user.
- Rate-limit violations.

The frontend should display clear error messages instead of exposing backend stack traces.

---

# 16. Performance Requirements

The application should:

- Use database indexes.
- Use cursor-based pagination for messages.
- Load messages in batches.
- Avoid loading entire chat history at once.
- Optimize images.
- Limit attachment sizes.
- Avoid unnecessary React re-renders.
- Use Redis for shared temporary state where appropriate.
- Support multiple concurrent Socket.IO connections.
- Monitor worker memory and CPU usage.
- Handle Redis and database connection failures gracefully.

Performance targets should be measured in realistic tests rather than assumed.

---

# 17. Testing Requirements

## 17.1 Authentication Testing

- Register a new user.
- Attempt duplicate registration.
- Log in with valid credentials.
- Log in with invalid credentials.
- Test logout.
- Test expired sessions.
- Test password reset.

## 17.2 Messaging Testing

- Send messages between two users.
- Receive messages without refreshing.
- Test messages while recipient is offline.
- Reconnect and retrieve missed messages.
- Test duplicate message prevention.
- Test message editing and deletion.
- Test message delivery and read receipts.

## 17.3 Group Testing

- Create a group.
- Add members.
- Remove members.
- Change group information.
- Send group messages.
- Test unauthorized group actions.

## 17.4 Clustering Testing

This is especially important.

1. Start the primary process.
2. Create at least two worker processes.
3. Confirm each worker has a different PID.
4. Connect User A to Worker 1.
5. Connect User B to Worker 2.
6. Send a message from User A to User B.
7. Confirm that User B receives it.
8. Disconnect one worker.
9. Confirm that other workers continue working.
10. Restart the failed worker.
11. Confirm new connections work.
12. Disconnect Redis and test the application's recovery behavior.

## 17.5 Load Testing

Test the application with multiple simulated users.

Measure:

- Number of concurrent connections.
- Message delivery latency.
- CPU usage.
- Memory usage.
- Worker distribution.
- Redis performance.
- MongoDB query performance.

---

# 18. Non-Functional Requirements

## Reliability

Messages should not be silently lost because a worker disconnects.

The client should be able to reconnect and retrieve missing messages from MongoDB.

## Scalability

The architecture should allow additional workers and eventually additional server instances.

## Maintainability

Use controllers, services, models, middleware, and socket handlers with clear responsibilities.

## Usability

The application should have a simple and familiar interface.

## Accessibility

- Keyboard navigation.
- Visible focus indicators.
- Appropriate contrast.
- Accessible labels.
- Screen-reader-friendly controls.

---

# 19. Development Phases

Build the application in stages instead of developing everything simultaneously.

## Phase 1: Project Setup

- Create frontend and backend projects.
- Install dependencies.
- Configure environment variables.
- Connect MongoDB.
- Configure Express.
- Set up React Router.
- Create initial layouts.

**Deliverable:** Frontend and backend run successfully.

## Phase 2: Authentication

- Registration.
- Login.
- Logout.
- Authentication middleware.
- Protected routes.
- Profile creation.

**Deliverable:** Users can securely register and log in.

## Phase 3: User and Conversation Management

- User search.
- Profile management.
- Private conversations.
- Conversation list.
- Message history API.

**Deliverable:** Users can find other users and open conversations.

## Phase 4: Basic Socket.IO

- Socket connection.
- Socket authentication.
- Send message.
- Receive message.
- Persist messages.
- Reconnect handling.

**Deliverable:** Two users can exchange real-time messages.

## Phase 5: Advanced Messaging

- Delivery receipts.
- Read receipts.
- Typing indicators.
- Online status.
- Message editing.
- Message deletion.
- Replies and reactions.

**Deliverable:** Complete basic messaging experience.

## Phase 6: Group Chat

- Group creation.
- Member management.
- Group permissions.
- Group messaging.
- Group information.

**Deliverable:** Multiple users can communicate in groups.

## Phase 7: File Sharing

- Image upload.
- Document upload.
- Media previews.
- File downloads.
- Upload validation.

**Deliverable:** Users can share attachments.

## Phase 8: Node.js Clustering

- Understand the primary process.
- Create workers.
- Track worker PIDs.
- Handle worker events.
- Implement worker recovery.
- Understand load distribution.
- Implement IPC.

**Deliverable:** The application runs using multiple Node.js workers.

## Phase 9: Redis Integration

- Configure Redis.
- Implement Socket.IO Redis Adapter.
- Synchronize cross-worker broadcasts.
- Implement shared presence.
- Test communication across workers.
- Configure sticky sessions if polling is used.

**Deliverable:** Users connected to different workers can communicate.

## Phase 10: Security and Optimization

- Rate limiting.
- Validation.
- Authorization.
- Database indexes.
- Message pagination.
- Error handling.
- Performance improvements.

**Deliverable:** More reliable and secure application.

## Phase 11: Testing and Deployment

- Functional testing.
- Integration testing.
- Load testing.
- Environment configuration.
- Production build.
- Deployment.
- Monitoring.

**Deliverable:** Working production deployment.

---

# 20. Acceptance Criteria

The project will be considered functionally complete when:

1. Users can register and log in.
2. Users can find other registered users.
3. Users can start private conversations.
4. Messages are delivered in real time.
5. Messages are saved in MongoDB.
6. Users can retrieve previous messages.
7. Message delivery and read status work.
8. Group conversations work.
9. Users can share supported attachments.
10. Online status and typing indicators work.
11. Multiple Node.js workers run simultaneously.
12. Worker PIDs can be monitored.
13. Worker crashes are handled safely.
14. IPC communication can be demonstrated.
15. Redis synchronizes Socket.IO broadcasts across workers.
16. Users connected to different workers can communicate.
17. Authentication and authorization are enforced.
18. The application works on desktop and mobile.
19. Core functionality passes testing.
20. The application can be deployed and monitored.

---

# 21. Features Excluded from the First Release

To keep the initial project achievable, these features are not mandatory for the first release:

- Voice calls.
- Video calls.
- Screen sharing.
- End-to-end encryption.
- WhatsApp account integration.
- WhatsApp message synchronization.
- Payment functionality.
- Stories and status updates.
- Channels.
- AI chat assistant.
- Business messaging.
- Multi-device encryption key synchronization.

These can be considered for future versions.

---

# 22. Final Project Goal

The final application should demonstrate both full-stack development skills and advanced Node.js backend knowledge.

The most important learning outcome is understanding how multiple Node.js workers communicate and how real-time messages travel between users connected to different workers.

The project should demonstrate:

- Full-stack application architecture.
- REST API development.
- MongoDB database design.
- Authentication and authorization.
- Real-time communication.
- Socket.IO rooms and events.
- Node.js Cluster.
- Primary and worker processes.
- IPC.
- Load balancing.
- Redis Pub/Sub.
- Socket.IO Redis Adapter.
- Worker crash recovery.
- Production deployment.

**Final expected result:** A functional WhatsApp-inspired real-time messaging application that supports multiple users, private and group chats, persistent messages, file sharing, and communication across multiple Node.js worker processes.

---

**End of Product Requirements Document**

WhatsApp Clone Development Roadmap
# Phase 1 — Basic Broadcast Chat
- Client A sends message
- Server receives message
- Server broadcasts to all other clients
- Learn:
  - socket.emit()
  - socket.on()
  - socket.broadcast.emit()
# Phase 2 — Private Messaging
- User A sends message only to User B
- Other users should not receive it
- Learn:
  - socket.id
  - user-to-socket mapping
  - io.to(socketId).emit()
# Phase 3 — Online / Offline Users
- Track connected users
- Show online status
- Detect disconnect
- Maintain active users map
# Phase 4 — Message Object Structure
- Stop sending plain strings
- Send proper message objects
- Add:
  - messageId
  - senderId
  - receiverId
  - text
  - createdAt
# Phase 5 — Message Sent Status
- Show single tick after server receives message
- Add message acknowledgement
- Learn Socket.IO acknowledgements
- Status:
  - sending
  - sent
# Phase 6 — Message Delivered Status
- Recipient confirms message arrived
- Sender sees double tick
- Status:
  - sent
  - delivered
# Phase 7 — Message Read Status
- Recipient opens conversation
- Emit read event
- Sender receives read confirmation
- Status:
  - read
# Phase 8 — Typing Indicator
- Show:
  - Ali is typing...
- Events:
  - typing:start
  - typing:stop
# Phase 9 — Last Seen
- Save disconnect time
- Show:
  - Last seen at ...
- Track presence timestamps
# Phase 10 — Add MongoDB
- Add database
- Create collections:
  - users
  - conversations
  - messages
- Save messages permanently
# Phase 11 — Message History
- Load previous messages
- Use REST API for old messages
- Use Socket.IO for new messages
- Add pagination later
# Phase 12 — User Registration
- Create register API
- Fields:
  - name
  - email
  - password
- Hash password using bcrypt
# Phase 13 — User Login
- Add login API
- Validate email/password
- Generate JWT or auth cookie
# Phase 14 — Socket Authentication
- Authenticate socket connection
- Know which user owns which socket
- Map:
  - userId → socketId
# Phase 15 — Conversation List
- Create conversation model
- Show:
  - participant name
  - last message
  - last message time
# Phase 16 — Unread Message Count
- Increase unread count when chat is not open
- Reset unread count when conversation opens
# Phase 17 — Group Chat Basics
- Introduce Socket.IO rooms
- Join users into group room
- Learn:
  - socket.join()
  - io.to(room).emit()
# Phase 18 — Group Creation
- Create group
- Add group name
- Select members
- Save group in database
# Phase 19 — Group Messaging
- Send message to group room
- Only group members receive message
# Phase 20 — Group Admin
- Add:
  - creator
  - admins
  - members
- Admin actions:
  - add member
  - remove member
  - promote admin
  - demote admin
# Phase 21 — Group Delivery / Read Status
- Track delivery per member
- Track read status per member
- Add:
  - deliveredTo[]
  - readBy[]
# Phase 22 — Reply to Message
- Reply to existing message
- Add:
  - replyTo
# Phase 23 — Edit Message
- Allow sender to edit message
- Add:
  - edited
  - updatedAt
# Phase 24 — Delete Message
- Delete for me
- Delete for everyone
- Add:
  - deletedFor[]
  - deletedForEveryone
# Phase 25 — File Attachments
- Add:
  - images
  - documents
  - videos
- Start with local uploads
- Move to cloud storage later
# Phase 26 — Voice Messages
- Record audio in browser
- Upload audio file
- Send as voice message
# Phase 27 — Search
- Search:
  - users
  - conversations
  - messages
# Phase 28 — Pin / Mute / Archive
- Add conversation settings:
  - pinned
  - muted
  - archived
# Phase 29 — Block Users
- Block specific users
- Prevent blocked user from sending messages
- Enforce blocking on backend
# Phase 30 — Multiple Tabs / Devices
- Support multiple socket connections per user
- Mapping:
  - userId → multiple socketIds
# Phase 31 — Reconnection
- Handle internet disconnect
- Handle socket reconnect
- Restore:
  - user session
  - rooms
  - conversation state
# Phase 32 — Node.js Clustering
- Run multiple Node workers
- Learn:
  - primary process
  - worker processes
- Scale application on one machine
# Phase 33 — Socket.IO Cluster Adapter
- Allow Socket.IO events between workers
- Connect Worker 1 and Worker 2
# Phase 34 — Sticky Sessions
- Keep socket connection attached to correct worker
- Required for clustered Socket.IO setup
# Phase 35 — Redis Integration
- Add Redis later
- Use Redis Pub/Sub between Socket.IO instances
- Prepare for multiple servers
# Phase 36 — Redis Presence / Cache
- Store temporary data in Redis
- Examples:
  - online users
  - socket mappings
  - typing state
  - temporary cache
# Phase 37 — Notifications
- Add new message notifications
- Later add:
  - browser notifications
  - push notifications
# Phase 38 — Security
- Add:
  - rate limiting
  - input validation
  - Helmet
  - CORS
  - JWT validation
  - authorization
  - file validation
  - message size limits
# Phase 39 — Performance Optimization
- Add MongoDB indexes
- Add pagination
- Add lazy loading
- Optimize socket rooms
- Avoid loading huge message histories at once
# Phase 40 — Final WhatsApp-Style UI
- Build final screens:
  - Login
  - Register
  - Chat sidebar
  - Private chat
  - Group chat
  - New chat
  - Create group
  - Profile
  - Settings
  - Search
  - Group details
  - User details
  - Media viewer
# Final Build Order
1. Broadcast message
2. Private message
3. Online/offline
4. Message object
5. Sent status
6. Delivered status
7. Read status
8. Typing indicator
9. Last seen
10. MongoDB
11. Message history
12. Register
13. Login
14. Socket authentication
15. Conversation list
16. Unread counts
17. Group chat basics
18. Group creation
19. Group messaging
20. Group admin
21. Group receipts
22. Reply
23. Edit
24. Delete
25. Attachments
26. Voice messages
27. Search
28. Pin/mute/archive
29. Block users
30. Multiple devices
31. Reconnection
32. Node clustering
33. Cluster adapter
34. Sticky sessions
35. Redis
36. Redis cache/presence
37. Notifications
38. Security
39. Performance
40. Final UI

Current Position
✅ Phase 1 — Basic Broadcast Chat

NEXT:
➡ Phase 2 — Private Messaging

